import mongoose from "mongoose";

import Order, { type OrderDocument } from "../models/Order.js";
import Payment, { type PaymentDocument } from "../models/Payment.js";
import Book from "../models/Book.js";

import { ApiError } from "../utils/ApiError.js";

export type CancelActorType = "customer" | "administrator";

interface CancelActor {
  id: string;
  type: CancelActorType;
}

/**
 * Allowed simulated payment status transitions. All refunds are simulated;
 * no real payment gateway is involved.
 */
const ALLOWED_PAYMENT_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["PAID", "VOIDED"],
  PAID: ["REFUNDED", "PARTIALLY_REFUNDED"],
};

/**
 * Validate an allowed simulated payment status transition.
 */
function validatePaymentTransition(current: string, next: string): void {
  const targets = ALLOWED_PAYMENT_TRANSITIONS[current];
  if (!targets || !targets.includes(next)) {
    throw ApiError.badRequest(
      `Invalid payment status transition from ${current} to ${next}`,
      "INVALID_PAYMENT_TRANSITION",
    );
  }
}

/**
 * Restore reserved inventory for a single order item inside a transaction.
 * Aborts if the book or format is missing, or if restoration would exceed
 * totalCopies (no silent capping).
 */
async function restoreInventoryItem(
  bookId: mongoose.Types.ObjectId,
  format: string,
  quantity: number,
  session: mongoose.ClientSession,
): Promise<void> {
  const book = await Book.findById(bookId).session(session);

  if (!book) {
    throw ApiError.notFound("Book not found", "BOOK_NOT_FOUND");
  }

  const formats = book.formats as Map<
    string,
    { totalCopies: number; availableCopies: number }
  >;

  const current = formats.get(format);
  if (!current) {
    throw ApiError.notFound(
      `Book format "${format}" not found`,
      "FORMAT_NOT_FOUND",
    );
  }

  const restored = current.availableCopies + quantity;
  if (restored > current.totalCopies) {
    throw ApiError.conflict(
      `Restoring ${quantity} copy/copies for "${book.title}" (${format}) ` +
        `would exceed totalCopies (${current.totalCopies})`,
      "INVENTORY_CONFLICT",
    );
  }

  current.availableCopies = restored;
  formats.set(format, current);
  await book.save({ session });
}

/**
 * Advance a payment's status inside a transaction, validating the transition
 * and guarding against duplicate refunds/voids.
 */
async function advancePayment(
  payment: PaymentDocument,
  nextStatus: string,
  session: mongoose.ClientSession,
  refundedAmount?: number,
): Promise<PaymentDocument> {
  validatePaymentTransition(payment.paymentStatus, nextStatus);

  payment.paymentStatus =
  nextStatus as PaymentDocument["paymentStatus"];

if (nextStatus === "PAID" && !payment.paidAt) {
  payment.paidAt = new Date();
}

  if (refundedAmount !== undefined) {
    if (
      !Number.isInteger(refundedAmount) ||
      refundedAmount < 0 ||
      refundedAmount > payment.totalAmount
    ) {
      throw ApiError.badRequest(
        "Invalid refunded amount",
        "INVALID_REFUND_AMOUNT",
      );
    }
    payment.refundedAmount = refundedAmount;
    payment.refundedAt = new Date();
  }

  await payment.save({ session });
  return payment;
}

/**
 * Shared cancellation logic used by both customer and administrator cancel.
 * Only PENDING_COLLECTION orders can be cancelled. Restores reserved inventory,
 * sets CANCELLED with reason/actor/date, and handles the payment:
 *   PAID  -> REFUNDED  (full simulated refund)
 *   PENDING -> VOIDED  (unpaid Cash on Collection)
 */
export async function cancelOrder({
  orderId,
  actor,
  reason,
  session,
}: {
  orderId: mongoose.Types.ObjectId;
  actor: CancelActor;
  reason: string;
  session: mongoose.ClientSession;
}): Promise<{ order: OrderDocument; payment: PaymentDocument | null }> {
  const order = await Order.findById(orderId).session(session);

  if (!order) {
    throw ApiError.notFound("Rental order not found", "ORDER_NOT_FOUND");
  }

  // Prevent duplicate cancellation: enforce expected status inside transaction.
  if (order.status !== "PENDING_COLLECTION") {
    throw ApiError.badRequest(
      "Only orders awaiting collection can be cancelled",
      "INVALID_ORDER_STATUS_FOR_CANCEL",
    );
  }

  // Customer actors must own the order.
  if (actor.type === "customer" && order.userId.toString() !== actor.id) {
    throw ApiError.forbidden(
      "You do not own this order",
      "ORDER_OWNERSHIP_MISMATCH",
    );
  }

  // Restore reserved inventory for every item (abort on conflict).
  for (const item of order.orderItems) {
    await restoreInventoryItem(item.bookId, item.format, item.quantity, session);
  }

  order.status = "CANCELLED";
  order.cancelledAt = new Date();
  order.cancellationReason = reason.trim();
  order.cancelledBy = actor.type;

  await order.save({ session });

  // Handle the associated payment, if any.
  let payment: PaymentDocument | null = null;
  const existingPayment = await Payment.findOne({
    orderId,
  }).session(session);

  if (existingPayment) {
    if (existingPayment.paymentStatus === "PAID") {
      // Full simulated refund of the total amount.
      payment = await advancePayment(
        existingPayment,
        "REFUNDED",
        session,
        existingPayment.totalAmount,
      );
    } else if (existingPayment.paymentStatus === "PENDING") {
      // Void unpaid Cash on Collection.
      payment = await advancePayment(
        existingPayment,
        "VOIDED",
        session,
      );
    }
    // Other statuses (already REFUNDED/VOIDED/etc.) are left untouched,
    // preventing duplicate refunds.
  }

  return { order, payment };
}

