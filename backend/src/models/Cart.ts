import mongoose, { Schema, Document } from "mongoose";

export type CartDocument = Document & {
  userId: mongoose.Types.ObjectId;
  items: Array<{
    bookId: mongoose.Types.ObjectId;
    format: string;
    quantity: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
};

const cartSchema = new Schema<CartDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    items: [
      {
        bookId: {
          type: Schema.Types.ObjectId,
          ref: "Book",
          required: true,
        },
        format: {
          type: String,
          required: true,
          enum: ["Hardcover", "Paperback", "E-Book"],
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
      },
    ],
  },
  { timestamps: true },
);

cartSchema.pre("validate", function () {
  const seen = new Set<string>();
  for (const item of this.items ?? []) {
    const key = `${item.bookId?.toString()}|${item.format}`;
    if (seen.has(key)) {
      throw new Error(
        "Duplicate cart item: book and format combination already exists",
      );
    }
    seen.add(key);
  }
});

export default mongoose.model<CartDocument>("Cart", cartSchema);
