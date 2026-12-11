import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export type AuthRequest = Request & { userId?: string };

const getSecret = () => process.env.JWT_SECRET || 'vidora-dev-secret-change-in-production';

export function signToken(userId: string): string {
  return jwt.sign({ id: userId }, getSecret(), { expiresIn: '30d' });
}

function extractUserId(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return undefined;
  const token = header.slice(7).trim();
  if (!token) return undefined;
  const decoded = jwt.verify(token, getSecret()) as { id: string };
  return decoded.id;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const userId = extractUserId(req);
    if (!userId) {
      res.status(401).json({ message: 'Kirish talab qilinadi' });
      return;
    }
    req.userId = userId;
    next();
  } catch {
    res.status(401).json({ message: 'Sessiya muddati tugagan, qayta kiring' });
  }
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  try {
    req.userId = extractUserId(req);
  } catch {
    req.userId = undefined;
  }
  next();
}

export function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

export function asyncHandler(
  fn: (req: AuthRequest, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
