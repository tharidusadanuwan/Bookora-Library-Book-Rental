
import mongoose, { Schema } from "mongoose";
import type { Document } from "mongoose";

export type OrderStatus =
  | "PENDING_COLLECTION"
  | "ACTIVE"
  | "RETURNED"
  | "CANCELLED";

export type OrderCancellationActor = "customer" | "administrator";

export type OrderDocument = Document & {
  userId: mongoose.Types.ObjectId;

  idempotencyKey?: string;

  orderItems: Array<{
    bookId: mongoose.Types.ObjectId;
    title: string;
    format: string;
    quantity: number;
    rentalFee: number;
    deposit: number;
    totalFee: number;
  }>;

  totalFee: number;

  status: OrderStatus;
  returnedAt?: Date;
  collectedAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  cancelledBy?: OrderCancellationActor;

  rentalPeriodDays: number;
  orderDate: Date;
  rentalDate?: Date;
  dueDate?: Date;

  createdAt: Date;
  updatedAt: Date;
};

const orderSchema = new Schema<OrderDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Prevent duplicate checkout requests
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 128,
    },

    orderItems: [
      {
        bookId: {
          type: Schema.Types.ObjectId,
          ref: "Book",
          required: true,
        },

        title: {
          type: String,
          required: true,
        },

        format: {
          type: String,
          required: true,
        },

        quantity: {
          type: Number,
          required: true,
          min: [1, "Quantity must be a positive integer"],
          validate: {
            validator: (v: number) =>
              Number.isInteger(v) && v > 0,
            message: "Quantity must be a positive integer",
          },
        },

        rentalFee: {
          type: Number,
          required: true,
          min: [0, "Rental fee cannot be negative"],
          validate: {
            validator: (v: number) => Number.isInteger(v),
            message: "Rental fee must be an integer (minor units)",
          },
        },

        deposit: {
          type: Number,
          required: true,
          min: [0, "Deposit cannot be negative"],
          validate: {
            validator: (v: number) => Number.isInteger(v),
            message: "Deposit must be an integer (minor units)",
          },
        },

        totalFee: {
          type: Number,
          required: true,
          min: [0, "Total fee cannot be negative"],
          validate: {
            validator: (v: number) => Number.isInteger(v),
            message: "Total fee must be an integer (minor units)",
          },
        },
      },
    ],

    totalFee: {
      type: Number,
      required: true,
      min: [0, "Order total fee cannot be negative"],
      validate: {
        validator: (v: number) => Number.isInteger(v),
        message: "Order total fee must be an integer (minor units)",
      },
    },

    status: {
      type: String,
      enum: ["PENDING_COLLECTION", "ACTIVE", "RETURNED", "CANCELLED"],
      default: "PENDING_COLLECTION",
      required: true,
    },

    returnedAt: {
      type: Date,
    },

    collectedAt: {
      type: Date,
    },

    cancelledAt: {
      type: Date,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 512,
    },

    cancelledBy: {
      type: String,
      enum: ["customer", "administrator"],
    },

    rentalPeriodDays: {
      type: Number,
      default: 14,
    },

    orderDate: {
      type: Date,
      default: Date.now,
    },

    rentalDate: {
      type: Date,
    },

    dueDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

// Database indexes
orderSchema.index({
  userId: 1,
  orderDate: -1,
});

orderSchema.index({
  status: 1,
  dueDate: 1,
});

orderSchema.index({
  orderDate: -1,
});

// Prevent duplicate orders for the same checkout request.
// Existing orders without an idempotency key remain supported.
orderSchema.index(
  {
    userId: 1,
    idempotencyKey: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" },
    },
  },
);

// Automatically calculate the rental due date
orderSchema.pre("validate", function () {
  if (this.rentalDate && !this.dueDate) {
    const days = this.rentalPeriodDays ?? 14;

    this.dueDate = new Date(
      this.rentalDate.getTime() +
        days * 24 * 60 * 60 * 1000,
    );
  }
});

export default mongoose.model<OrderDocument>(
  "Order",
  orderSchema,
);
