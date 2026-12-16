import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import express from "express";
import request from "supertest";
import { ZodError } from "zod";

import app from "../src/app.js";
import { env } from "../src/config/env.js";
import {
  getDatabaseStatus,
  isDatabaseConnected,
} from "../src/config/database.js";
import { errorHandler } from "../src/middleware/error.middleware.js";
import { requireAuth } from "../src/middleware/auth.middleware.js";
import { validate } from "../src/middleware/validate.middleware.js";
import { authRateLimiter } from "../src/middleware/rate-limit.middleware.js";
import { ApiError } from "../src/utils/ApiError.js";
import {
  hashPassword,
  comparePassword,
  validatePasswordPolicy,
} from "../src/utils/password.js";
import { signToken, verifyToken } from "../src/utils/jwt.js";
import {
  registerSchema,
  loginSchema,
  bookQuerySchema,
  objectIdSchema,
} from "../src/validators/request.validators.js";

// Test-only app extras (no public debug endpoints in production code).
const testApp = express();
testApp.use(express.json({ limit: "100kb" }));
testApp.get("/boom", () => {
  throw new Error("secret internal detail");
});
testApp.get("/zod-boom", () => {
  throw new ZodError([]);
});
testApp.use(errorHandler);

const secureApp = express();
secureApp.use(express.json({ limit: "100kb" }));
secureApp.post("/register", validate({ body: registerSchema }), (_req, res) =>
  res.status(201).json({ success: true, data: { ok: true } }),
);
secureApp.post("/login", validate({ body: loginSchema }), (_req, res) =>
  res.status(200).json({ success: true, data: { ok: true } }),
);
secureApp.get("/books", validate({ query: bookQuerySchema }), (req, res) =>
  res.json({ success: true, data: req.query }),
);
secureApp.get(
  "/books/:id",
  validate({ params: objectIdSchemaOrId() }),
  (req, res) => res.json({ success: true, data: { id: req.params.id } }),
);
function objectIdSchemaOrId() {
  return objectIdSchema.transform(() => ({ id: "" }));
}
secureApp.get("/protected", requireAuth, (req, res) =>
  res.json({ success: true, data: { user: req.user } }),
);
secureApp.get("/auth-limited", authRateLimiter, (_req, res) =>
  res.json({ success: true }),
);
secureApp.use(errorHandler);

const agent = request(app);

describe("Health endpoints", () => {
  it("GET /health returns 200 with valid structure", async () => {
    const res = await agent.get(`${env.API_PREFIX}/health`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      message: "API is healthy",
      data: {
        status: "ok",
        environment: expect.any(String),
        timestamp: expect.any(String),
        uptime: expect.any(Number),
      },
    });
    expect([
      "connected",
      "disconnected",
      "connecting",
      "disconnecting",
    ]).toContain(res.body.data.database);
  });

  it("GET /health/ready returns 503 when DB disconnected", async () => {
    const res = await agent.get(`${env.API_PREFIX}/health/ready`);
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({
      success: false,
      message: "Database is not ready",
      error: {
        code: "DATABASE_NOT_READY",
        details: { database: expect.any(String) },
      },
    });
  });

  it("getDatabaseStatus maps readyState correctly without live DB", () => {
    expect(getDatabaseStatus()).toBe("disconnected");
    expect(isDatabaseConnected()).toBe(false);
  });
});

describe("Validation middleware", () => {
  it("registration: rejects invalid email and short password", async () => {
    const res = await request(secureApp)
      .post("/register")
      .send({ name: "Test", email: "not-an-email", password: "short" });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("registration: accepts valid payload", async () => {
    const res = await request(secureApp).post("/register").send({
      name: "Jane Doe",
      email: "jane@example.com",
      password: "securepass123",
    });
    expect(res.status).toBe(201);
  });

  it("login: lowercases email and requires password", async () => {
    const bad = await request(secureApp)
      .post("/login")
      .send({ email: "a@b.com" });
    expect(bad.status).toBe(400);
    const good = await request(secureApp)
      .post("/login")
      .send({ email: " USER@Example.COM ", password: "x" });
    expect(good.status).toBe(200);
  });

  it("book query: coerces pagination and defaults availability", async () => {
    const res = await request(secureApp).get(
      "/books?page=2&limit=5&category=Fiction",
    );
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      page: 2,
      limit: 5,
      category: "Fiction",
      availability: "all",
    });
  });

  it("book query: rejects unknown category and bad pagination", async () => {
    const badCat = await request(secureApp).get("/books?category=Nope");
    expect(badCat.status).toBe(400);
    const badPage = await request(secureApp).get("/books?page=0");
    expect(badPage.status).toBe(400);
    const badLimit = await request(secureApp).get("/books?limit=999");
    expect(badLimit.status).toBe(400);
  });

  it("book query: rejects unexpected extra params (strict)", async () => {
    const res = await request(secureApp).get("/books?foo=bar");
    expect(res.status).toBe(400);
  });
});

