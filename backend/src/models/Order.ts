import mongoose, { Schema, Document } from "mongoose";

export type OrderDocument = Document & {
  userId: mongoose.Types.ObjectId;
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
            validator: (v: number) => Number.isInteger(v) && v > 0,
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
  { timestamps: true },
);

orderSchema.index({ userId: 1, orderDate: -1 });

orderSchema.pre("validate", function () {
  if (this.rentalDate && !this.dueDate) {
    const days = this.rentalPeriodDays ?? 14;
    this.dueDate = new Date(
      this.rentalDate.getTime() + days * 24 * 60 * 60 * 1000,
    );
  }
});

export default mongoose.model<OrderDocument>("Order", orderSchema);
