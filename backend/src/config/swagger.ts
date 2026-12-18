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
    "/books": {
      get: {
        summary: "List books with search, filtering and pagination",
        tags: ["Books"],
        parameters: [
          {
            name: "search",
            in: "query",
            description: "Search by title, author or description (case-insensitive)",
            schema: { type: "string", maxLength: 200 },
          },
          {
            name: "category",
            in: "query",
            description: "Filter by category",
            schema: { type: "string", enum: ["Fiction", "Non-Fiction", "Academic", "Comics"] },
          },
          {
            name: "format",
            in: "query",
            description: "Filter by format",
            schema: { type: "string", enum: ["Hardcover", "Paperback", "E-Book"] },
          },
          {
            name: "availability",
            in: "query",
            description: "Filter by availability",
            schema: { type: "string", enum: ["all", "available"], default: "all" },
          },
          {
            name: "page",
            in: "query",
            description: "Page number (1-indexed)",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            description: "Items per page",
            schema: { type: "integer", minimum: 1, maximum: 100, default: 10 },
          },
        ],
        responses: {
          "200": {
            description: "Books retrieved successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/BookListResponse" },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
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
    "/books/{id}": {
      get: {
        summary: "Get book by ID",
        tags: ["Books"],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Book ID (MongoDB ObjectId)",
            schema: { type: "string", pattern: "^[0-9a-f]{24}$" },
          },
        ],
        responses: {
          "200": {
            description: "Book retrieved successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/BookDetailResponse" },
              },
            },
          },
          "400": {
            description: "Invalid book ID",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
          "404": {
            description: "Book not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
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
    "/books/{id}/cover": {
      get: {
        summary: "Get book cover by ID from GridFS",
        tags: ["Books"],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Book ID (MongoDB ObjectId)",
            schema: { type: "string", pattern: "^[0-9a-f]{24}$" },
          },
        ],
        responses: {
          "200": {
            description: "Cover image streamed successfully",
            content: {
              "image/*": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    message: { type: "string", example: "Cover retrieved successfully" },
                  },
                },
              },
            },
          },
          "400": {
            description: "Invalid book ID",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
          "404": {
            description: "Book or cover not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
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
    "/categories": {
      get: {
        summary: "List categories (public, active only)",
        tags: ["Categories"],
        parameters: [
          {
            name: "active",
            in: "query",
            description: "Filter by active status",
            schema: { type: "boolean", default: true },
          },
        ],
        responses: {
          "200": {
            description: "Categories retrieved successfully",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/CategoryListResponse",
                },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/categories/{id}": {
      get: {
        summary: "Get category by ID",
        tags: ["Categories"],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Category ID (MongoDB ObjectId)",
            schema: { type: "string", pattern: "^[0-9a-f]{24}$" },
          },
        ],
        responses: {
          "200": {
            description: "Category retrieved successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CategoryDetailResponse" },
              },
            },
          },
          "400": {
            description: "Invalid category ID",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
          "404": {
            description: "Category not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/admin/categories": {
      get: {
        summary: "List all categories (admin only)",
        tags: ["Admin"],
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Categories retrieved successfully",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/CategoryListResponse",
                },
              },
            },
          },
          "401": {
            description: "Unauthorized - admin authentication required",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      post: {
        summary: "Create category (admin only)",
        tags: ["Admin"],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateCategoryRequest" },
            },
          },
        },
        responses: {
          "201": {
            description: "Category created successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateCategoryResponse" },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
          "409": {
            description: "Duplicate category name or slug",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ConflictErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/admin/categories/{id}": {
      get: {
        summary: "Get category by ID (admin only)",
        tags: ["Admin"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Category ID (MongoDB ObjectId)",
            schema: { type: "string", pattern: "^[0-9a-f]{24}$" },
          },
        ],
        responses: {
          "200": {
            description: "Category retrieved successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CategoryDetailResponse" },
              },
            },
          },
          "400": {
            description: "Invalid category ID",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
          "401": {
            description: "Unauthorized - admin authentication required",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Category not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      put: {
        summary: "Update category (admin only)",
        tags: ["Admin"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Category ID (MongoDB ObjectId)",
            schema: { type: "string", pattern: "^[0-9a-f]{24}$" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdateCategoryRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Category updated successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UpdateCategoryResponse" },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
          "401": {
            description: "Unauthorized - admin authentication required",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "409": {
            description: "Duplicate category name or slug",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ConflictErrorResponse" },
              },
            },
          },
        },
      },
      delete: {
        summary: "Delete category (admin only)",
        tags: ["Admin"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Category ID (MongoDB ObjectId)",
            schema: { type: "string", pattern: "^[0-9a-f]{24}$" },
          },
        ],
        responses: {
          "200": {
            description: "Category deleted successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/DeleteCategoryResponse" },
              },
            },
          },
          "400": {
            description: "Cannot delete category referenced by books",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationErrorResponse" },
              },
            },
          },
          "401": {
            description: "Unauthorized - admin authentication required",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Category not found",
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
      BookFormat: {
        type: "object",
        properties: {
          totalCopies: { type: "integer", minimum: 0, example: 5 },
          availableCopies: { type: "integer", minimum: 0, example: 3 },
        },
      },
      BookListItem: {
        type: "object",
        properties: {
          _id: { type: "string", example: "507f1f77bcf86cd799439011" },
          title: { type: "string", example: "The Great Gatsby" },
          author: { type: "string", example: "F. Scott Fitzgerald" },
          category: { type: "string", example: "Fiction" },
          categoryId: { type: "string", format: "objectid", nullable: true, example: "507f1f77bcf86cd799439012" },
          coverImageId: { type: "string", nullable: true, example: "507f1f77bcf86cd799439012" },
  coverUrl: { type: "string", format: "uri", nullable: true, example: "/api/v1/books/507f1f77bcf86cd799439011/cover", description: "URL to retrieve book cover from GridFS" },
          formats: {
            type: "object",
            additionalProperties: { $ref: "#/components/schemas/BookFormat" },
            example: {
              "Hardcover": { totalCopies: 5, availableCopies: 3 },
              "Paperback": { totalCopies: 10, availableCopies: 7 },
            },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
        additionalProperties: false,
      },
      BookDetail: {
        allOf: [
          { $ref: "#/components/schemas/BookListItem" },
          {
            type: "object",
            properties: {
              description: { type: "string", example: "A classic American novel..." },
            },
          },
        ],
      },
      Pagination: {
        type: "object",
        properties: {
          totalItems: { type: "integer", example: 100 },
          totalPages: { type: "integer", example: 10 },
          currentPage: { type: "integer", example: 1 },
          limit: { type: "integer", example: 10 },
        },
      },
      BookListResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Books retrieved successfully" },
          data: {
            type: "object",
            properties: {
              books: {
                type: "array",
                items: { $ref: "#/components/schemas/BookListItem" },
              },
              pagination: { $ref: "#/components/schemas/Pagination" },
            },
          },
        },
      },
      BookDetailResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Book retrieved successfully" },
          data: { $ref: "#/components/schemas/BookDetail" },
        },
      },
      Category: {
        type: "object",
        properties: {
          _id: { type: "string", example: "507f1f77bcf86cd799439011" },
          name: { type: "string", example: "Fiction" },
          slug: { type: "string", example: "fiction" },
          description: { type: "string", example: "Fiction books" },
          isActive: { type: "boolean", example: true },
          sortOrder: { type: "integer", example: 1 },
          createdBy: { type: "string", example: "507f1f77bcf86cd799439011" },
          updatedBy: { type: "string", example: "507f1f77bcf86cd799439011" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
        additionalProperties: false,
      },
      CategoryListItem: {
        type: "object",
        properties: {
          _id: { type: "string", example: "507f1f77bcf86cd799439011" },
          name: { type: "string", example: "Fiction" },
          slug: { type: "string", example: "fiction" },
          isActive: { type: "boolean", example: true },
        },
        additionalProperties: false,
      },
      CreateCategoryRequest: {
        type: "object",
        required: ["name"],
        properties: {
          name: {
            type: "string",
            minLength: 1,
            maxLength: 100,
            example: "Fiction",
          },
          description: {
            type: "string",
            maxLength: 500,
            example: "Fiction books",
          },
          sortOrder: {
            type: "integer",
            minimum: 0,
            default: 0,
            example: 1,
          },
        },
        additionalProperties: false,
      },
      CreateCategoryResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Category created successfully" },
          data: {
            type: "object",
            properties: {
              category: {
                $ref: "#/components/schemas/Category",
              },
            },
          },
        },
      },
      UpdateCategoryRequest: {
        type: "object",
        properties: {
          name: {
            type: "string",
            minLength: 1,
            maxLength: 100,
            example: "Non-Fiction",
          },
          description: {
            type: "string",
            maxLength: 500,
            example: "Non-Fiction books",
          },
          sortOrder: {
            type: "integer",
            minimum: 0,
            example: 2,
          },
          isActive: {
            type: "boolean",
            example: true,
          },
        },
        additionalProperties: false,
      },
      UpdateCategoryResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Category updated successfully" },
          data: {
            type: "object",
            properties: {
              category: {
                $ref: "#/components/schemas/Category",
              },
            },
          },
        },
      },
      UpdateCategoryStatusRequest: {
        type: "object",
        required: ["isActive"],
        properties: {
          isActive: {
            type: "boolean",
            example: false,
          },
        },
        additionalProperties: false,
      },
      UpdateCategoryStatusResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Category deactivated successfully" },
          data: {
            type: "object",
            properties: {
              category: {
                type: "object",
                properties: {
                  _id: { type: "string", example: "507f1f77bcf86cd799439011" },
                  name: { type: "string", example: "Fiction" },
                  slug: { type: "string", example: "fiction" },
                  isActive: { type: "boolean", example: false },
                  updatedAt: { type: "string", format: "date-time" },
                },
                additionalProperties: false,
              },
            },
          },
        },
      },
      DeleteCategoryResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Category deleted successfully" },
          data: {
            type: "object",
            properties: {
              deleted: {
                type: "boolean",
                example: true,
              },
            },
          },
        },
      },
    },
  },
};
