import express from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { validatePasswordStrength } from '../utils/passwordPolicy.js';

const router = express.Router();

// ---------- Helpers ----------
const sanitizePhone = (phone: unknown) => {
  if (typeof phone === 'undefined') return undefined;
  if (phone === null) return null;
  if (typeof phone !== 'string') return undefined;
  const trimmed = phone.trim();
  if (!trimmed) return null;
  if (trimmed.length > 32) return undefined;
  return trimmed;
};

// ---------- Profile ----------
router.get('/me', authenticateToken, (req: AuthRequest, res) => {
  try {
    const user = db
      .prepare('SELECT id, email, name, phone, avatar_path, is_admin, created_at FROM users WHERE id = ?')
      .get(req.userId) as any;

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.is_admin = !!user.is_admin;
    res.json({ user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/me', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { name } = req.body as { name?: string };
    const phone = sanitizePhone((req.body as any).phone);

    if (typeof phone === 'undefined') {
      return res.status(400).json({ error: 'Invalid phone number' });
    }

    db.prepare(
      `UPDATE users
       SET name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(name || null, phone, req.userId);

    const user = db
      .prepare('SELECT id, email, name, phone, avatar_path, is_admin, created_at FROM users WHERE id = ?')
      .get(req.userId) as any;
    user.is_admin = !!user.is_admin;
    res.json({ user });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------- Avatar upload ----------
const avatarsDir = path.join(process.cwd(), 'uploads', 'avatars');
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir, { recursive: true });
}

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarsDir),
  filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`),
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

router.post('/me/avatar', authenticateToken, avatarUpload.single('avatar'), (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const current = db.prepare('SELECT avatar_path FROM users WHERE id = ?').get(req.userId) as
      | { avatar_path?: string | null }
      | undefined;

    // Best-effort delete old avatar file if it was in uploads/avatars
    if (current?.avatar_path && current.avatar_path.startsWith('/uploads/avatars/')) {
      const oldDiskPath = path.join(process.cwd(), current.avatar_path.replace(/^\//, ''));
      if (fs.existsSync(oldDiskPath)) {
        try {
          fs.unlinkSync(oldDiskPath);
        } catch {
          // ignore
        }
      }
    }

    const avatarPath = `/uploads/avatars/${req.file.filename}`;
    db.prepare(
      'UPDATE users SET avatar_path = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(avatarPath, req.userId);

    const user = db
      .prepare('SELECT id, email, name, phone, avatar_path, is_admin, created_at FROM users WHERE id = ?')
      .get(req.userId) as any;
    user.is_admin = !!user.is_admin;

    res.json({ user });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------- Password change ----------
router.post('/me/password', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { current_password, new_password } = req.body as {
      current_password?: string;
      new_password?: string;
    };

    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    const emailRow = db.prepare('SELECT email FROM users WHERE id = ?').get(req.userId) as
      | { email: string }
      | undefined;

    const pw = validatePasswordStrength({ password: new_password, email: emailRow?.email });
    if (!pw.ok) {
      return res.status(400).json({ error: pw.reason });
    }

    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.userId) as any;
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const ok = await bcrypt.compare(current_password, user.password_hash);
    if (!ok) {
      // Don't use 401 here: the frontend treats 401 as "session expired" and logs the user out.
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const passwordHash = await bcrypt.hash(new_password, 10);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
      passwordHash,
      req.userId
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

