import type { ReactNode } from "react";

import {
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

import {
  RENTAL_CONFIG,
  formatCurrency,
} from "../../config/rental.config";

import type {
  CartTotals,
} from "../../types/cart.types";

interface CartSummaryProps {
  totals: CartTotals;
  children?: ReactNode;
}

export const CartSummary = ({
  totals,
  children,
}: CartSummaryProps) => {
  return (
    <aside
      className="
        h-fit rounded-2xl border
        border-[#c4d7d1] bg-white p-6
        lg:sticky lg:top-6
      "
    >
      <h2 className="text-xl font-bold text-[#0e4b53]">
        Order Summary
      </h2>

      <div className="mt-6 space-y-4 text-sm">
        {/* Total Books */}
        <div className="flex justify-between gap-3">
          <span className="text-neutral-600">
            Total books
          </span>

          <span className="font-semibold text-[#0e4b53]">
            {totals.totalItems}
          </span>
        </div>

        {/* Rental Fee */}
        <div className="flex justify-between gap-3">
          <span className="text-neutral-600">
            Rental fee
          </span>

          <span className="font-semibold text-[#0e4b53]">
            {formatCurrency(totals.rentalFee)}
          </span>
        </div>

        {/* Refundable Deposit */}
        <div className="flex justify-between gap-3">
          <span className="text-neutral-600">
            Refundable deposit
          </span>

          <span className="font-semibold text-[#0e4b53]">
            {formatCurrency(totals.deposit)}
          </span>
        </div>

        {/* Rental Period */}
        <div className="flex justify-between gap-3">
          <span className="text-neutral-600">
            Rental period
          </span>

          <span className="font-semibold text-[#0e4b53]">
            {RENTAL_CONFIG.rentalPeriodDays} days
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="my-6 border-t border-[#c4d7d1]" />

      {/* Total Payable */}
      <div className="flex items-center justify-between gap-3">
        <span className="font-bold text-[#0e4b53]">
          Total Payable
        </span>

        <span className="text-xl font-bold text-[#0f6e6a]">
          {formatCurrency(totals.totalFee)}
        </span>
      </div>

      {/* Checkout Actions */}
      <div className="mt-6">
        {children}
      </div>

      {/* Rental Information */}
      <div className="mt-6 space-y-4 rounded-xl bg-[#e8f1f1] p-4">

        <div className="flex items-start gap-3">
          <CalendarDays className="h-5 w-5 shrink-0 text-[#0f6e6a]" />

          <div>
            <p className="text-xs font-bold text-[#0e4b53]">
              {RENTAL_CONFIG.rentalPeriodDays}-Day Rental
            </p>

            <p className="mt-1 text-xs leading-relaxed text-neutral-600">
              Return your books before the rental
              due date.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 shrink-0 text-[#0f6e6a]" />

          <div>
            <p className="text-xs font-bold text-[#0e4b53]">
              Refundable Deposit
            </p>

            <p className="mt-1 text-xs leading-relaxed text-neutral-600">
              Deposits are refundable subject to
              the rental return conditions.
            </p>
          </div>
        </div>

      </div>
    </aside>
  );
};