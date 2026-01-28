import { Response, NextFunction } from 'express';
import { db } from '../database/index.js';
import { AuthRequest } from './auth.js';

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.userId) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const user = db
    .prepare('SELECT id, is_admin FROM users WHERE id = ?')
    .get(req.userId) as { id: string; is_admin: number } | undefined;

  if (!user) {
    return res.status(401).json({ error: 'User not found' });
  }

  if (!user.is_admin) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  next();
}

