import mongoose, {
  Schema,
  type Document,
} from "mongoose";

export type BookDocument = Document & {
  title: string;
  author: string;
  description: string;
  category: string;
  categoryId?: mongoose.Types.ObjectId;
  isActive: boolean;
  coverImageId?: mongoose.Types.ObjectId;
  formats: Map<string, FormatSchema>;
  createdAt: Date;
  updatedAt: Date;
};

export type FormatSchema = {
  totalCopies: number;
  availableCopies: number;
};

export type Book = Document<unknown, Record<string, unknown>, BookDocument> & {
  toJSON(): {
    title: string;
    author: string;
    description: string;
    category: string;
    categoryId?: string;
    coverImageId?: string;
    formats: Record<string, { totalCopies: number; availableCopies: number }>;
    _id: string;
  };
};

const formatSubSchema = new Schema(
  {
    totalCopies: {
      type: Number,
      required: true,
      min: [0, "Total copies must be non-negative"],
    },
    availableCopies: {
      type: Number,
      required: true,
      min: [0, "Available copies must be non-negative"],
      validate: {
        validator: function (this: { totalCopies?: number }, v: number) {
          return v <= (this.totalCopies ?? 0);
        },
        message: "Available copies cannot exceed total copies",
      },
    },
  },
  { _id: false },
);

const bookSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      max: 100,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    coverImageId: {
      type: Schema.Types.ObjectId,
      ref: "GridFSFile",
    },
    formats: {
      type: Map,
      of: formatSubSchema,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

// Prevent duplicate format entries within a book (Map keys are inherently unique,
// but the validator documents/guarantees the invariant for raw updates)
bookSchema.path("formats").validate(function (
  formats: Map<string, FormatSchema> | undefined,
) {
  if (!formats) return true;
  const keys = Array.from(formats!.keys());
  const hasDuplicates = keys.length !== new Set(keys).size;
  return !hasDuplicates;
});

const bookModel = mongoose.model<BookDocument>("Book", bookSchema);

export default bookModel;
