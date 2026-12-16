import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { DashboardService } from '../services/dashboard.service.js';
import {
  DashboardAiSearchError,
  DashboardAiSearchService,
} from '../services/dashboard-ai-search.service.js';
import { JWTPayload } from '../types/index.js';

const aiSearchBodySchema = z.object({
  query: z.string().trim().min(2).max(300),
});

export async function dashboardRoutes(fastify: FastifyInstance) {
  // GET /mobile/v1/dashboard - Real Unified Production Dashboard Endpoint
  fastify.get('/dashboard', { preHandler: [authenticateToken] }, async (request, reply) => {
    const user = request.user as JWTPayload;
    const dashboardData = await DashboardService.getUnifiedDashboard(user);
    return reply.send(dashboardData);
  });

  // POST /mobile/v1/dashboard/ai-search - AI-powered business search across dashboard tools & products
  fastify.post('/dashboard/ai-search', { preHandler: [authenticateToken] }, async (request, reply) => {
    const parsed = aiSearchBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: 'A search query of 2-300 characters is required',
      });
    }

    try {
      const result = await DashboardAiSearchService.searchBusinessTools(parsed.data.query);
      return reply.send(result);
    } catch (err: any) {
      const statusCode = err instanceof DashboardAiSearchError ? err.statusCode : 502;
      const message = err?.message || 'AI dashboard search failed';
      fastify.log.error(`[Dashboard AI Search] Error (${statusCode}): ${message}`);
      return reply.status(statusCode).send({
        error: err?.name || 'AiSearchError',
        message,
      });
    }
  });

  // GET /mobile/v1/modules - Active ecosystem modules for the tenant
  fastify.get('/modules', { preHandler: [authenticateToken] }, async (request, reply) => {
    return reply.send({
      modules: [
        { id: 'whatsapp', name: 'GAP WhatsApp', enabled: true, status: 'connected' },
        { id: 'crm', name: 'GAP CRM', enabled: true, status: 'active' },
        { id: 'voice', name: 'GAP VoicePilot', enabled: true, status: 'active' },
        { id: 'social', name: 'GAP SocialPilot', enabled: true, status: 'connected' },
        { id: 'telegram', name: 'GAP Telegram', enabled: true, status: 'connected' },
        { id: 'tools', name: 'GAP Free Tools', enabled: true, status: 'active' },
      ],
    });
  });
}
