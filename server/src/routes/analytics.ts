import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = express.Router();

// Get campaign analytics
router.get('/campaigns/:campaignId', authenticateToken, (req: AuthRequest, res) => {
  try {
    const { campaignId } = req.params;

    // Verify campaign belongs to user
    const campaign = db.prepare(
      'SELECT * FROM campaigns WHERE id = ? AND user_id = ?'
    ).get(campaignId, req.userId);

    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    // Get recipient stats
    const stats = db.prepare(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN opened_at IS NOT NULL THEN 1 ELSE 0 END) as opened,
        SUM(CASE WHEN clicked_at IS NOT NULL THEN 1 ELSE 0 END) as clicked
       FROM campaign_recipients
       WHERE campaign_id = ?`
    ).get(campaignId) as any;

    // Calculate rates
    const openRate = stats.sent > 0 ? (stats.opened / stats.sent) * 100 : 0;
    const clickRate = stats.sent > 0 ? (stats.clicked / stats.sent) * 100 : 0;

    res.json({
      campaign_id: campaignId,
      total: stats.total,
      sent: stats.sent,
      failed: stats.failed,
      opened: stats.opened,
      clicked: stats.clicked,
      open_rate: Math.round(openRate * 100) / 100,
      click_rate: Math.round(clickRate * 100) / 100,
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Track email open
router.get('/track/open/:recipientId', (req, res) => {
  try {
    const { recipientId } = req.params;

    // Update recipient opened_at
    db.prepare(
      'UPDATE campaign_recipients SET opened_at = CURRENT_TIMESTAMP WHERE id = ? AND opened_at IS NULL'
    ).run(recipientId);

    // Log analytics event
    db.prepare(
      `INSERT INTO email_analytics (id, campaign_id, recipient_id, event_type, ip_address, user_agent)
       SELECT ?, campaign_id, ?, 'open', ?, ? FROM campaign_recipients WHERE id = ?`
    ).run(uuidv4(), recipientId, req.ip, req.get('user-agent'), recipientId);

    // Return 1x1 transparent pixel
    const pixel = Buffer.from(
      'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      'base64'
    );
    res.type('image/gif').send(pixel);
  } catch (error) {
    console.error('Track open error:', error);
    res.status(500).send();
  }
});

// Track email click
router.get('/track/click/:recipientId', (req, res) => {
  try {
    const { recipientId } = req.params;
    const { url } = req.query;

    // Update recipient clicked_at
    db.prepare(
      'UPDATE campaign_recipients SET clicked_at = CURRENT_TIMESTAMP WHERE id = ? AND clicked_at IS NULL'
    ).run(recipientId);

    // Log analytics event
    db.prepare(
      `INSERT INTO email_analytics (id, campaign_id, recipient_id, event_type, event_data, ip_address, user_agent)
       SELECT ?, campaign_id, ?, 'click', ?, ?, ? FROM campaign_recipients WHERE id = ?`
    ).run(
      uuidv4(),
      recipientId,
      JSON.stringify({ url }),
      req.ip,
      req.get('user-agent'),
      recipientId
    );

    // Redirect to original URL
    if (url && typeof url === 'string') {
      res.redirect(url);
    } else {
      res.status(400).json({ error: 'URL parameter required' });
    }
  } catch (error) {
    console.error('Track click error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

