
import mongoose from "mongoose";
import Book from "../models/Book.js";
import Category from "../models/Category.js";
import User from "../models/User.js";
import Order from "../models/Order.js";

export interface DashboardStats {
  totalBooks: number;
  activeBooks: number;
  totalCategories: number;
  activeCategories: number;
  totalCustomers: number;
  totalInventoryCopies: number;
  availableInventoryCopies: number;
  totalRentalOrders: number;

  inventory: {
    hardcover: number;
    paperback: number;
    ebook: number;
  };

  recentRentalOrders: Array<{
    _id: string;
    bookId: string;
    title: string;
    userId: string;
    userName: string;
    format: string;
    rentalDate: Date;
    dueDate: Date | undefined;
    status: string;
    totalFee: number;
  }>;
}

interface InventoryAggregateResult {
  _id: string;
  totalCopies: number;
  availableCopies: number;
}

// Get dashboard statistics.
export async function getDashboardStats(): Promise<{
  success: boolean;
  message: string;
  data: DashboardStats;
}> {
  // Load dashboard statistics in parallel.
  const [
    totalBooks,
    activeBooks,
    totalCategories,
    activeCategories,
    totalCustomers,
    totalRentalOrders,
    inventoryStats,
    recentRentalOrders,
  ] = await Promise.all([
    Book.countDocuments({}),

    Book.countDocuments({
      isActive: true,
    }),

    Category.countDocuments({}),

    Category.countDocuments({
      isActive: true,
    }),

    User.countDocuments({}),

    Order.countDocuments({}),

    // Convert the formats Map into an array.
    Book.aggregate<InventoryAggregateResult>([
      {
        $project: {
          formats: {
            $objectToArray: {
              $ifNull: ["$formats", {}],
            },
          },
        },
      },
      {
        $unwind: "$formats",
      },
      {
        $group: {
          _id: "$formats.k",

          totalCopies: {
            $sum: {
              $ifNull: [
                "$formats.v.totalCopies",
                0,
              ],
            },
          },

          availableCopies: {
            $sum: {
              $ifNull: [
                "$formats.v.availableCopies",
                0,
              ],
            },
          },
        },
      },
    ]),

    Order.find()
      .sort({ orderDate: -1 })
      .limit(5)
      .populate("orderItems.bookId", "title formats")
      .populate("userId", "name email")
      .lean(),
  ]);

  // Calculate inventory totals for each format.
  const inventory = {
    hardcover: 0,
    paperback: 0,
    ebook: 0,
  };

  let totalInventoryCopies = 0;
  let availableInventoryCopies = 0;

  for (const item of inventoryStats) {
    const total = Number(item.totalCopies ?? 0);
    const available = Number(item.availableCopies ?? 0);

    totalInventoryCopies += total;
    availableInventoryCopies += available;

    switch (item._id) {
      case "Hardcover":
        inventory.hardcover = total;
        break;

      case "Paperback":
        inventory.paperback = total;
        break;

      case "E-Book":
        inventory.ebook = total;
        break;
    }
  }

  // Format recent rental orders.
  const formattedRecentOrders:
    DashboardStats["recentRentalOrders"] =
    recentRentalOrders.map((order) => {
      const firstItem = order.orderItems[0];

      const bookId = firstItem?.bookId;

      const bookTitle =
        typeof bookId === "object" &&
        bookId !== null &&
        "_id" in bookId
          ? (bookId as { title?: string }).title ??
            "Unknown book"
          : "Unknown book";

      const userId = order.userId;

      const userName =
        typeof userId === "object" &&
        userId !== null &&
        "_id" in userId
          ? (userId as { name?: string }).name ??
            "Unknown user"
          : "Unknown user";

      return {
        _id: order._id.toString(),

        bookId:
          typeof bookId === "object" &&
          bookId !== null &&
          "_id" in bookId
            ? (
                bookId as {
                  _id?: mongoose.Types.ObjectId;
                }
              )._id?.toString() ?? ""
            : "",

        title: bookTitle,

        userId:
          typeof userId === "object" &&
          userId !== null &&
          "_id" in userId
            ? (
                userId as {
                  _id?: mongoose.Types.ObjectId;
                }
              )._id?.toString() ?? ""
            : "",

        userName,

        format: firstItem?.format ?? "Unknown",

        rentalDate: order.orderDate,

        dueDate: order.dueDate,

        status: "active",

        totalFee: order.totalFee,
      };
    });

  return {
    success: true,

    message:
      "Dashboard statistics retrieved successfully",

    data: {
      totalBooks,
      activeBooks,
      totalCategories,
      activeCategories,
      totalCustomers,
      totalInventoryCopies,
      availableInventoryCopies,
      totalRentalOrders,
      inventory,
      recentRentalOrders: formattedRecentOrders,
    },
  };
}
