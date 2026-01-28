import nodemailer from 'nodemailer';
import { db } from '../database/index.js';
import { decrypt } from '../utils/encryption.js';

interface EmailAccount {
  id: string;
  email: string;
  smtp_host: string;
  smtp_port: number;
  smtp_user: string;
  smtp_password_encrypted: string;
  smtp_secure: boolean;
}

interface Recipient {
  email: string;
  name?: string;
}

interface SendBulkEmailParams {
  userId: string;
  emailAccountId: string;
  recipients: Recipient[];
  subject: string;
  htmlContent: string;
  textContent?: string;
}

export async function sendBulkEmail(params: SendBulkEmailParams) {
  try {
    // Get email account
    const account = db.prepare(
      'SELECT * FROM email_accounts WHERE id = ? AND user_id = ?'
    ).get(params.emailAccountId, params.userId) as EmailAccount | undefined;

    if (!account) {
      return { success: false, error: 'Email account not found' };
    }

    // Decrypt password
    const smtpPassword = decrypt(account.smtp_password_encrypted);

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: account.smtp_host,
      port: account.smtp_port,
      secure: account.smtp_secure,
      auth: {
        user: account.smtp_user,
        pass: smtpPassword,
      },
    });

    // Verify connection
    await transporter.verify();

    // Send emails
    const results = [];
    for (const recipient of params.recipients) {
      try {
        const info = await transporter.sendMail({
          from: `"${account.email}" <${account.email}>`,
          to: recipient.email,
          subject: params.subject,
          html: params.htmlContent,
          text: params.textContent || undefined,
        });

        results.push({
          email: recipient.email,
          success: true,
          messageId: info.messageId,
        });
      } catch (error: any) {
        results.push({
          email: recipient.email,
          success: false,
          error: error.message,
        });
      }
    }

    return {
      success: true,
      results,
      sent: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
    };
  } catch (error: any) {
    console.error('Send bulk email error:', error);
    return {
      success: false,
      error: error.message || 'Failed to send emails',
    };
  }
}




