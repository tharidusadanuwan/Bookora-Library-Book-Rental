
import { Router } from "express";
import { z } from "zod";

import User from "../models/User.js";
import Order from "../models/Order.js";

import {
  adminAuth,
  adminRole,
} from "../middleware/admin-auth.middleware.js";

import { validate } from "../middleware/validate.middleware.js";
import { ApiError } from "../utils/ApiError.js";

export const adminCustomerRouter = Router();

adminCustomerRouter.use(adminAuth, adminRole);

const customerQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
}).strict();

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
}).strict();

const idSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i, "Invalid customer ID"),
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET: List registered customers
adminCustomerRouter.get(
  "/",
  validate({ query: customerQuerySchema }),
  async (req, res, next) => {
    try {
      const { search, page, limit } =
        customerQuerySchema.parse(req.query);

      const regex = search
        ? new RegExp(escapeRegex(search), "i")
        : undefined;

      const filter = regex
        ? {
            $or: [
              { name: regex },
              { email: regex },
            ],
          }
        : {};

      const [customers, totalItems] = await Promise.all([
        User.find(filter)
          .select("_id name email createdAt updatedAt")
          .sort({ createdAt: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        User.countDocuments(filter),
      ]);

      const formattedCustomers = await Promise.all(
        customers.map(async (customer) => {
          const [totalOrders, activeRentals] =
            await Promise.all([
              Order.countDocuments({
                userId: customer._id,
              }),

              Order.countDocuments({
                userId: customer._id,
                status: "ACTIVE",
              }),
            ]);

          return {
            ...customer,
            totalOrders,
            activeRentals,
          };
        }),
      );

      res.status(200).json({
        success: true,
        message: "Customers retrieved successfully",
        data: {
          customers: formattedCustomers,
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

// GET: Customer rental history
adminCustomerRouter.get(
  "/:id/orders",
  validate({
    params: idSchema,
    query: paginationSchema,
  }),
  async (req, res, next) => {
    try {
      const { id } = idSchema.parse(req.params);
      const { page, limit } =
        paginationSchema.parse(req.query);

      const customerExists = await User.exists({ _id: id });

      if (!customerExists) {
        throw ApiError.notFound("Customer not found");
      }

      const filter = { userId: id };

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
        message: "Customer rental history retrieved successfully",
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

// GET: Customer details
adminCustomerRouter.get(
  "/:id",
  validate({ params: idSchema }),
  async (req, res, next) => {
    try {
      const { id } = idSchema.parse(req.params);

      const customer = await User.findById(id)
        .select("_id name email createdAt updatedAt")
        .lean();

      if (!customer) {
        throw ApiError.notFound("Customer not found");
      }

      const [totalOrders, activeRentals] =
        await Promise.all([
          Order.countDocuments({ userId: id }),

          Order.countDocuments({
            userId: id,
            status: "ACTIVE",
          }),
        ]);

      res.status(200).json({
        success: true,
        message: "Customer retrieved successfully",
        data: {
          customer: {
            ...customer,
            totalOrders,
            activeRentals,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default adminCustomerRouter;
