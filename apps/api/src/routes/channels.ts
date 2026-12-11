import { Router } from 'express';
import { db } from '../lib/db.js';
import { asyncHandler, AuthRequest, optionalAuth, param, requireAuth } from '../middleware/auth.js';
import { publicAuthorSelect } from './videos.js';

export const channelsRouter = Router();

channelsRouter.get(
  '/:idOrHandle',
  optionalAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const raw = param(req.params.idOrHandle).replace(/^@/, '');
    const channel = await db.user.findFirst({
      where: {
        OR: [{ id: raw }, { handle: raw.toLowerCase() }],
      },
      select: {
        id: true,
        name: true,
        handle: true,
        avatar: true,
        bio: true,
        createdAt: true,
        _count: {
          select: {
            subscribers: true,
            subscriptions: true,
            videos: true,
          },
        },
      },
    });

    if (!channel) {
      res.status(404).json({ message: 'Kanal topilmadi' });
      return;
    }

    const [videos, viewsAgg, sub] = await Promise.all([
      db.video.findMany({
        where: { authorId: channel.id },
        include: {
          author: { select: publicAuthorSelect },
          _count: { select: { likes: true, comments: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      db.video.aggregate({
        where: { authorId: channel.id },
        _sum: { views: true },
      }),
      req.userId
        ? db.subscription.findUnique({
            where: {
              subscriberId_channelId: {
                subscriberId: req.userId,
                channelId: channel.id,
              },
            },
            select: { subscriberId: true },
          })
        : Promise.resolve(null),
    ]);

    res.json({
      channel: {
        ...channel,
        totalViews: viewsAgg._sum.views || 0,
        isSubscribed: Boolean(sub),
      },
      videos,
    });
  })
);

channelsRouter.post(
  '/:id/subscribe',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const channelId = param(req.params.id);
    if (channelId === req.userId) {
      res.status(400).json({ message: 'O‘z kanalingizga obuna bo‘la olmaysiz' });
      return;
    }

    const exists = await db.user.findUnique({ where: { id: channelId }, select: { id: true } });
    if (!exists) {
      res.status(404).json({ message: 'Kanal topilmadi' });
      return;
    }

    const key = {
      subscriberId_channelId: {
        subscriberId: req.userId!,
        channelId,
      },
    };
    const existing = await db.subscription.findUnique({ where: key });

    let subscribed = false;
    if (existing) {
      await db.subscription.delete({ where: key });
    } else {
      await db.subscription.create({
        data: { subscriberId: req.userId!, channelId },
      });
      subscribed = true;
    }

    const subscribersCount = await db.subscription.count({ where: { channelId } });
    res.json({ subscribed, subscribersCount });
  })
);
