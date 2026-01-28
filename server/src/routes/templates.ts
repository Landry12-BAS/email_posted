import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = express.Router();

// Get all templates
router.get('/', authenticateToken, (req: AuthRequest, res) => {
  try {
    const templates = db.prepare(
      'SELECT * FROM email_templates WHERE user_id = ? ORDER BY created_at DESC'
    ).all(req.userId);

    res.json({ templates });
  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get template by ID
router.get('/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const template = db.prepare(
      'SELECT * FROM email_templates WHERE id = ? AND user_id = ?'
    ).get(id, req.userId);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    res.json({ template });
  } catch (error) {
    console.error('Get template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create template
router.post('/', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { name, subject, html_content, text_content, is_responsive } = req.body;

    if (!name || !html_content) {
      return res.status(400).json({ error: 'Name and HTML content are required' });
    }

    const templateId = uuidv4();
    db.prepare(
      `INSERT INTO email_templates (id, user_id, name, subject, html_content, text_content, is_responsive)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      templateId,
      req.userId,
      name,
      subject || null,
      html_content,
      text_content || null,
      is_responsive !== false ? 1 : 0
    );

    const template = db.prepare('SELECT * FROM email_templates WHERE id = ?').get(templateId);
    res.status(201).json({ template });
  } catch (error) {
    console.error('Create template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update template
router.put('/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { name, subject, html_content, text_content, is_responsive } = req.body;

    const template = db.prepare(
      'SELECT * FROM email_templates WHERE id = ? AND user_id = ?'
    ).get(id, req.userId);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    db.prepare(
      `UPDATE email_templates SET
       name = ?, subject = ?, html_content = ?, text_content = ?,
       is_responsive = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`
    ).run(
      name,
      subject || null,
      html_content,
      text_content || null,
      is_responsive !== false ? 1 : 0,
      id,
      req.userId
    );

    const updated = db.prepare('SELECT * FROM email_templates WHERE id = ?').get(id);
    res.json({ template: updated });
  } catch (error) {
    console.error('Update template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete template
router.delete('/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const template = db.prepare(
      'SELECT * FROM email_templates WHERE id = ? AND user_id = ?'
    ).get(id, req.userId);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    db.prepare('DELETE FROM email_templates WHERE id = ? AND user_id = ?').run(id, req.userId);
    res.json({ message: 'Template deleted successfully' });
  } catch (error) {
    console.error('Delete template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;




