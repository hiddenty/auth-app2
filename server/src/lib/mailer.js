import nodemailer from 'nodemailer';
import { config } from '../config.js';

// The app only needs "send a reset link". Tests pass a fake with the same shape.
export function createMailer() {
  const transport = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });

  return {
    async sendPasswordReset(to, link) {
      await transport.sendMail({
        from: config.smtp.from,
        to,
        subject: 'Reset your password',
        text: `Someone asked to reset the password for this account.\n\n` +
          `Open this link within ${config.resetTokenMinutes} minutes to choose a new one:\n${link}\n\n` +
          `If it wasn't you, ignore this email; your password stays the same.`,
        html: `<p>Someone asked to reset the password for this account.</p>` +
          `<p><a href="${link}">Choose a new password</a> (the link works for ${config.resetTokenMinutes} minutes).</p>` +
          `<p>If it wasn't you, ignore this email; your password stays the same.</p>`,
      });
    },
  };
}
