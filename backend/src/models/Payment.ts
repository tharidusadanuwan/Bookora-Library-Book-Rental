import mongoose, { Schema } from "mongoose";
import type { Document } from "mongoose";

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "VOIDED";

export type PaymentDocument = Document & {
  orderId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  paymentReference: string;
  paymentMethod: "MOCK_CARD" | "CASH_ON_COLLECTION";
  paymentStatus: PaymentStatus;
  rentalFee: number;
  deposit: number;
  totalAmount: number;
  currency: string;
  paidAt?: Date;
  refundedAmount?: number;
  refundedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
};

const paymentSchema = new Schema<PaymentDocument>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    paymentReference: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    paymentMethod: {
      type: String,
      enum: ["MOCK_CARD", "CASH_ON_COLLECTION"],
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: [
        "PENDING",
        "PAID",
        "FAILED",
        "REFUNDED",
        "PARTIALLY_REFUNDED",
        "VOIDED",
      ],
      default: "PENDING",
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

    totalAmount: {
      type: Number,
      required: true,
      min: [0, "Total amount cannot be negative"],
      validate: {
        validator: (v: number) => Number.isInteger(v),
        message: "Total amount must be an integer (minor units)",
      },
    },

    currency: {
      type: String,
      default: "LKR",
    },

    paidAt: {
      type: Date,
    },

    refundedAmount: {
      type: Number,
      default: 0,
      min: [0, "Refunded amount cannot be negative"],
      validate: {
        validator: function (v: number) {
          return Number.isInteger(v);
        },
        message: "Refunded amount must be an integer (minor units)",
      },
    },

    refundedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: "payments",
  },
);

paymentSchema.index({ userId: 1, paymentStatus: 1 });

const Payment = mongoose.model<PaymentDocument>("Payment", paymentSchema);

export default Payment;