import { Hono } from 'hono';
import { healthRoutes } from './routes/health.routes.js';

export const app = new Hono();

app.route('/health', healthRoutes);
