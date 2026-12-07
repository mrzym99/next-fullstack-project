// src/server/mail.ts
import nodemailer from "nodemailer";

const host = process.env.SMTP_HOST;
const port = Number(process.env.SMTP_PORT || 465);
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;

export const isMailConfigured = Boolean(host && user && pass);

const transporter = host
  ? nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user && pass ? { user, pass } : undefined,
    })
  : null;

type MailInput = { to: string; subject: string; text: string };

export async function sendMail({ to, subject, text }: MailInput) {
  if (!transporter) {
    console.warn(`[mail] SMTP 未配置，跳过：${subject}`);
    return false;
  }
  await transporter.sendMail({
    from: process.env.SMTP_FROM || user || "noreply@localhost",
    to,
    subject,
    text,
  });
  return true;
}
