import swaggerJSDoc from 'swagger-jsdoc';
import { env } from './env';

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Chatbot RAG Backend API',
      version: '1.0.0',
      description: 'REST API for the chatbot RAG backend with JWT auth.',
    },
    servers: [{ url: `http://localhost:${env.PORT}`, description: 'Local' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string', format: 'email' },
            name: { type: 'string' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            user: { $ref: '#/components/schemas/User' },
            token: { type: 'string', description: 'JWT bearer token' },
          },
        },
        ChatRequest: {
          type: 'object',
          required: ['sessionId', 'message'],
          properties: {
            sessionId: { type: 'string', example: 'session-123' },
            message: { type: 'string', example: 'What is RAG?' },
          },
        },
        ChatResponse: {
          type: 'object',
          properties: {
            answer: { type: 'string' },
            sources: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  source: { type: 'string' },
                  score: { type: 'number' },
                },
              },
            },
          },
        },
        Message: {
          type: 'object',
          properties: {
            role: { type: 'string', enum: ['user', 'assistant', 'system'] },
            content: { type: 'string' },
          },
        },
        Plan: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string' },
            interval: { type: 'string', enum: ['week', 'month', 'year'] },
            amount: { type: 'integer', description: 'Smallest currency unit (e.g. cents)' },
            currency: { type: 'string', example: 'usd' },
            stripeProductId: { type: 'string' },
            stripePriceId: { type: 'string' },
            active: { type: 'boolean' },
          },
        },
        Subscription: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            user: { type: 'string' },
            plan: { type: 'string' },
            stripeCustomerId: { type: 'string' },
            stripeSubscriptionId: { type: 'string' },
            stripePriceId: { type: 'string' },
            status: {
              type: 'string',
              enum: [
                'incomplete',
                'incomplete_expired',
                'trialing',
                'active',
                'past_due',
                'canceled',
                'unpaid',
                'paused',
              ],
            },
            currentPeriodStart: { type: 'string', format: 'date-time' },
            currentPeriodEnd: { type: 'string', format: 'date-time' },
            cancelAtPeriodEnd: { type: 'boolean' },
            canceledAt: { type: 'string', format: 'date-time' },
          },
        },
        Error: {
          type: 'object',
          properties: { error: { type: 'string' } },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts'],
});
