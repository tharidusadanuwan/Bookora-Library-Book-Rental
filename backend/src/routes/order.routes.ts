import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Cart from "../models/Cart.js";
import Book from "../models/Book.js";
import User from "../models/User.js";

import { requireAuth } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { ApiError } from "../utils/ApiError.js";
import { sendResponse } from "../utils/ApiResponse.js";
import { calculateOrderTotals, RENTAL_CONFIG } from "../config/pricing.config.js";
import { cancelOrder, attachPaymentToOrder } from "../services/order.service.js";
import { sendRentalConfirmationEmail } from "../services/email.service.js";
import { logger } from "../config/logger.js";

export const orderRouter = Router();

// All order routes require customer authentication
orderRouter.use(requireAuth);

const objectIdSchema = z.string().regex(/^[0-9a-f]{24}$/i, "Invalid id");

const orderQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum([
    "PENDING_COLLECTION",
    "ACTIVE",
    "RETURNED",
    "CANCELLED",
    "OVERDUE",
  ]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
}).strict();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET: List customer's rental orders
orderRouter.get(
  "/",
  validate({ query: orderQuerySchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const { search, status, page, limit } = orderQuerySchema.parse(req.query);

      const filters: Record<string, unknown>[] = [{ userId }];

      const now = new Date();

      if (status === "OVERDUE") {
        filters.push({
          status: "ACTIVE",
          dueDate: { $lt: now },
        });
      } else if (status === "ACTIVE") {
        filters.push({
          status: "ACTIVE",
          dueDate: { $gte: now },
        });
      } else if (status) {
        filters.push({ status });
      }

      if (search) {
        const regex = new RegExp(escapeRegex(search), "i");
        const conditions: Record<string, unknown>[] = [
          { "orderItems.title": regex },
        ];

        if (/^[0-9a-f]{24}$/i.test(search)) {
          conditions.push({ _id: search });
        }

        filters.push({ $or: conditions });
      }

      const filter = filters.length > 0 ? { $and: filters } : { userId };

      const [orders, totalItems] = await Promise.all([
        Order.find(filter)
          .populate("userId", "_id name email createdAt updatedAt")
          .sort({ orderDate: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Order.countDocuments(filter),
      ]);

      sendResponse({
        res,
        statusCode: 200,
        message: "Rental orders retrieved successfully",
        data: {
          orders,
          pagination: {
            totalItems,
            totalPages: Math.ceil(totalItems / limit),
            currentPage: page,
            limit,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// GET: Customer rental order statistics
// GET: Customer rental order statistics
orderRouter.get(
  "/stats",
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const now = new Date();

      const [
        totalOrders,
        activeRentals,
        returnedRentals,
        overdueRentals,
        pendingCollectionRentals,
        cancelledRentals,
      ] = await Promise.all([
        Order.countDocuments({ userId }),

        Order.countDocuments({
          userId,
          status: "ACTIVE",
          dueDate: { $gte: now },
        }),

        Order.countDocuments({
          userId,
          status: "RETURNED",
        }),

        Order.countDocuments({
          userId,
          status: "ACTIVE",
          dueDate: { $lt: now },
        }),

        Order.countDocuments({
          userId,
          status: "PENDING_COLLECTION",
        }),

        Order.countDocuments({
          userId,
          status: "CANCELLED",
        }),
      ]);

      sendResponse({
        res,
        statusCode: 200,
        message: "Rental statistics retrieved successfully",
        data: {
          totalOrders,
          activeRentals,
          returnedRentals,
          overdueRentals,
          pendingCollectionRentals,
          cancelledRentals,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// GET: Single rental order details
orderRouter.get(
  "/:id",
  validate({ params: z.object({ id: objectIdSchema }) }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const { id } = req.params;

      const order = await Order.findOne({ _id: id, userId })
        .populate("userId", "_id name email createdAt updatedAt")
        .lean();

      if (!order) {
        throw ApiError.notFound("Rental order not found");
      }

      // Include associated payment information without fabricating records.
      const payment = await Payment.findOne({ orderId: order._id });

      sendResponse({
        res,
        statusCode: 200,
        message: "Rental order retrieved successfully",
        data: {
          order: attachPaymentToOrder(order, payment),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// POST: Customer checkout - create rental order and payment

const checkoutSchema = z.object({
  paymentMethod: z.enum([
    "MOCK_CARD",
    "CASH_ON_COLLECTION",
  ]),
  idempotencyKey: z.string().trim().min(1).max(128),
}).strict();

orderRouter.post(
  "/checkout",
  validate({ body: checkoutSchema }),

  async (req, res, next) => {
    const session = await mongoose.startSession();

    try {
      const userId = req.user!.userId;

      const {
        paymentMethod,
        idempotencyKey,
      } = checkoutSchema.parse(req.body);

      const result = await session.withTransaction(async () => {
        // 1. Prevent duplicate checkout requests
        const existingOrder = await Order.findOne({
          userId,
          idempotencyKey,
        }).session(session);

        if (existingOrder) {
          const existingPayment = await Payment.findOne({
            orderId: existingOrder._id,
            userId,
          }).session(session);

          if (!existingPayment) {
            throw ApiError.badRequest(
              "Payment record not found",
              "PAYMENT_NOT_FOUND",
            );
          }

          if (existingPayment.paymentMethod !== paymentMethod) {
            throw ApiError.badRequest(
              "Checkout key was already used with another payment method",
              "IDEMPOTENCY_CONFLICT",
            );
          }

          return {
            reused: true,
            order: existingOrder,
            payment: existingPayment,
          };
        }

        // 2. Get the authenticated customer's cart
        const cart = await Cart.findOne({
          userId,
        }).session(session);

        if (!cart || cart.items.length === 0) {
          throw ApiError.badRequest(
            "Cart is empty",
            "EMPTY_CART",
          );
        }

        const supportedFormats: readonly string[] = [
          "Hardcover",
          "Paperback",
          "E-Book",
        ];

        const orderItems: Array<{
          bookId: mongoose.Types.ObjectId;
          title: string;
          format: string;
          quantity: number;
          rentalFee: number;
          deposit: number;
          totalFee: number;
        }> = [];

        // 3. Validate books and deduct inventory
        for (const item of cart.items) {
          if (!supportedFormats.includes(item.format)) {
            throw ApiError.badRequest(
              `Unsupported format: ${item.format}`,
              "UNSUPPORTED_FORMAT",
            );
          }

          if (
            !Number.isInteger(item.quantity) ||
            item.quantity <= 0
          ) {
            throw ApiError.badRequest(
              "Invalid rental quantity",
              "INVALID_QUANTITY",
            );
          }

          const book = await Book.findById(
            item.bookId,
          ).session(session);

          if (!book) {
            throw ApiError.badRequest(
              "One or more books no longer exist",
              "BOOK_NOT_FOUND",
            );
          }

          // Correct format-specific inventory path
          const inventoryPath =
            `formats.${item.format}.availableCopies`;

          // Atomically deduct inventory only when
          // enough copies are available
          const inventoryResult = await Book.updateOne(
            {
              _id: item.bookId,
              [inventoryPath]: {
                $gte: item.quantity,
              },
            },
            {
              $inc: {
                [inventoryPath]: -item.quantity,
              },
            },
            {
              session,
            },
          );

          // Prevent orders when inventory is insufficient
          if (
            inventoryResult.matchedCount !== 1 ||
            inventoryResult.modifiedCount !== 1
          ) {
            throw ApiError.badRequest(
              `Insufficient inventory for ${book.title} (${item.format})`,
              "INSUFFICIENT_INVENTORY",
            );
          }

          const rentalFee = RENTAL_CONFIG.rentalFee;
          const deposit = RENTAL_CONFIG.deposit;

          orderItems.push({
            bookId: item.bookId,
            title: book.title,
            format: item.format,
            quantity: item.quantity,
            rentalFee,
            deposit,
            totalFee:
              (rentalFee + deposit) * item.quantity,
          });
        }

        // 4. Calculate prices on the backend
        const totals = calculateOrderTotals(orderItems);

        // 5. Create rental order (awaiting administrator collection)
        const orderDate = new Date();

        const newOrder = new Order({
          userId,
          idempotencyKey,
          orderItems,
          totalFee: totals.totalFee,
          status: "PENDING_COLLECTION",
          rentalPeriodDays:
            RENTAL_CONFIG.rentalPeriodDays,
          orderDate,
          // rentalDate and dueDate are assigned when the administrator
          // confirms collection; do not set them at checkout.
        });

        await newOrder.save({ session });

        // 6. Generate a unique payment reference
        const paymentReference =
          `PRF-${new mongoose.Types.ObjectId()
            .toHexString()
            .toUpperCase()}`;

        const isMockCard =
          paymentMethod === "MOCK_CARD";

        // 7. Create payment record
        const payment = new Payment({
          orderId: newOrder._id,
          userId,
          paymentReference,
          paymentMethod,
          paymentStatus: isMockCard
            ? "PAID"
            : "PENDING",
          rentalFee: totals.rentalFee,
          deposit: totals.deposit,
          totalAmount: totals.totalFee,
          currency: RENTAL_CONFIG.currency,
          ...(isMockCard
            ? { paidAt: orderDate }
            : {}),
        });

        await payment.save({ session });

        // 8. Clear only this customer's cart
        // inside the same transaction
        const cartResult = await Cart.deleteOne(
          {
            _id: cart._id,
            userId,
          },
          {
            session,
          },
        );

        if (cartResult.deletedCount !== 1) {
          throw ApiError.badRequest(
            "Cart changed during checkout. Please try again.",
            "CART_CHANGED",
          );
        }

        return {
          reused: false,
          order: newOrder,
          payment,
        };
      });

      // Transaction committed successfully
      const { order, payment, reused } = result;

      const totalItems = order.orderItems.reduce(
        (total, item) => total + item.quantity,
        0,
      );

      // Best-effort rental confirmation email: only for NEW orders,
      // after the MongoDB transaction commits, never inside it, never for
      // idempotency replays, and never allowed to break checkout.
      if (!reused) {
        try {
          const customer = await User.findById(userId)
            .select("name email")
            .lean();

          if (customer) {
            await sendRentalConfirmationEmail({
              customerName: customer.name,
              customerEmail: customer.email,
              orderId: order._id.toString(),
              orderDate: order.orderDate,
              orderStatus: order.status,
              bookTitles: order.orderItems.map((item) => item.title),
              bookFormats: order.orderItems.map((item) => item.format),
              quantities: order.orderItems.map((item) => item.quantity),
              rentalFees: order.orderItems.map((item) => item.rentalFee),
              refundableDeposits: order.orderItems.map(
                (item) => item.deposit,
              ),
              totalAmount: payment.totalAmount,
              currency: payment.currency,
              paymentMethod: payment.paymentMethod,
              paymentStatus: payment.paymentStatus,
              rentalDate: order.rentalDate,
              dueDate: order.dueDate,
              rentalPeriodDays: order.rentalPeriodDays,
            });
          }
        } catch (emailErr) {
          // Email failure must not reverse checkout or return 500 to the client.
          logger.error(
            {
              orderId: order._id,
              err:
                emailErr instanceof Error
                  ? emailErr.message
                  : String(emailErr),
            },
            "Rental confirmation email delivery failed after checkout",
          );
        }
      }

      sendResponse({
        res,
        statusCode: reused ? 200 : 201,
        message: reused
          ? "Rental order already created"
          : "Rental order created successfully",

        data: {
          orderId: order._id,
          paymentId: payment._id,
          paymentReference: payment.paymentReference,
          paymentMethod: payment.paymentMethod,
          paymentStatus: payment.paymentStatus,

          rentalDate: order.rentalDate,
          dueDate: order.dueDate,

          rentalFee: payment.rentalFee,
          deposit: payment.deposit,
          totalAmount: payment.totalAmount,
          totalItems,

          order: {
            _id: order._id,
            orderItems: order.orderItems,
            totalFee: order.totalFee,
            status: order.status,
            dueDate: order.dueDate,
          },
        },
      });
    } catch (error) {
      next(error);
    } finally {
      await session.endSession();
    }
  },
);

// PATCH: Customer cancellation of a pending-collection order
const cancelSchema = z.object({
  reason: z.string().trim().min(1).max(512),
}).strict();

orderRouter.patch(
  "/:id/cancel",
  validate({ params: z.object({ id: objectIdSchema }), body: cancelSchema }),
  async (req, res, next) => {
    const session = await mongoose.startSession();

    try {
      const userId = req.user!.userId;
      const { id } = req.params;
      const { reason } = cancelSchema.parse(req.body);

      const { order, payment } = await session.withTransaction(async () => {
        return cancelOrder({
          orderId: new mongoose.Types.ObjectId(id),
          actor: { id: userId, type: "customer" },
          reason,
          session,
        });
      });

      sendResponse({
        res,
        statusCode: 200,
        message: "Order cancelled successfully",
        data: {
          order: attachPaymentToOrder(order, payment),
          payment,
        },
      });
    } catch (error) {
      next(error);
    } finally {
      await session.endSession();
    }
  },
);

export default orderRouter;