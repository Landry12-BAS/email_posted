import express from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';

const router = express.Router();

router.use(authenticateToken);
router.use(requireAdmin);

// List users
router.get('/users', (req, res) => {
  const users = db
    .prepare('SELECT id, email, name, is_admin, created_at FROM users ORDER BY created_at DESC')
    .all();
  res.json({ users });
});

// Create user
router.post('/users', async (req, res) => {
  try {
    const { email, password, name, is_admin } = req.body as {
      email?: string;
      password?: string;
      name?: string;
      is_admin?: boolean;
    };

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    db.prepare(
      'INSERT INTO users (id, email, password_hash, name, is_admin) VALUES (?, ?, ?, ?, ?)'
    ).run(userId, email, passwordHash, name || null, is_admin ? 1 : 0);

    const user = db
      .prepare('SELECT id, email, name, is_admin, created_at FROM users WHERE id = ?')
      .get(userId);

    res.status(201).json({ user });
  } catch (error) {
    console.error('Admin create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user (name / admin)
router.patch('/users/:id', (req: AuthRequest, res) => {
  try {
    const targetUserId = req.params.id;
    const { name, is_admin } = req.body as { name?: string; is_admin?: boolean };

    if (req.userId === targetUserId && is_admin === false) {
      return res.status(400).json({ error: 'You cannot remove your own admin access' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(targetUserId);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (typeof name !== 'undefined') {
      db.prepare('UPDATE users SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
        name || null,
        targetUserId
      );
    }
    if (typeof is_admin !== 'undefined') {
      db.prepare('UPDATE users SET is_admin = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
        is_admin ? 1 : 0,
        targetUserId
      );
    }

    const user = db
      .prepare('SELECT id, email, name, is_admin, created_at FROM users WHERE id = ?')
      .get(targetUserId);
    res.json({ user });
  } catch (error) {
    console.error('Admin update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete user
router.delete('/users/:id', (req: AuthRequest, res) => {
  try {
    const targetUserId = req.params.id;
    if (req.userId === targetUserId) {
      return res.status(400).json({ error: 'You cannot delete your own user' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(targetUserId);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(targetUserId);
    res.json({ success: true });
  } catch (error) {
    console.error('Admin delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

