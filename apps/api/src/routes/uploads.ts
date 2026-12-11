import { Router } from 'express';
import { z } from 'zod';
import { isCloudinaryConfigured, signCloudinaryUpload } from '../lib/cloudinary.js';
import { requireAuth } from '../middleware/auth.js';

export const uploadsRouter = Router();

uploadsRouter.get('/status', (_req, res) => {
  res.json({ cloudinaryConfigured: isCloudinaryConfigured() });
});

uploadsRouter.post('/signature', requireAuth, (req, res) => {
  if (!isCloudinaryConfigured()) {
    res.status(503).json({
      message:
        'Cloudinary sozlanmagan. Railway env o‘zgaruvchilariga CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY va CLOUDINARY_API_SECRET kiriting yoki video URL orqali yuklang.',
    });
    return;
  }

  const parsed = z
    .object({
      kind: z.enum(['LONG', 'SHORT', 'THUMBNAIL', 'AVATAR']).default('LONG'),
    })
    .safeParse(req.body);

  const kind = parsed.success ? parsed.data.kind : 'LONG';
  const folderMap: Record<string, string> = {
    LONG: 'vidora/videos',
    SHORT: 'vidora/shorts',
    THUMBNAIL: 'vidora/thumbnails',
    AVATAR: 'vidora/avatars',
  };

  const payload = signCloudinaryUpload(folderMap[kind] || 'vidora/videos');
  res.json({
    ...payload,
    resourceType: kind === 'THUMBNAIL' || kind === 'AVATAR' ? 'image' : 'video',
  });
});
