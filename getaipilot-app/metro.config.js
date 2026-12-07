const fs = require('fs');
const os = require('os');

// Windows file-handle safeguard: Graceful FS and Promise/Sync retry to prevent EMFILE crashes
try {
  const gracefulFs = require('graceful-fs');
  gracefulFs.gracefulify(fs);

  const wrapPromise = (fn) => {
    return async function (...args) {
      let attempts = 0;
      while (true) {
        try {
          return await fn.apply(this, args);
        } catch (err) {
          if ((err.code === 'EMFILE' || err.code === 'ENFILE') && attempts < 50) {
            attempts++;
            await new Promise((resolve) =>
              setTimeout(resolve, Math.min(200, 20 * attempts) + Math.random() * 20)
            );
            continue;
          }
          throw err;
        }
      }
    };
  };

  const wrapSync = (fn) => {
    return function (...args) {
      let attempts = 0;
      while (true) {
        try {
          return fn.apply(this, args);
        } catch (err) {
          if ((err.code === 'EMFILE' || err.code === 'ENFILE') && attempts < 50) {
            attempts++;
            const end = Date.now() + Math.min(100, 10 * attempts);
            while (Date.now() < end) { }
            continue;
          }
          throw err;
        }
      }
    };
  };

  if (fs.promises) {
    ['open', 'readFile', 'writeFile', 'stat', 'readdir', 'access'].forEach((m) => {
      if (typeof fs.promises[m] === 'function') {
        fs.promises[m] = wrapPromise(fs.promises[m]);
      }
    });
  }

  ['openSync', 'readFileSync', 'writeFileSync', 'statSync', 'readdirSync', 'accessSync'].forEach((m) => {
    if (typeof fs[m] === 'function') {
      fs[m] = wrapSync(fs[m]);
    }
  });
} catch {
  // safe fallback
}

const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Limit concurrent workers on Windows to avoid bursting file handles
config.maxWorkers = 2;

// Set Metro server port to 8081
config.server = {
  ...config.server,
  port: Number(process.env.RCT_METRO_PORT || 8081),
};

const defaultBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : config.resolver.blockList
    ? [config.resolver.blockList]
    : [];

const escapeRegex = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Block root project directories without blocking subdirectories (like /dist/) inside node_modules
config.resolver.blockList = [
  ...defaultBlockList,
  new RegExp(`^${escapeRegex(path.resolve(__dirname, 'dist'))}([\\\\/].*)?$`),
  new RegExp(`^${escapeRegex(path.resolve(__dirname, 'android'))}([\\\\/].*)?$`),
  new RegExp(`^${escapeRegex(path.resolve(__dirname, 'ios'))}([\\\\/].*)?$`),
  new RegExp(`^${escapeRegex(path.resolve(__dirname, 'docs'))}([\\\\/].*)?$`),
  new RegExp(`^${escapeRegex(path.resolve(__dirname, 'Getaipilot-bff'))}([\\\\/].*)?$`),
  new RegExp(`^${escapeRegex(path.resolve(__dirname, '.git'))}([\\\\/].*)?$`),
  new RegExp(`^${escapeRegex(path.resolve(__dirname, 'tmp'))}([\\\\/].*)?$`),
];

const finalConfig = withNativeWind(config, { input: './src/global.css' });

// On Windows, keep maxWorkers=1 so Metro runs transforms in-process (covered by graceful-fs)
// and avoids spawning jest-worker threads that hit EMFILE: too many open files.
finalConfig.maxWorkers =
  process.platform === 'win32'
    ? 1
    : Math.max(2, Math.min(4, Math.floor(os.cpus().length / 2)));

module.exports = finalConfig;
