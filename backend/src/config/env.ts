import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(8000),
  HOST: z.string().min(1).default("127.0.0.1"),
  API_PREFIX: z.string().startsWith("/").default("/api/v1"),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173,http://localhost:5174")
    .transform((value) =>
      value.split(",").map((v) => v.trim()).filter(Boolean),
    ),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required")
    .refine(
      (value) =>
        value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
      {
        message: "MONGODB_URI must start with mongodb:// or mongodb+srv://",
      },
    ),
  MONGODB_DB_NAME: z.string().min(1).default("bookora_db"),
  MONGODB_SERVER_SELECTION_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(10000),

  // Auth / security — defaults are dev-only; production must override.
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters")
    .default("dev-only-jwt-secret-change-in-production-32chars"),
  JWT_EXPIRES_IN: z.string().min(1).default("1h"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),

  // Email / SMTP configuration (Phase 21)
  EMAIL_ENABLED: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((val) => {
      if (typeof val === "boolean") return val;
      if (typeof val === "string") return val.trim().toLowerCase() === "true";
      return false;
    }),
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((val) => {
      if (typeof val === "boolean") return val;
      if (typeof val === "string") return val.trim().toLowerCase() === "true";
      return false;
    }),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  EMAIL_FROM_NAME: z.string().default("Bookora"),
  EMAIL_FROM_ADDRESS: z.string().default(""),
}).superRefine((data, ctx) => {
  if (data.EMAIL_ENABLED) {
    if (!data.SMTP_HOST) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "SMTP_HOST is required when EMAIL_ENABLED=true",
        path: ["SMTP_HOST"],
      });
    }
    if (!data.SMTP_USER) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "SMTP_USER is required when EMAIL_ENABLED=true",
        path: ["SMTP_USER"],
      });
    }
    if (!data.SMTP_PASS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "SMTP_PASS is required when EMAIL_ENABLED=true",
        path: ["SMTP_PASS"],
      });
    }
    if (!data.EMAIL_FROM_ADDRESS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "EMAIL_FROM_ADDRESS is required when EMAIL_ENABLED=true",
        path: ["EMAIL_FROM_ADDRESS"],
      });
    } else {
      const emailCheck = z.string().email().safeParse(data.EMAIL_FROM_ADDRESS);
      if (!emailCheck.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "EMAIL_FROM_ADDRESS must be a valid email address",
          path: ["EMAIL_FROM_ADDRESS"],
        });
      }
    }
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "❌ Invalid environment variables:",
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const env = parsed.data;
export type Env = z.infer<typeof envSchema>;
