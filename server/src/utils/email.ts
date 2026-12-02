import nodemailer from 'nodemailer';
import { env } from '../config/env';

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    console.log(`[Email Dev Fallback] To: ${to} | Subject: ${subject}\n${html.replace(/<[^>]+>/g, ' ')}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  await transporter.sendMail({
    from: env.smtpFrom,
    to,
    subject,
    html,
  });
}
