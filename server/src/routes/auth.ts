import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { validatePasswordStrength } from '../utils/passwordPolicy.js';

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const pw = validatePasswordStrength({ password, email });
    if (!pw.ok) {
      return res.status(400).json({ error: pw.reason });
    }

    // Check if user exists
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Bootstrap: first user becomes admin (so someone can access the admin panel)
    const usersCountRow = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    const isAdmin = usersCountRow.count === 0;

    // Create user
    const userId = uuidv4();
    db.prepare(
      'INSERT INTO users (id, email, password_hash, name, is_admin) VALUES (?, ?, ?, ?, ?)'
    ).run(userId, email, passwordHash, name || null, isAdmin ? 1 : 0);

    // Generate token
    const token = jwt.sign(
      { userId },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: userId,
        email,
        name,
        phone: null,
        avatar_path: null,
        is_admin: isAdmin,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate token
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone ?? null,
        avatar_path: user.avatar_path ?? null,
        is_admin: !!user.is_admin,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user
router.get('/me', authenticateToken, (req: AuthRequest, res) => {
  try {
    const user = db
      .prepare('SELECT id, email, name, phone, avatar_path, is_admin, created_at FROM users WHERE id = ?')
      .get(req.userId) as any;
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    user.is_admin = !!user.is_admin;
    user.phone = user.phone ?? null;
    user.avatar_path = user.avatar_path ?? null;
    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;




