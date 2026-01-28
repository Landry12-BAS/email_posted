import express from 'express';
import { db } from '../database/index.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = express.Router();

const coerceBool = (v: any) => (v ? 1 : 0);

function ensureRow(userId: string) {
  db.prepare(
    `INSERT OR IGNORE INTO user_settings (user_id)
     VALUES (?)`
  ).run(userId);
}

router.get('/me', authenticateToken, (req: AuthRequest, res) => {
  try {
    ensureRow(req.userId!);
    const row = db
      .prepare(
        `SELECT timezone, time_format, date_format,
                notifications_disabled, notify_sms_credit_low, notify_invoices_by_email, support_access_allowed,
                language
         FROM user_settings
         WHERE user_id = ?`
      )
      .get(req.userId) as any;

    res.json({
      settings: {
        timezone: row.timezone,
        time_format: row.time_format,
        date_format: row.date_format,
        notifications_disabled: !!row.notifications_disabled,
        notify_sms_credit_low: !!row.notify_sms_credit_low,
        notify_invoices_by_email: !!row.notify_invoices_by_email,
        support_access_allowed: !!row.support_access_allowed,
        language: row.language,
      },
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/me', authenticateToken, (req: AuthRequest, res) => {
  try {
    ensureRow(req.userId!);

    const {
      timezone,
      time_format,
      date_format,
      notifications_disabled,
      notify_sms_credit_low,
      notify_invoices_by_email,
      support_access_allowed,
      language,
    } = req.body as any;

    if (timezone && typeof timezone !== 'string') return res.status(400).json({ error: 'Invalid timezone' });
    if (language && typeof language !== 'string') return res.status(400).json({ error: 'Invalid language' });

    if (time_format && !['24h', '12h'].includes(time_format)) {
      return res.status(400).json({ error: 'Invalid time format' });
    }
    if (date_format && !['DD-MM-YYYY', 'MM-DD-YYYY'].includes(date_format)) {
      return res.status(400).json({ error: 'Invalid date format' });
    }

    db.prepare(
      `UPDATE user_settings SET
        timezone = COALESCE(?, timezone),
        time_format = COALESCE(?, time_format),
        date_format = COALESCE(?, date_format),
        notifications_disabled = COALESCE(?, notifications_disabled),
        notify_sms_credit_low = COALESCE(?, notify_sms_credit_low),
        notify_invoices_by_email = COALESCE(?, notify_invoices_by_email),
        support_access_allowed = COALESCE(?, support_access_allowed),
        language = COALESCE(?, language),
        updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`
    ).run(
      timezone ?? null,
      time_format ?? null,
      date_format ?? null,
      typeof notifications_disabled === 'undefined' ? null : coerceBool(notifications_disabled),
      typeof notify_sms_credit_low === 'undefined' ? null : coerceBool(notify_sms_credit_low),
      typeof notify_invoices_by_email === 'undefined' ? null : coerceBool(notify_invoices_by_email),
      typeof support_access_allowed === 'undefined' ? null : coerceBool(support_access_allowed),
      language ?? null,
      req.userId
    );

    const row = db
      .prepare(
        `SELECT timezone, time_format, date_format,
                notifications_disabled, notify_sms_credit_low, notify_invoices_by_email, support_access_allowed,
                language
         FROM user_settings
         WHERE user_id = ?`
      )
      .get(req.userId) as any;

    res.json({
      settings: {
        timezone: row.timezone,
        time_format: row.time_format,
        date_format: row.date_format,
        notifications_disabled: !!row.notifications_disabled,
        notify_sms_credit_low: !!row.notify_sms_credit_low,
        notify_invoices_by_email: !!row.notify_invoices_by_email,
        support_access_allowed: !!row.support_access_allowed,
        language: row.language,
      },
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

