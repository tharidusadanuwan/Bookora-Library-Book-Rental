import pino from "pino";
import { env } from "./env.js";

// shortcut: structured JSON logs in every environment (no pino-pretty dependency).
// Upgrade: add pino-pretty as a devDependency if readable dev logs are wanted.
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "headers.authorization",
      "headers.cookie",
      "password",
      "token",
      "refreshToken",
      "MONGODB_URI",
      "mongodbUri",
      "mongoUri",
      "SMTP_PASS",
      "smtpPass",
      "SMTP_USER",
      "smtpUser",
      "SMTP_HOST",
    ],
    remove: true,
  },
  serializers: {
    err: (err) => ({
      type: err.type,
      message:
        err.message?.replace(
          /mongodb(?:\+srv)?:\/\/[^\s'"]+/g,
          "mongodb://<redacted>",
        ) ?? err.message,
      stack: err.stack,
    }),
  },
});
