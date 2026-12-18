import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { env } from "./env.js";
import { logger } from "./logger.js";

let cachedTransporter: Transporter | null = null;

export function getEmailTransporter(): Transporter | null {
  if (!env.EMAIL_ENABLED) {
    return null;
  }

  if (cachedTransporter) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE, // true for 465, false for other ports like 587
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  return cachedTransporter;
}

export async function verifyEmailTransporter(): Promise<{
  enabled: boolean;
  verified: boolean;
  message: string;
}> {
  if (!env.EMAIL_ENABLED) {
    return {
      enabled: false,
      verified: false,
      message: "Email notifications are disabled (EMAIL_ENABLED=false)",
    };
  }

  const transporter = getEmailTransporter();
  if (!transporter) {
    return {
      enabled: true,
      verified: false,
      message: "Email transporter could not be initialized",
    };
  }

  try {
    await transporter.verify();
    logger.info("SMTP transporter verification succeeded");
    return {
      enabled: true,
      verified: true,
      message: "SMTP connection and authentication verified successfully",
    };
  } catch (err) {
    logger.error(
      { err: err instanceof Error ? err.message : String(err) },
      "SMTP transporter verification failed",
    );
    return {
      enabled: true,
      verified: false,
      message: `SMTP verification failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
