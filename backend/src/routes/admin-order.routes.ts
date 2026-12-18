
import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";

import {
  adminAuth,
  adminRole,
} from "../middleware/admin-auth.middleware.js";

import { validate } from "../middleware/validate.middleware.js";
import { ApiError } from "../utils/ApiError.js";
import {
  collectOrder,
  returnOrder,
  cancelOrder,
  attachPaymentToOrder,
} from "../services/order.service.js";

export const adminOrderRouter = Router();

adminOrderRouter.use(adminAuth, adminRole);

const orderQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z
    .enum(["PENDING_COLLECTION", "ACTIVE", "RETURNED", "OVERDUE", "CANCELLED"])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
}).strict();

const idSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i, "Invalid order ID"),
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET: List rental orders
adminOrderRouter.get(
  "/",
  validate({ query: orderQuerySchema }),
  async (req, res, next) => {
    try {
      const { search, status, page, limit } =
        orderQuerySchema.parse(req.query);

      const filters: Record<string, unknown>[] = [];

      if (search) {
        const regex = new RegExp(escapeRegex(search), "i");

        const customers = await User.find({
          $or: [
            { name: regex },
            { email: regex },
          ],
        }).select("_id").lean();

        const conditions: Record<string, unknown>[] = [
          {
            userId: {
              $in: customers.map((customer) => customer._id),
            },
          },
          { "orderItems.title": regex },
        ];

        if (/^[0-9a-f]{24}$/i.test(search)) {
          conditions.push({ _id: search });
        }

        filters.push({ $or: conditions });
      }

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

      const filter =
        filters.length > 0
          ? { $and: filters }
          : {};

      const [orders, totalItems] = await Promise.all([
        Order.find(filter)
          .populate("userId", "_id name email createdAt updatedAt")
          .sort({ orderDate: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Order.countDocuments(filter),
      ]);

      res.status(200).json({
        success: true,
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

// GET: Rental order details
adminOrderRouter.get(
  "/:id",
  validate({ params: idSchema }),
  async (req, res, next) => {
    try {
      const { id } = idSchema.parse(req.params);

      const order = await Order.findById(id)
        .populate("userId", "_id name email createdAt updatedAt")
        .lean();

      if (!order) {
        throw ApiError.notFound("Rental order not found");
      }

      // Include associated payment information without fabricating records.
      const payment = await Payment.findOne({ orderId: order._id });

      res.status(200).json({
        success: true,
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

// PATCH: Confirm collection of a pending-collection order
adminOrderRouter.patch(
  "/:id/collect",
  validate({ params: idSchema }),
  async (req, res, next) => {
    const session = await mongoose.startSession();

    try {
      const { id } = idSchema.parse(req.params);
      const adminId = req.admin!.id;

      const { order, payment } = await session.withTransaction(async () => {
        return collectOrder({
          orderId: new mongoose.Types.ObjectId(id),
          adminId,
          session,
        });
      });

      res.status(200).json({
        success: true,
        message: "Order collected successfully",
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

// PATCH: Process rental return
adminOrderRouter.patch(
  "/:id/return",
  validate({ params: idSchema }),
  async (req, res, next) => {
    const session = await mongoose.startSession();

    try {
      const { id } = idSchema.parse(req.params);
      const adminId = req.admin!.id;

      const { order, payment } = await session.withTransaction(async () => {
        return returnOrder({
          orderId: new mongoose.Types.ObjectId(id),
          adminId,
          session,
        });
      });

      res.status(200).json({
        success: true,
        message: "Rental return processed successfully",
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

// PATCH: Administrator cancellation of a pending-collection order
const adminCancelSchema = z.object({
  reason: z.string().trim().min(1).max(512),
}).strict();

// PATCH: Administrator cancellation of a pending-collection order
adminOrderRouter.patch(
  "/:id/cancel",
  validate({
    params: idSchema,
    body: adminCancelSchema,
  }),
  async (req, res, next) => {
    const session = await mongoose.startSession();

    try {
      const { id } = idSchema.parse(req.params);
      const { reason } = adminCancelSchema.parse(req.body);

      const adminId = req.admin!.id;

      const { order, payment } =
        await session.withTransaction(async () => {
          return cancelOrder({
            orderId: new mongoose.Types.ObjectId(id),
            actor: {
              id: adminId,
              type: "administrator",
            },
            reason,
            session,
          });
        });

      res.status(200).json({
        success: true,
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

export default adminOrderRouter;