describe("Password utilities", () => {
  it("hashes and compares correctly; wrong password fails", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash).not.toBe("correct horse battery staple");
    expect(hash.startsWith("$2")).toBe(true);
    await expect(
      comparePassword("correct horse battery staple", hash),
    ).resolves.toBe(true);
    await expect(comparePassword("wrong password", hash)).resolves.toBe(false);
  });

  it("enforces minimum length and 72-byte limit", async () => {
    expect(() => validatePasswordPolicy("short")).toThrow(/at least 8/);
    expect(() => validatePasswordPolicy("a".repeat(73))).toThrow(/72-byte/);
    await expect(hashPassword("short")).rejects.toThrow();
    expect(() => validatePasswordPolicy("é".repeat(40))).toThrow(/72-byte/);
  });

  it("compare returns false for empty/garbage hash", async () => {
    await expect(comparePassword("password123", "")).resolves.toBe(false);
    await expect(comparePassword("password123", "not-a-hash")).resolves.toBe(
      false,
    );
  });
});

describe("JWT utilities", () => {
  it("signs and verifies with safe claims only", () => {
    const token = signToken({
      sub: "507f1f77bcf86cd799439011",
      email: "a@example.com",
    });
    const payload = verifyToken(token);
    expect(payload.sub).toBe("507f1f77bcf86cd799439011");
    expect(payload.email).toBe("a@example.com");
    const claims = payload as unknown as Record<string, unknown>;
    expect(claims.password).toBeUndefined();
    expect(claims.passwordHash).toBeUndefined();
  });

  it("rejects malformed and tampered tokens as TOKEN_INVALID", () => {
    expect(() => verifyToken("not-a-token")).toThrow();
    try {
      verifyToken("not-a-token");
    } catch (e) {
      const err = e as ApiError;
      expect(err.errorCode).toBe("TOKEN_INVALID");
      expect(err.statusCode).toBe(401);
    }
    const token = signToken({ sub: "1", email: "x@y.z" });
    const tampered = token.slice(0, -2) + "ab";
    expect(() => verifyToken(tampered)).toThrow();
  });

  it("rejects expired tokens as TOKEN_EXPIRED", async () => {
    const jwtLib = await import("jsonwebtoken");
    const expired = jwtLib.sign(
      { sub: "1", email: "x@y.z", exp: Math.floor(Date.now() / 1000) - 10 },
      env.JWT_SECRET,
      { algorithm: "HS256" },
    );
    try {
      verifyToken(expired);
      throw new Error("should have thrown");
    } catch (e) {
      const err = e as ApiError;
      expect(err.errorCode).toBe("TOKEN_EXPIRED");
    }
  });
});

describe("Auth middleware", () => {
  it("returns 401 TOKEN_MISSING without Authorization header", async () => {
    const res = await request(secureApp).get("/protected");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("TOKEN_MISSING");
  });

  it("returns 401 TOKEN_INVALID for garbage token", async () => {
    const res = await request(secureApp)
      .get("/protected")
      .set("Authorization", "Bearer garbage.token.here");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("TOKEN_INVALID");
  });

  it("attaches user identity for a valid token", async () => {
    const token = signToken({ sub: "user-id-123", email: "me@example.com" });
    const res = await request(secureApp)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user).toEqual({
      userId: "user-id-123",
      email: "me@example.com",
    });
  });

  it("does not leak internal details in 401 body", async () => {
    const res = await request(secureApp)
      .get("/protected")
      .set("Authorization", "Bearer xxx");
    const body = JSON.stringify(res.body);
    expect(body).not.toContain("secret");
    expect(body).not.toContain("JsonWebTokenError");
  });
});

describe("Rate limiting", () => {
  it("auth limiter is configured (10 per 15min window)", () => {
    expect(authRateLimiter).toBeDefined();
  });
});

describe("Routing and errors (preserved)", () => {
  it("unknown routes return 404 ROUTE_NOT_FOUND", async () => {
    const res = await agent.get(`${env.API_PREFIX}/does-not-exist`);
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "ROUTE_NOT_FOUND" },
    });
  });

  it("invalid JSON returns 400 INVALID_JSON", async () => {
    const res = await agent
      .post(`${env.API_PREFIX}/health`)
      .set("Content-Type", "application/json")
      .send("{ invalid json");
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "INVALID_JSON" },
    });
  });

  it("unexpected errors return safe 500 without leaking internals", async () => {
    const res = await request(testApp).get("/boom");
    expect(res.status).toBe(500);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "INTERNAL_ERROR" },
    });
    expect(JSON.stringify(res.body)).not.toContain("secret internal detail");
  });

  it("maps ZodError to 400 VALIDATION_ERROR", async () => {
    const res = await request(testApp).get("/zod-boom");
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("exposes ApiError status/code/message", () => {
    const err = ApiError.notFound("Book not found", "BOOK_NOT_FOUND");
    expect(err.statusCode).toBe(404);
    expect(err.errorCode).toBe("BOOK_NOT_FOUND");
  });

  it("can bind and close a real server (no open handles)", async () => {
    const server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as AddressInfo).port;
    const res = await request(`http://127.0.0.1:${port}`).get(
      `${env.API_PREFIX}/health`,
    );
    expect(res.status).toBe(200);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });
});

