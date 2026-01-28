import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = express.Router();

// Get all contact lists
router.get('/lists', authenticateToken, (req: AuthRequest, res) => {
  try {
    const lists = db.prepare(
      'SELECT * FROM contact_lists WHERE user_id = ? ORDER BY created_at DESC'
    ).all(req.userId);

    res.json({ lists });
  } catch (error) {
    console.error('Get lists error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create contact list
router.post('/lists', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'List name is required' });
    }

    const listId = uuidv4();
    db.prepare(
      'INSERT INTO contact_lists (id, user_id, name, description) VALUES (?, ?, ?, ?)'
    ).run(listId, req.userId, name, description || null);

    const list = db.prepare('SELECT * FROM contact_lists WHERE id = ?').get(listId);
    res.status(201).json({ list });
  } catch (error) {
    console.error('Create list error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update contact list
router.put('/lists/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const list = db.prepare('SELECT * FROM contact_lists WHERE id = ? AND user_id = ?').get(id, req.userId);
    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    db.prepare(
      'UPDATE contact_lists SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?'
    ).run(name, description || null, id, req.userId);

    const updated = db.prepare('SELECT * FROM contact_lists WHERE id = ?').get(id);
    res.json({ list: updated });
  } catch (error) {
    console.error('Update list error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete contact list
router.delete('/lists/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const list = db.prepare('SELECT * FROM contact_lists WHERE id = ? AND user_id = ?').get(id, req.userId);
    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    db.prepare('DELETE FROM contact_lists WHERE id = ? AND user_id = ?').run(id, req.userId);
    res.json({ message: 'List deleted successfully' });
  } catch (error) {
    console.error('Delete list error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get contacts in a list
router.get('/lists/:listId/contacts', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { listId } = req.params;

    // Verify list belongs to user
    const list = db.prepare('SELECT * FROM contact_lists WHERE id = ? AND user_id = ?').get(listId, req.userId);
    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    const contacts = db.prepare(
      'SELECT * FROM contacts WHERE list_id = ? ORDER BY created_at DESC'
    ).all(listId);

    res.json({ contacts });
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add contact to list
router.post('/lists/:listId/contacts', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { listId } = req.params;
    const { email, first_name, last_name, company, tags, custom_fields } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Verify list belongs to user
    const list = db.prepare('SELECT * FROM contact_lists WHERE id = ? AND user_id = ?').get(listId, req.userId);
    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    const contactId = uuidv4();
    try {
      db.prepare(
        `INSERT INTO contacts (id, list_id, email, first_name, last_name, company, tags, custom_fields)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        contactId,
        listId,
        email,
        first_name || null,
        last_name || null,
        company || null,
        tags ? JSON.stringify(tags) : null,
        custom_fields ? JSON.stringify(custom_fields) : null
      );

      const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(contactId);
      res.status(201).json({ contact });
    } catch (error: any) {
      if (error.message.includes('UNIQUE constraint')) {
        return res.status(400).json({ error: 'Contact already exists in this list' });
      }
      throw error;
    }
  } catch (error) {
    console.error('Add contact error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bulk import contacts
router.post('/lists/:listId/contacts/bulk', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { listId } = req.params;
    const { contacts } = req.body;

    if (!Array.isArray(contacts) || contacts.length === 0) {
      return res.status(400).json({ error: 'Contacts array is required' });
    }

    // Verify list belongs to user
    const list = db.prepare('SELECT * FROM contact_lists WHERE id = ? AND user_id = ?').get(listId, req.userId);
    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    const insertStmt = db.prepare(
      `INSERT OR IGNORE INTO contacts (id, list_id, email, first_name, last_name, company, tags, custom_fields)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const results = { added: 0, skipped: 0, invalid: 0 };
    for (const contact of contacts) {
      const email = typeof contact.email === 'string' ? contact.email.trim() : '';
      if (!email) {
        results.invalid++;
        continue;
      }
      // Basic email sanity check
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        results.invalid++;
        continue;
      }

      try {
        const info = insertStmt.run(
          uuidv4(),
          listId,
          email,
          contact.first_name || null,
          contact.last_name || null,
          contact.company || null,
          contact.tags ? JSON.stringify(contact.tags) : null,
          contact.custom_fields ? JSON.stringify(contact.custom_fields) : null
        );
        // INSERT OR IGNORE: if duplicate, changes === 0
        if ((info as any).changes === 1) results.added++;
        else results.skipped++;
      } catch (error) {
        results.skipped++;
      }
    }

    res.json({ message: 'Contacts imported', ...results });
  } catch (error) {
    console.error('Bulk import error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update contact
router.put('/contacts/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { email, first_name, last_name, company, tags, custom_fields } = req.body;

    // Verify contact belongs to user's list
    const contact = db.prepare(
      `SELECT c.* FROM contacts c
       JOIN contact_lists cl ON c.list_id = cl.id
       WHERE c.id = ? AND cl.user_id = ?`
    ).get(id, req.userId);

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    db.prepare(
      `UPDATE contacts SET
       email = ?, first_name = ?, last_name = ?, company = ?,
       tags = ?, custom_fields = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(
      email,
      first_name || null,
      last_name || null,
      company || null,
      tags ? JSON.stringify(tags) : null,
      custom_fields ? JSON.stringify(custom_fields) : null,
      id
    );

    const updated = db.prepare('SELECT * FROM contacts WHERE id = ?').get(id);
    res.json({ contact: updated });
  } catch (error) {
    console.error('Update contact error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete contact
router.delete('/contacts/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    // Verify contact belongs to user's list
    const contact = db.prepare(
      `SELECT c.* FROM contacts c
       JOIN contact_lists cl ON c.list_id = cl.id
       WHERE c.id = ? AND cl.user_id = ?`
    ).get(id, req.userId);

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    db.prepare('DELETE FROM contacts WHERE id = ?').run(id);
    res.json({ message: 'Contact deleted successfully' });
  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;




