import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

async function startServer(): Promise<void> {
  try {
    await connectDatabase();
  } catch {
    logger.error("Failed to connect to MongoDB. Server will not start.");
    process.exit(1);
  }

  const server = app.listen(env.PORT, env.HOST, () => {
    logger.info(
      `Server listening on http://${env.HOST}:${env.PORT} (${env.NODE_ENV})`,
    );
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      logger.error(`Port ${env.PORT} is already in use.`);
    } else {
      logger.error({ err }, "Server failed to start");
    }
    process.exit(1);
  });

  let shuttingDown = false;

  const gracefulShutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received, shutting down gracefully...`);

    const forceExit = setTimeout(() => {
      logger.error("Graceful shutdown timed out, forcing exit");
      process.exit(1);
    }, 10_000);
    forceExit.unref();

    server.close(async () => {
      await disconnectDatabase();
      logger.info("HTTP server closed");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
}

void startServer();
