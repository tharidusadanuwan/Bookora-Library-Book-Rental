import mongoose from "mongoose";

import { env } from "./env.js";
import { logger } from "./logger.js";

export type DatabaseStatus =
  "connected" | "disconnected" | "connecting" | "disconnecting";

const STATUS_MAP: Record<number, DatabaseStatus> = {
  [mongoose.ConnectionStates.disconnected]: "disconnected",
  [mongoose.ConnectionStates.connected]: "connected",
  [mongoose.ConnectionStates.connecting]: "connecting",
  [mongoose.ConnectionStates.disconnecting]: "disconnecting",
  [mongoose.ConnectionStates.uninitialized]: "disconnected",
};

export function getDatabaseStatus(): DatabaseStatus {
  return STATUS_MAP[mongoose.connection.readyState] ?? "disconnected";
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}

// Never log the URI itself (it contains credentials).
function safeConnectionErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message
      .replace(/mongodb(?:\+srv)?:\/\/[^\s'"]+/g, "mongodb://<redacted>")
      .slice(0, 500);
  }
  return String(err);
}

export async function connectDatabase(): Promise<void> {
  if (
    mongoose.connection.readyState === 1 ||
    mongoose.connection.readyState === 2
  ) {
    return;
  }

  mongoose.set("strictQuery", true);

  mongoose.connection.on("connected", () => {
    logger.info("MongoDB connection established");
  });
  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB connection disconnected");
  });
  mongoose.connection.on("error", (err) => {
    logger.error(
      { err: safeConnectionErrorMessage(err) },
      "MongoDB connection error",
    );
  });

  try {
    await mongoose.connect(env.MONGODB_URI, {
      dbName: env.MONGODB_DB_NAME,
      serverSelectionTimeoutMS: env.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
    });
    logger.info({ dbName: env.MONGODB_DB_NAME }, "Connected to MongoDB");
  } catch (err) {
    logger.error(
      { err: safeConnectionErrorMessage(err) },
      "Failed to connect to MongoDB",
    );
    throw err;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 0) {
    return;
  }
  try {
    await mongoose.disconnect();
    logger.info("MongoDB connection closed");
  } catch (err) {
    logger.error(
      { err: safeConnectionErrorMessage(err) },
      "Failed to close MongoDB connection",
    );
  }
}

export async function pingDatabase(): Promise<boolean> {
  if (!isDatabaseConnected() || !mongoose.connection.db) {
    return false;
  }
  try {
    await mongoose.connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
}