/**
 * Administrator collection confirmation. Only PENDING_COLLECTION orders.
 * Sets ACTIVE, collectedAt, rentalDate and dueDate (configured 14 days).
 * Confirms Cash on Collection payment as received. Does not reduce inventory
 * again (stock was already reserved at checkout).
 */
export async function collectOrder({
  orderId,
  adminId: _adminId,
  session,
}: {
  orderId: mongoose.Types.ObjectId;
  adminId: string;
  session: mongoose.ClientSession;
}): Promise<{ order: OrderDocument; payment: PaymentDocument | null }> {
  const order = await Order.findById(orderId).session(session);

  if (!order) {
    throw ApiError.notFound("Rental order not found", "ORDER_NOT_FOUND");
  }

  // Prevent duplicate collection: enforce expected status inside transaction.
  if (order.status !== "PENDING_COLLECTION") {
    throw ApiError.badRequest(
      "Only orders awaiting collection can be confirmed",
      "INVALID_ORDER_STATUS_FOR_COLLECT",
    );
  }

  const now = new Date();
  const dueDate = new Date(
  now.getTime() +
    order.rentalPeriodDays * 24 * 60 * 60 * 1000,
);

  order.status = "ACTIVE";
  order.collectedAt = now;
  order.rentalDate = now;
  order.dueDate = dueDate;

  await order.save({ session });

  // Confirm Cash on Collection payment as received, if applicable.
  let payment: PaymentDocument | null = null;
  const existingPayment = await Payment.findOne({
    orderId,
  }).session(session);

  if (existingPayment) {
    if (
      existingPayment.paymentMethod === "CASH_ON_COLLECTION" &&
      existingPayment.paymentStatus === "PENDING"
    ) {
      payment = await advancePayment(
        existingPayment,
        "PAID",
        session,
      );
    }
    // MOCK_CARD payments are already PAID at checkout; leave them unchanged.
  }

  return { order, payment };
}

/**
 * Administrator return processing. Only ACTIVE orders (including overdue).
 * Restores inventory exactly once, sets RETURNED with returnedAt, and refunds
 * the deposit only (payment: PAID -> PARTIALLY_REFUNDED). Does not refund the
 * rental fee automatically.
 */
export async function returnOrder({
  orderId,
  adminId: _adminId,
  session,
}: {
  orderId: mongoose.Types.ObjectId;
  adminId: string;
  session: mongoose.ClientSession;
}): Promise<{ order: OrderDocument; payment: PaymentDocument | null }> {
  const order = await Order.findById(orderId).session(session);

  if (!order) {
    throw ApiError.notFound("Rental order not found", "ORDER_NOT_FOUND");
  }

  // Prevent duplicate return: enforce expected status inside transaction.
  if (order.status !== "ACTIVE") {
    throw ApiError.badRequest(
      "Only active rentals can be returned",
      "INVALID_ORDER_STATUS_FOR_RETURN",
    );
  }

  // Restore reserved inventory exactly once per item.
  for (const item of order.orderItems) {
    await restoreInventoryItem(item.bookId, item.format, item.quantity, session);
  }

  order.status = "RETURNED";
  order.returnedAt = new Date();

  await order.save({ session });

  // Refund the refundable deposit only; never the rental fee.
  let payment: PaymentDocument | null = null;
  const existingPayment = await Payment.findOne({
    orderId,
  }).session(session);

  if (existingPayment) {
    if (existingPayment.paymentStatus === "PAID") {
      const deposit = existingPayment.deposit;
      payment = await advancePayment(
        existingPayment,
        "PARTIALLY_REFUNDED",
        session,
        deposit,
      );
    }
    // Other statuses are left untouched to prevent duplicate refunds.
  }

  return { order, payment };
}

/**
 * Merge associated payment information into an order detail response without
 * fabricating a payment record. Older orders with no payment keep their
 * existing fields; payment fields are simply absent when no payment exists.
 */
export function attachPaymentToOrder(
  order: OrderDocument,
  payment: PaymentDocument | null,
): Record<string, unknown> {
  const base = order.toObject ? order.toObject() : { ...order };

  const result: Record<string, unknown> = { ...base };

  if (payment) {
    result.paymentReference = payment.paymentReference;
    result.paymentMethod = payment.paymentMethod;
    result.paymentStatus = payment.paymentStatus;
    result.paymentRentalFee = payment.rentalFee;
    result.paymentDeposit = payment.deposit;
    result.paymentTotalAmount = payment.totalAmount;
    result.paymentCurrency = payment.currency;
    result.paidAt = payment.paidAt;
    result.refundedAmount = payment.refundedAmount;
    result.refundedAt = payment.refundedAt;

    result.rentalFee = payment.rentalFee;
    result.deposit = payment.deposit;
    result.totalAmount = payment.totalAmount;
    result.currency = payment.currency;
  }

  return result;
}
