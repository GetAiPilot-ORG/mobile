const NO_SHADOW = {
  shadowColor: 'transparent',
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0,
  shadowRadius: 0,
  elevation: 0,
};

export const shadows = {
  none: NO_SHADOW,
  subtle: NO_SHADOW,
  sm: NO_SHADOW,
  md: NO_SHADOW,
  lg: NO_SHADOW,
};

export const getElevation = (isDark: boolean) =>
  isDark
    ? NO_SHADOW
    : {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 2,
        elevation: 1,
      };
