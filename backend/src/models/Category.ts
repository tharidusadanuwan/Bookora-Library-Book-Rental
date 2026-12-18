
import mongoose, { Schema, type HydratedDocument } from "mongoose";

export interface ICategory {
  name: string;
  slug: string;
  icon: string;
  description?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type CategoryDocument = HydratedDocument<ICategory>;

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 100,
    },

    // Dynamic category icon
    icon: {
      type: String,
      trim: true,
      lowercase: true,
      default: "book-open",
      maxlength: 100,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },

    sortOrder: {
      type: Number,
      default: 0,
      min: [0, "Sort order must be non-negative"],
    },

    createdBy: {
      type: String,
      default: null,
    },

    updatedBy: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "categories",
    toJSON: {
      transform: (_doc, ret) => {
        Reflect.deleteProperty(ret, "__v");
        return ret;
      },
    },
  },
);

// Database-enforced uniqueness on name
// (case-insensitive) and slug
categorySchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);

categorySchema.index(
  { slug: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);

categorySchema.index({ isActive: 1, sortOrder: 1 });

const Category = mongoose.model<ICategory>(
  "Category",
  categorySchema,
);

export default Category;
