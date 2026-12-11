import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { initCloudinary, isCloudinaryConfigured } from './lib/cloudinary.js';
import { db } from './lib/db.js';
import { authRouter } from './routes/auth.js';
import { channelsRouter } from './routes/channels.js';
import { uploadsRouter } from './routes/uploads.js';
import { videosRouter } from './routes/videos.js';

initCloudinary();

const app = express();
const port = Number(process.env.PORT || 4000);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/$/, '');
      if (allowedOrigins.includes('*') || allowedOrigins.includes(clean)) {
        return callback(null, true);
      }
      if (process.env.ALLOW_VERCEL_PREVIEWS === 'true' && /\.vercel\.app$/.test(clean)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS bloklandi: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await db.$queryRaw`SELECT 1`;
    res.json({
      ok: true,
      db: 'connected',
      cloudinary: isCloudinaryConfigured(),
    });
  } catch (err) {
    console.error('Health check DB error:', err);
    res.status(500).json({ ok: false, db: 'disconnected' });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/videos', videosRouter);
app.use('/api/channels', channelsRouter);

app.use((_req, res) => {
  res.status(404).json({ message: 'Yo‘nalish topilmadi' });
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  const message = err instanceof Error && err.message.startsWith('CORS') ? err.message : 'Server xatosi';
  res.status(500).json({ message });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Vidora API listening on :${port}`);
});
