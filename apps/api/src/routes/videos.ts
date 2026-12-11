import { Router } from 'express';
import { Prisma, VideoKind } from '@prisma/client';
import { z } from 'zod';
import { buildAutoThumbnailUrl, deleteCloudinaryVideo } from '../lib/cloudinary.js';
import { db } from '../lib/db.js';
import { asyncHandler, AuthRequest, optionalAuth, param, requireAuth } from '../middleware/auth.js';

export const videosRouter = Router();

export const publicAuthorSelect = {
  id: true,
  name: true,
  handle: true,
  avatar: true,
  _count: {
    select: {
      subscribers: true,
    },
  },
} as const;

const videoInclude = {
  author: { select: publicAuthorSelect },
  _count: { select: { likes: true, comments: true } },
} as const;

async function enrichVideoFlags<T extends { id: string }>(videos: T[], userId?: string) {
  if (!userId || videos.length === 0) {
    return videos.map((v) => ({ ...v, isLiked: false }));
  }
  const likedRows = await db.like.findMany({
    where: { userId, videoId: { in: videos.map((v) => v.id) } },
    select: { videoId: true },
  });
  const likedSet = new Set(likedRows.map((r) => r.videoId));
  return videos.map((v) => ({ ...v, isLiked: likedSet.has(v.id) }));
}

videosRouter.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const kind =
      req.query.kind === 'SHORT'
        ? VideoKind.SHORT
        : req.query.kind === 'LONG'
          ? VideoKind.LONG
          : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'latest';
    const feed = typeof req.query.feed === 'string' ? req.query.feed : '';
    const authorId = typeof req.query.authorId === 'string' ? req.query.authorId : '';
    const limit = Math.min(Number(req.query.limit) || 48, 80);

    if ((feed === 'subscriptions' || feed === 'liked' || feed === 'history') && !req.userId) {
      res.json([]);
      return;
    }

    if (feed === 'history' && req.userId) {
      const historyRows = await db.watchHistory.findMany({
        where: { userId: req.userId },
        orderBy: { watchedAt: 'desc' },
        take: limit,
        include: {
          video: { include: videoInclude },
        },
      });
      const videos = historyRows
        .map((row) => row.video)
        .filter((v) => (!kind || v.kind === kind));
      res.json(await enrichVideoFlags(videos, req.userId));
      return;
    }

    const where: Prisma.VideoWhereInput = {
      ...(kind ? { kind } : {}),
      ...(authorId ? { authorId } : {}),
      ...(category && category !== 'Barchasi' ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
              { author: { name: { contains: q, mode: 'insensitive' } } },
              { author: { handle: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    if (feed === 'subscriptions' && req.userId) {
      const subs = await db.subscription.findMany({
        where: { subscriberId: req.userId },
        select: { channelId: true },
      });
      const channelIds = subs.map((s) => s.channelId);
      if (channelIds.length === 0) {
        res.json([]);
        return;
      }
      where.authorId = { in: channelIds };
    }

    if (feed === 'liked' && req.userId) {
      where.likes = { some: { userId: req.userId } };
    }

    const orderBy: Prisma.VideoOrderByWithRelationInput[] =
      sort === 'trending' || sort === 'popular'
        ? [{ views: 'desc' }, { createdAt: 'desc' }]
        : [{ createdAt: 'desc' }];

    const videos = await db.video.findMany({
      where,
      include: videoInclude,
      orderBy,
      take: limit,
    });

    res.json(await enrichVideoFlags(videos, req.userId));
  })
);

videosRouter.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = param(req.params.id);
    const video = await db.video.findUnique({
      where: { id },
      include: {
        ...videoInclude,
        comments: {
          include: { author: { select: publicAuthorSelect } },
          orderBy: { createdAt: 'desc' },
          take: 100,
        },
      },
    });

    if (!video) {
      res.status(404).json({ message: 'Video topilmadi' });
      return;
    }

    // Record view & history asynchronously
    db.video
      .update({ where: { id: video.id }, data: { views: { increment: 1 } } })
      .catch(() => undefined);

    if (req.userId) {
      db.watchHistory
        .upsert({
          where: { userId_videoId: { userId: req.userId, videoId: video.id } },
          update: { watchedAt: new Date() },
          create: { userId: req.userId, videoId: video.id },
        })
        .catch(() => undefined);
    }

    let isLiked = false;
    let isSubscribed = false;
    if (req.userId) {
      const [like, sub] = await Promise.all([
        db.like.findUnique({
          where: { userId_videoId: { userId: req.userId, videoId: video.id } },
          select: { userId: true },
        }),
        db.subscription.findUnique({
          where: { subscriberId_channelId: { subscriberId: req.userId, channelId: video.authorId } },
          select: { subscriberId: true },
        }),
      ]);
      isLiked = Boolean(like);
      isSubscribed = Boolean(sub);
    }

    const relatedRaw = await db.video.findMany({
      where: {
        id: { not: video.id },
        kind: video.kind,
      },
      include: videoInclude,
      orderBy: [{ views: 'desc' }, { createdAt: 'desc' }],
      take: 12,
    });

    res.json({
      ...video,
      views: video.views + 1,
      isLiked,
      isSubscribed,
      related: await enrichVideoFlags(relatedRaw, req.userId),
    });
  })
);

