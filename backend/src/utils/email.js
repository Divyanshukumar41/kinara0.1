const nodemailer = require('nodemailer');

async function sendPasswordResetEmail(to, resetUrl) {
  const configured = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;
  if (!configured) {
    if (process.env.NODE_ENV === 'production') throw new Error('Password reset email is not configured.');
    return false;
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.MAIL_FROM || 'Kinara <no-reply@example.com>',
    to,
    subject: 'Reset your Kinara password',
    text: `Use this secure link to reset your password. It expires in 15 minutes: ${resetUrl}`,
    html: `<p>We received a request to reset your Kinara password.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 15 minutes. If you did not request this, you can ignore this email.</p>`,
  });
  return true;
}
module.exports = { sendPasswordResetEmail };
