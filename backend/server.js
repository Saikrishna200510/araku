import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { Server } from 'socket.io';
import { env } from './src/config/env.js';
import { initializeDatabase } from './src/models/initDb.js';
import { apiLimiter } from './src/middleware/rateLimiter.js';
import { errorHandler, wrapRouter } from './src/middleware/errorHandler.js';
import { initSocket } from './src/socket/index.js';

import authRoutes from './src/routes/auth.js';
import tripRoutes from './src/routes/trip.js';
import friendsRoutes from './src/routes/friends.js';
import itineraryRoutes from './src/routes/itinerary.js';
import galleryRoutes from './src/routes/gallery.js';
import gamesRoutes from './src/routes/games.js';
import expensesRoutes from './src/routes/expenses.js';
import feedRoutes from './src/routes/feed.js';
import foodRoutes from './src/routes/food.js';
import extrasRoutes from './src/routes/extras.js';
import adminRoutes from './src/routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});

app.set('io', io);
initSocket(io);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '15mb' }));
app.use(morgan('dev'));
app.use('/api', apiLimiter);

app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

app.get('/favicon.ico', (_req, res) => res.status(204).end());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Araku Adventure 2026 API',
    mode: env.useDynamoDB ? 'aws-dynamodb' : 'local-json-db',
    storage: env.useS3 ? 'aws-s3' : 'local-uploads',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', wrapRouter(authRoutes));
app.use('/api/trip', wrapRouter(tripRoutes));
app.use('/api/friends', wrapRouter(friendsRoutes));
app.use('/api/itinerary', wrapRouter(itineraryRoutes));
app.use('/api/gallery', wrapRouter(galleryRoutes));
app.use('/api/games', wrapRouter(gamesRoutes));
app.use('/api/expenses', wrapRouter(expensesRoutes));
app.use('/api/feed', wrapRouter(feedRoutes));
app.use('/api/food', wrapRouter(foodRoutes));
app.use('/api/extras', wrapRouter(extrasRoutes));
app.use('/api/admin', wrapRouter(adminRoutes));

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

app.use(errorHandler);

process.on('unhandledRejection', (reason) => {
  console.error('[UnhandledRejection]', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[UncaughtException]', err);
});

async function bootstrap() {
  await initializeDatabase();
  server.listen(env.port, () => {
    console.log(`\nARAKU ADVENTURE 2026 Backend running on http://localhost:${env.port}`);
    console.log(`Database Mode: ${env.useDynamoDB ? 'AWS DynamoDB' : 'Local JSON Store (backend/data/araku-db.json)'}`);
    console.log(`Media Mode: ${env.useS3 ? `AWS S3 (${env.s3Bucket})` : 'Local Disk (/uploads)'}\n`);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal bootstrap error:', err);
  process.exit(1);
});
