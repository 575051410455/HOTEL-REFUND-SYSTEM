import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serveStatic } from 'hono/bun';
import { errorHandler } from './middleware/error-handler.js';
import authRoutes from './routes/auth.js';
import requestRoutes from './routes/requests.js';
import statsRoutes from './routes/stats.js';
import usersRoutes from './routes/users.js';

const app = new Hono();

// Middleware
app.use('/*', cors());
app.onError(errorHandler);

// Static file serving for uploads
app.use('/uploads/*', serveStatic({ root: './' }));

// Routes
app.route('/api/auth', authRoutes);
app.route('/api/requests', requestRoutes);
app.route('/api/stats', statsRoutes);
app.route('/api/users', usersRoutes);

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok' }));

export default app;
