import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { asyncHandler, AuthRequest, requireAuth, signToken } from '../middleware/auth.js';

export const authRouter = Router();

function slugifyHandle(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '')
    .slice(0, 18);
  return cleaned.length >= 3 ? cleaned : `kanal${Math.floor(100 + Math.random() * 900)}`;
}

async function generateUniqueHandle(name: string): Promise<string> {
  const base = slugifyHandle(name);
  let candidate = base;
  let attempt = 0;
  while (await db.user.findUnique({ where: { handle: candidate }, select: { id: true } })) {
    attempt += 1;
    candidate = `${base}${Math.floor(10 + Math.random() * 990)}`;
    if (attempt > 10) {
      candidate = `${base}${Date.now().toString().slice(-4)}`;
      break;
    }
  }
  return candidate;
}

const userSelect = {
  id: true,
  name: true,
  handle: true,
  email: true,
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
} as const;

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2, 'Ism kamida 2 ta belgi bo‘lsin').max(50),
        email: z.string().trim().email('Email noto‘g‘ri'),
        password: z.string().min(6, 'Parol kamida 6 ta belgi bo‘lsin').max(100),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Ma’lumotlarni tekshiring' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      res.status(409).json({ message: 'Bu email allaqachon ro‘yxatdan o‘tgan' });
      return;
    }

    const handle = await generateUniqueHandle(parsed.data.name);
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const user = await db.user.create({
      data: {
        name: parsed.data.name,
        handle,
        email,
        passwordHash,
      },
      select: userSelect,
    });

    res.status(201).json({
      token: signToken(user.id),
      user,
    });
  })
);

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = z
      .object({
        email: z.string().trim().email(),
        password: z.string().min(1),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ message: 'Email yoki parol noto‘g‘ri' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const userWithPass = await db.user.findUnique({ where: { email } });
    if (!userWithPass || !(await bcrypt.compare(parsed.data.password, userWithPass.passwordHash))) {
      res.status(401).json({ message: 'Email yoki parol noto‘g‘ri' });
      return;
    }

    const user = await db.user.findUnique({
      where: { id: userWithPass.id },
      select: userSelect,
    });

    res.json({
      token: signToken(userWithPass.id),
      user,
    });
  })
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await db.user.findUnique({
      where: { id: req.userId },
      select: userSelect,
    });
    if (!user) {
      res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
      return;
    }
    res.json({ user });
  })
);

authRouter.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(50).optional(),
        handle: z
          .string()
          .trim()
          .min(3)
          .max(24)
          .regex(/^[a-zA-Z0-9_]+$/, 'Handle faqat harf, raqam va _ dan iborat bo‘lsin')
          .optional(),
        bio: z.string().trim().max(300).optional(),
        avatar: z.string().url().nullable().optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Ma’lumotlar noto‘g‘ri' });
      return;
    }

    const nextHandle = parsed.data.handle?.toLowerCase();
    if (nextHandle) {
      const taken = await db.user.findFirst({
        where: { handle: nextHandle, NOT: { id: req.userId } },
        select: { id: true },
      });
      if (taken) {
        res.status(409).json({ message: 'Bu @handle band, boshqasini tanlang' });
        return;
      }
    }

    const user = await db.user.update({
      where: { id: req.userId },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(nextHandle !== undefined ? { handle: nextHandle } : {}),
        ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
        ...(parsed.data.avatar !== undefined ? { avatar: parsed.data.avatar } : {}),
      },
      select: userSelect,
    });

    res.json({ user });
  })
);
