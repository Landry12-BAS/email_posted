import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { encrypt } from '../utils/encryption.js';

const router = express.Router();

// Get all email accounts
router.get('/', authenticateToken, (req: AuthRequest, res) => {
  try {
    const accounts = db.prepare(
      'SELECT id, name, email, smtp_host, smtp_port, smtp_secure, is_default, created_at FROM email_accounts WHERE user_id = ? ORDER BY is_default DESC, created_at DESC'
    ).all(req.userId);

    res.json({ accounts });
  } catch (error) {
    console.error('Get accounts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create email account
router.post('/', authenticateToken, (req: AuthRequest, res) => {
  try {
    const {
      name,
      email,
      smtp_host,
      smtp_port,
      smtp_user,
      smtp_password,
      smtp_secure,
      is_default,
    } = req.body;

    if (!name || !email || !smtp_host || !smtp_port || !smtp_user || !smtp_password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Encrypt password
    const encryptedPassword = encrypt(smtp_password);

    // If this is set as default, unset other defaults
    if (is_default) {
      db.prepare(
        'UPDATE email_accounts SET is_default = 0 WHERE user_id = ?'
      ).run(req.userId);
    }

    const accountId = uuidv4();
    db.prepare(
      `INSERT INTO email_accounts (id, user_id, name, email, smtp_host, smtp_port, smtp_user, smtp_password_encrypted, smtp_secure, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      accountId,
      req.userId,
      name,
      email,
      smtp_host,
      smtp_port,
      smtp_user,
      encryptedPassword,
      smtp_secure !== false ? 1 : 0,
      is_default ? 1 : 0
    );

    const account = db.prepare(
      'SELECT id, name, email, smtp_host, smtp_port, smtp_secure, is_default, created_at FROM email_accounts WHERE id = ?'
    ).get(accountId);

    res.status(201).json({ account });
  } catch (error) {
    console.error('Create account error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update email account
router.put('/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      email,
      smtp_host,
      smtp_port,
      smtp_user,
      smtp_password,
      smtp_secure,
      is_default,
    } = req.body;

    const account = db.prepare(
      'SELECT * FROM email_accounts WHERE id = ? AND user_id = ?'
    ).get(id, req.userId);

    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }

    // If this is set as default, unset other defaults
    if (is_default) {
      db.prepare(
        'UPDATE email_accounts SET is_default = 0 WHERE user_id = ? AND id != ?'
      ).run(req.userId, id);
    }

    // Encrypt password if provided
    let encryptedPassword = (account as any).smtp_password_encrypted;
    if (smtp_password) {
      encryptedPassword = encrypt(smtp_password);
    }

    db.prepare(
      `UPDATE email_accounts SET
       name = ?, email = ?, smtp_host = ?, smtp_port = ?, smtp_user = ?,
       smtp_password_encrypted = ?, smtp_secure = ?, is_default = ?
       WHERE id = ? AND user_id = ?`
    ).run(
      name,
      email,
      smtp_host,
      smtp_port,
      smtp_user,
      encryptedPassword,
      smtp_secure !== false ? 1 : 0,
      is_default ? 1 : 0,
      id,
      req.userId
    );

    const updated = db.prepare(
      'SELECT id, name, email, smtp_host, smtp_port, smtp_secure, is_default, created_at FROM email_accounts WHERE id = ?'
    ).get(id);

    res.json({ account: updated });
  } catch (error) {
    console.error('Update account error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete email account
router.delete('/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const account = db.prepare(
      'SELECT * FROM email_accounts WHERE id = ? AND user_id = ?'
    ).get(id, req.userId);

    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }

    db.prepare('DELETE FROM email_accounts WHERE id = ? AND user_id = ?').run(id, req.userId);
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;




