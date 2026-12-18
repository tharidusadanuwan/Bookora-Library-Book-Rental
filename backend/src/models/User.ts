import mongoose, { Schema, Document } from "mongoose";

export type UserDocument = Document & {
  name: string;
  email: string;
  passwordHash: string;
  tokenVersion?: number;
  createdAt: Date;
  updatedAt: Date;
};

export type PublicUser = {
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
  _id: string;
};

const userSchema = new Schema<UserDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export default mongoose.model<UserDocument>(
  "User",
  userSchema,
);