videosRouter.post(
  '/',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(2, 'Sarlavha kamida 2 ta belgi bo‘lsin').max(140),
        description: z.string().trim().max(5000).optional(),
        url: z.string().trim().url('Video havolasi noto‘g‘ri'),
        publicId: z.string().trim().optional(),
        thumbnail: z.string().trim().url().optional().or(z.literal('')),
        duration: z.number().int().nonnegative().optional(),
        width: z.number().int().positive().optional(),
        height: z.number().int().positive().optional(),
        kind: z.nativeEnum(VideoKind),
        category: z.string().trim().min(1).max(40).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Video ma’lumotlari noto‘g‘ri' });
      return;
    }

    const data = parsed.data;
    const thumbnail = data.thumbnail || buildAutoThumbnailUrl(data.publicId) || null;

    const video = await db.video.create({
      data: {
        title: data.title,
        description: data.description || '',
        url: data.url,
        publicId: data.publicId || null,
        thumbnail,
        duration: data.duration ?? 0,
        width: data.width ?? null,
        height: data.height ?? null,
        kind: data.kind,
        category: data.category || 'Boshqa',
        authorId: req.userId!,
      },
      include: videoInclude,
    });

    res.status(201).json({ ...video, isLiked: false });
  })
);

videosRouter.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const video = await db.video.findUnique({
      where: { id: param(req.params.id) },
      select: { id: true, authorId: true, publicId: true },
    });

    if (!video) {
      res.status(404).json({ message: 'Video topilmadi' });
      return;
    }
    if (video.authorId !== req.userId) {
      res.status(403).json({ message: 'Faqat o‘zingizning videongizni o‘chira olasiz' });
      return;
    }

    await db.video.delete({ where: { id: video.id } });
    await deleteCloudinaryVideo(video.publicId);

    res.json({ ok: true });
  })
);

videosRouter.post(
  '/:id/like',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const videoId = param(req.params.id);
    const exists = await db.video.findUnique({ where: { id: videoId }, select: { id: true } });
    if (!exists) {
      res.status(404).json({ message: 'Video topilmadi' });
      return;
    }

    const key = { userId_videoId: { userId: req.userId!, videoId } };
    const existing = await db.like.findUnique({ where: key });

    let liked = false;
    if (existing) {
      await db.like.delete({ where: key });
    } else {
      await db.like.create({ data: { userId: req.userId!, videoId } });
      liked = true;
    }

    const likesCount = await db.like.count({ where: { videoId } });
    res.json({ liked, likesCount });
  })
);

videosRouter.post(
  '/:id/comments',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const videoId = param(req.params.id);
    const exists = await db.video.findUnique({ where: { id: videoId }, select: { id: true } });
    if (!exists) {
      res.status(404).json({ message: 'Video topilmadi' });
      return;
    }

    const parsed = z.string().trim().min(1, 'Izoh matnini yozing').max(1000).safeParse(req.body.text);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Izoh yozing' });
      return;
    }

    const comment = await db.comment.create({
      data: {
        text: parsed.data,
        videoId,
        authorId: req.userId!,
      },
      include: { author: { select: publicAuthorSelect } },
    });

    res.status(201).json(comment);
  })
);

videosRouter.delete(
  '/:id/comments/:commentId',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const commentId = param(req.params.commentId);
    const videoId = param(req.params.id);
    const comment = await db.comment.findUnique({
      where: { id: commentId },
      select: { id: true, authorId: true, videoId: true },
    });

    if (!comment || comment.videoId !== videoId) {
      res.status(404).json({ message: 'Izoh topilmadi' });
      return;
    }
    if (comment.authorId !== req.userId) {
      res.status(403).json({ message: 'Faqat o‘z izohingizni o‘chira olasiz' });
      return;
    }

    await db.comment.delete({ where: { id: comment.id } });
    res.json({ ok: true });
  })
);