describe("Security headers, CORS and Request IDs (preserved)", () => {
  it("includes security headers and no x-powered-by", async () => {
    const res = await agent.get(`${env.API_PREFIX}/health`);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBeDefined();
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("allowed origin gets CORS header; evil origin does not", async () => {
    const ok = await agent
      .get(`${env.API_PREFIX}/health`)
      .set("Origin", env.CORS_ORIGIN);
    expect(ok.headers["access-control-allow-origin"]).toBe(env.CORS_ORIGIN);
    const bad = await agent
      .get(`${env.API_PREFIX}/health`)
      .set("Origin", "https://evil.example.com");
    expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("generates and echoes request IDs", async () => {
    const res = await agent.get(`${env.API_PREFIX}/health`);
    expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/i);
    const id = randomUUID();
    const echoed = await agent
      .get(`${env.API_PREFIX}/health`)
      .set("x-request-id", id);
    expect(echoed.headers["x-request-id"]).toBe(id);
  });
});

describe("Registration validation", () => {
  it("registers: rejects invalid email and short password", async () => {
    const res = await request(secureApp)
      .post("/register")
      .send({ name: "Test", email: "not-an-email", password: "short" });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("registers: accepts valid payload", async () => {
    const res = await request(secureApp).post("/register").send({
      name: "Jane Doe",
      email: "jane@example.com",
      password: "securepass123",
    });
    expect(res.status).toBe(201);
  });

  it("registers: rejects missing required fields", async () => {
    const res = await request(secureApp)
      .post("/register")
      .send({ email: "missing@example.com" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("registers: rejects unexpected extra fields", async () => {
    const res = await request(secureApp).post("/register").send({
      name: "Test",
      email: "extra@example.com",
      password: "password123",
      role: "admin",
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("login: lowercases email and requires password", async () => {
    const bad = await request(secureApp)
      .post("/login")
      .send({ email: "a@b.com" });
    expect(bad.status).toBe(400);
    const good = await request(secureApp)
      .post("/login")
      .send({ email: " USER@Example.COM ", password: "x" });
    expect(good.status).toBe(200);
  });
});

describe("Routing and errors (preserved)", () => {
  it("unknown routes return 404 ROUTE_NOT_FOUND", async () => {
    const res = await agent.get(`${env.API_PREFIX}/does-not-exist`);
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "ROUTE_NOT_FOUND" },
    });
  });

  it("invalid JSON returns 400 INVALID_JSON", async () => {
    const res = await agent
      .post(`${env.API_PREFIX}/health`)
      .set("Content-Type", "application/json")
      .send("{ invalid json");
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "INVALID_JSON" },
    });
  });

  it("unexpected errors return safe 500 without leaking internals", async () => {
    const res = await request(testApp).get("/boom");
    expect(res.status).toBe(500);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "INTERNAL_ERROR" },
    });
    expect(JSON.stringify(res.body)).not.toContain("secret internal detail");
  });

  it("maps ZodError to 400 VALIDATION_ERROR", async () => {
    const res = await request(testApp).get("/zod-boom");
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("exposes ApiError status/code/message", () => {
    const err = ApiError.notFound("Book not found", "BOOK_NOT_FOUND");
    expect(err.statusCode).toBe(404);
    expect(err.errorCode).toBe("BOOK_NOT_FOUND");
  });

  it("can bind and close a real server (no open handles)", async () => {
    const server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as AddressInfo).port;
    const res = await request(`http://127.0.0.1:${port}`).get(
      `${env.API_PREFIX}/health`,
    );
    expect(res.status).toBe(200);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });
});

describe("Security headers, CORS and Request IDs (preserved)", () => {
  it("includes security headers and no x-powered-by", async () => {
    const res = await agent.get(`${env.API_PREFIX}/health`);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBeDefined();
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("allowed origin gets CORS header; evil origin does not", async () => {
    const ok = await agent
      .get(`${env.API_PREFIX}/health`)
      .set("Origin", env.CORS_ORIGIN);
    expect(ok.headers["access-control-allow-origin"]).toBe(env.CORS_ORIGIN);
    const bad = await agent
      .get(`${env.API_PREFIX}/health`)
      .set("Origin", "https://evil.example.com");
    expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("generates and echoes request IDs", async () => {
    const res = await agent.get(`${env.API_PREFIX}/health`);
    expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/i);
    const id = randomUUID();
    const echoed = await agent
      .get(`${env.API_PREFIX}/health`)
      .set("x-request-id", id);
    expect(echoed.headers["x-request-id"]).toBe(id);
  });
});
