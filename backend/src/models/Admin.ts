
import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
} from "mongoose";

export const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export interface IAdmin {
  name: string;
  email: string;
  passwordHash: string;
  tokenVersion: number;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type AdminDocument = HydratedDocument<IAdmin>;

const adminSchema = new Schema<IAdmin>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    // Used to invalidate existing authentication tokens
    tokenVersion: {
      type: Number,
      default: 0,
      required: true,
      min: 0,
      validate: {
        validator: (value: number) =>
          Number.isSafeInteger(value),
        message: "Token version must be an integer",
      },
    },

    role: {
      type: String,
      enum: ADMIN_ROLES,
      default: "ADMIN",
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },

    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: "admins",

    toJSON: {
      transform: (_doc, ret) => {
        Reflect.deleteProperty(ret, "passwordHash");
        Reflect.deleteProperty(ret, "tokenVersion");
        Reflect.deleteProperty(ret, "__v");

        return ret;
      },
    },
  },
);

adminSchema.index({
  role: 1,
  isActive: 1,
});

const Admin: Model<IAdmin> =
  mongoose.model<IAdmin>("Admin", adminSchema);

export default Admin;
