import express from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { sendBulkEmail } from '../services/emailService.js';

const router = express.Router();

// Send test email
router.post('/send-test', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { emailAccountId, to, subject, htmlContent, textContent } = req.body;

    if (!emailAccountId || !to || !subject || !htmlContent) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await sendBulkEmail({
      userId: req.userId!,
      emailAccountId,
      recipients: [{ email: to }],
      subject,
      htmlContent,
      textContent,
    });

    if (result.success) {
      res.json({ message: 'Test email sent successfully' });
    } else {
      res.status(500).json({ error: result.error || 'Failed to send email' });
    }
  } catch (error) {
    console.error('Send test email error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;




