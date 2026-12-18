import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";

export interface ICartItem {
  bookId: Types.ObjectId;
  format: string;
  quantity: number;
}

export interface ICart {
  userId: Types.ObjectId;
  items: ICartItem[];
  createdAt: Date;
  updatedAt: Date;
}

export type CartDocument = HydratedDocument<ICart>;

const cartItemSchema = new Schema<ICartItem>(
  {
    bookId: {
      type: Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },
    format: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be a positive integer"],
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer",
      },
    },
  },
  { _id: false },
);

const cartSchema = new Schema<ICart>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      immutable: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
      validate: {
        validator: function (items: ICartItem[]) {
          const seen = new Set<string>();
          for (const item of items) {
            const key = `${item.bookId.toString()}|${item.format}`;
            if (seen.has(key)) return false;
            seen.add(key);
          }
          return true;
        },
        message: "Duplicate book format in cart",
      },
    },
  },
  {
    timestamps: true,
    collection: "carts",
  },
);


const Cart: Model<ICart> = mongoose.model<ICart>("Cart", cartSchema);

export default Cart;