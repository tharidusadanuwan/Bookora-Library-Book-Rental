import { env } from "./env.js";

export const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "Library & Book Rental API",
    version: "1.0.0",
    description: "REST API for the Library & Book Rental Management System.",
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}${env.API_PREFIX}`,
      description: "Development server",
    },
  ],
  paths: {
    "/health": {
      get: {
        summary: "Health check (liveness)",
        tags: ["Health"],
        responses: {
          "200": {
            description: "API is healthy",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
          "500": {
            description: "Internal server error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/health/ready": {
      get: {
        summary: "Readiness check (database)",
        tags: ["Health"],
        responses: {
          "200": {
            description: "API and database are ready",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
          "503": {
            description: "Database is not ready",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ReadinessErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/auth/register": {
      post: {
        summary: "Register a new customer",
        tags: ["Authentication"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RegisterRequest" },
            },
          },
        },
        responses: {
          "201": {
            description: "Customer registered successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RegisterResponse" },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ValidationErrorResponse",
                },
              },
            },
          },
          "409": {
            description: "Email already registered",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ConflictErrorResponse" },
              },
            },
          },
          "429": {
            description: "Too many authentication attempts",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RateLimitErrorResponse" },
              },
            },
          },
          "500": {
            description: "Internal server error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      HealthResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "API is healthy" },
          data: {
            type: "object",
            properties: {
              status: { type: "string", example: "ok" },
              environment: { type: "string", example: "development" },
              timestamp: { type: "string", format: "date-time" },
              uptime: {
                type: "integer",
                description: "Process uptime in seconds",
              },
              database: {
                type: "string",
                enum: [
                  "connected",
                  "disconnected",
                  "connecting",
                  "disconnecting",
                ],
                example: "connected",
              },
            },
          },
        },
      },
      ReadinessErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Database is not ready" },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "DATABASE_NOT_READY" },
              details: {
                type: "object",
                properties: {
                  database: { type: "string", example: "disconnected" },
                },
              },
            },
          },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "An error occurred" },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "INTERNAL_ERROR" },
            },
          },
        },
      },
      RegisterRequest: {
        type: "object",
        required: ["name", "email", "password"],
        properties: {
          name: {
            type: "string",
            minLength: 1,
            maxLength: 100,
            example: "Jane Doe",
          },
          email: {
            type: "string",
            format: "email",
            maxLength: 254,
            example: "jane@example.com",
          },
          password: {
            type: "string",
            minLength: 8,
            maxLength: 200,
            example: "securePassword123",
          },
        },
        additionalProperties: false,
      },
      RegisterResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: {
            type: "string",
            example: "Customer registered successfully",
          },
          data: {
            type: "object",
            properties: {
              user: {
                type: "object",
                properties: {
                  _id: { type: "string", example: "507f1f77bcf86cd799439011" },
                  name: { type: "string", example: "Jane Doe" },
                  email: { type: "string", example: "jane@example.com" },
                  createdAt: { type: "string", format: "date-time" },
                  updatedAt: { type: "string", format: "date-time" },
                },
              },
            },
          },
        },
      },
      ValidationErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Validation failed" },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "VALIDATION_ERROR" },
              details: {
                type: "object",
                properties: {
                  issues: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        path: { type: "string", example: "email" },
                        message: {
                          type: "string",
                          example: "Invalid email format",
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      ConflictErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: {
            type: "string",
            example: "A customer with this email already exists",
          },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "EMAIL_ALREADY_EXISTS" },
            },
          },
        },
      },
      RateLimitErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: {
            type: "string",
            example: "Too many authentication attempts",
          },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "TOO_MANY_ATTEMPTS" },
            },
          },
        },
      },
    },
  },
};
