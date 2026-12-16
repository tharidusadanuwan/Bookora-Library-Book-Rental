import type { Request, Response } from "express";
import { sendResponse } from "../utils/ApiResponse.js";
import { env } from "../config/env.js";
import { getDatabaseStatus, pingDatabase } from "../config/database.js";

export class HealthController {
  public static check(_req: Request, res: Response): void {
    sendResponse({
      res,
      statusCode: 200,
      message: "API is healthy",
      data: {
        status: "ok",
        environment: env.NODE_ENV,
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        database: getDatabaseStatus(),
      },
    });
  }

  public static async ready(_req: Request, res: Response): Promise<void> {
    const status = getDatabaseStatus();
    const dbReady = status === "connected" && (await pingDatabase());

    if (!dbReady) {
      res.status(503).json({
        success: false,
        message: "Database is not ready",
        error: {
          code: "DATABASE_NOT_READY",
          details: { database: status },
        },
      });
      return;
    }

    sendResponse({
      res,
      statusCode: 200,
      message: "API is ready",
      data: {
        status: "ok",
        environment: env.NODE_ENV,
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        database: "connected",
      },
    });
  }
}
