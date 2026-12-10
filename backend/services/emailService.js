const nodemailer = require("nodemailer");
const logger = require("../utils/logger");

// real SMTP if EMAIL_HOST is set, otherwise a safe "fake" sender
const transporter = process.env.EMAIL_HOST
  ? nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT) || 587,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    })
  : nodemailer.createTransport({ jsonTransport: true });

async function sendMail({ to, subject, text }) {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || "no-reply@isoftzone.com",
      to,
      subject,
      text,
    });
    logger.info(
      `EMAIL ${process.env.EMAIL_HOST ? "sent" : "(simulated)"} -> ${to} | ${subject}`
    );
  } catch (err) {
    // an email problem must never break the app
    logger.error(`EMAIL failed -> ${to} | ${err.message}`);
  }
}

const sendWelcomeEmail = (user) =>
  sendMail({
    to: user.email,
    subject: "Welcome to i-SOFTZONE",
    text: `Hello ${user.name}, your account has been created.`,
  });

const sendLeaveStatusEmail = (user, status) =>
  sendMail({
    to: user.email,
    subject: `Leave ${status}`,
    text: `Hello ${user.name}, your leave has been ${status.toLowerCase()}.`,
  });

const sendAssetAssignedEmail = (user, asset) =>
  sendMail({
    to: user.email,
    subject: "Asset Assigned",
    text: `Hello ${user.name}, ${asset.asset_name} has been assigned to you.`,
  });

module.exports = { sendWelcomeEmail, sendLeaveStatusEmail, sendAssetAssignedEmail };