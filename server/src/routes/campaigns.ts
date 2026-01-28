import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { sendBulkEmail } from '../services/emailService.js';

const router = express.Router();

// Get all campaigns
router.get('/', authenticateToken, (req: AuthRequest, res) => {
  try {
    const campaigns = db.prepare(
      `SELECT c.*, ea.email as account_email, et.name as template_name
       FROM campaigns c
       LEFT JOIN email_accounts ea ON c.email_account_id = ea.id
       LEFT JOIN email_templates et ON c.template_id = et.id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC`
    ).all(req.userId);

    res.json({ campaigns });
  } catch (error) {
    console.error('Get campaigns error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get campaign by ID
router.get('/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const campaign = db.prepare(
      `SELECT c.*, ea.email as account_email, et.name as template_name
       FROM campaigns c
       LEFT JOIN email_accounts ea ON c.email_account_id = ea.id
       LEFT JOIN email_templates et ON c.template_id = et.id
       WHERE c.id = ? AND c.user_id = ?`
    ).get(id, req.userId);

    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    // Get recipients
    const recipients = db.prepare(
      `SELECT cr.*, co.first_name, co.last_name, co.company
       FROM campaign_recipients cr
       LEFT JOIN contacts co ON cr.contact_id = co.id
       WHERE cr.campaign_id = ?`
    ).all(id);

    res.json({ campaign, recipients });
  } catch (error) {
    console.error('Get campaign error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create campaign
router.post('/', authenticateToken, (req: AuthRequest, res) => {
  try {
    const {
      email_account_id,
      template_id,
      name,
      subject,
      html_content,
      text_content,
      list_ids,
      scheduled_at,
    } = req.body;

    if (!email_account_id || !name || !subject || !html_content) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Verify email account belongs to user
    const account = db.prepare(
      'SELECT * FROM email_accounts WHERE id = ? AND user_id = ?'
    ).get(email_account_id, req.userId);
    if (!account) {
      return res.status(404).json({ error: 'Email account not found' });
    }

    const campaignId = uuidv4();
    db.prepare(
      `INSERT INTO campaigns (id, user_id, email_account_id, template_id, name, subject, html_content, text_content, scheduled_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      campaignId,
      req.userId,
      email_account_id,
      template_id || null,
      name,
      subject,
      html_content,
      text_content || null,
      scheduled_at || null
    );

    // Add recipients from lists
    if (Array.isArray(list_ids) && list_ids.length > 0) {
      const contacts = db.prepare(
        `SELECT id, email FROM contacts WHERE list_id IN (${list_ids.map(() => '?').join(',')})`
      ).all(...list_ids) as any[];

      const insertRecipient = db.prepare(
        'INSERT INTO campaign_recipients (id, campaign_id, contact_id, email) VALUES (?, ?, ?, ?)'
      );

      for (const contact of contacts) {
        insertRecipient.run(uuidv4(), campaignId, contact.id, contact.email);
      }
    }

    const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
    res.status(201).json({ campaign });
  } catch (error) {
    console.error('Create campaign error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update campaign
router.put('/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      subject,
      html_content,
      text_content,
      scheduled_at,
      status,
    } = req.body;

    const campaign = db.prepare(
      'SELECT * FROM campaigns WHERE id = ? AND user_id = ?'
    ).get(id, req.userId);

    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    db.prepare(
      `UPDATE campaigns SET
       name = ?, subject = ?, html_content = ?, text_content = ?,
       scheduled_at = ?, status = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`
    ).run(
      name,
      subject,
      html_content,
      text_content || null,
      scheduled_at || null,
      status || 'draft',
      id,
      req.userId
    );

    const updated = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id);
    res.json({ campaign: updated });
  } catch (error) {
    console.error('Update campaign error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send campaign
router.post('/:id/send', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const campaign = db.prepare(
      'SELECT * FROM campaigns WHERE id = ? AND user_id = ?'
    ).get(id, req.userId) as any;

    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    if (campaign.status === 'sent') {
      return res.status(400).json({ error: 'Campaign already sent' });
    }

    // Get recipients
    const recipients = db.prepare(
      'SELECT * FROM campaign_recipients WHERE campaign_id = ?'
    ).all(id) as any[];

    if (recipients.length === 0) {
      return res.status(400).json({ error: 'No recipients found' });
    }

    // Send emails
    const result = await sendBulkEmail({
      userId: req.userId!,
      emailAccountId: campaign.email_account_id,
      recipients: recipients.map(r => ({ email: r.email })),
      subject: campaign.subject,
      htmlContent: campaign.html_content,
      textContent: campaign.text_content,
    });

    // Update campaign status
    db.prepare(
      'UPDATE campaigns SET status = ?, sent_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run('sent', id);

    // Update recipient statuses
    const updateRecipient = db.prepare(
      'UPDATE campaign_recipients SET status = ?, sent_at = CURRENT_TIMESTAMP WHERE email = ? AND campaign_id = ?'
    );

    for (const recipient of recipients) {
      const resultItem = result.results?.find((r: any) => r.email === recipient.email);
      if (resultItem?.success) {
        updateRecipient.run('sent', recipient.email, id);
      } else {
        updateRecipient.run('failed', recipient.email, id);
        db.prepare(
          'UPDATE campaign_recipients SET error_message = ? WHERE email = ? AND campaign_id = ?'
        ).run(resultItem?.error || 'Unknown error', recipient.email, id);
      }
    }

    res.json({
      message: 'Campaign sent',
      sent: result.sent,
      failed: result.failed,
    });
  } catch (error) {
    console.error('Send campaign error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete campaign
router.delete('/:id', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    const campaign = db.prepare(
      'SELECT * FROM campaigns WHERE id = ? AND user_id = ?'
    ).get(id, req.userId);

    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    db.prepare('DELETE FROM campaigns WHERE id = ? AND user_id = ?').run(id, req.userId);
    res.json({ message: 'Campaign deleted successfully' });
  } catch (error) {
    console.error('Delete campaign error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;




