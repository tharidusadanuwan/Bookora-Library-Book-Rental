/**
 * Integration test database guard.
 *
 * Refuses to run unless a SEPARATE test database is explicitly configured.
 * Never falls back to the application database (bookora_db).
 */
import { env } from "../../src/config/env.js";

const APP_DB = "bookora_db";

if (env.MONGODB_DB_NAME === APP_DB) {
  throw new Error(
    `Refusing to run integration tests against the application database "${APP_DB}". ` +
      "Set MONGODB_DB_NAME to a separate test database in your test environment.",
  );
}

// Require an explicitly-set test database (no default fallback).
if (!process.env.MONGODB_DB_NAME) {
  throw new Error(
    "MONGODB_DB_NAME must be explicitly set for integration tests.",
  );
}

console.log(
  `⚠️  Integration tests targeting separate database: ${env.MONGODB_DB_NAME}`,
);
