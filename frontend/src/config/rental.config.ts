import type {
  CartItem,
  CartTotals,
} from "../types/cart.types";

export const RENTAL_CONFIG = {
  currency: "LKR",
  rentalPeriodDays: 14,

  // All monetary values are in minor units.
  rentalFee: 35000,
  deposit: 25000,
} as const;

export const formatCurrency = (
  amount: number,
): string => {
  return `Rs. ${(amount / 100).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const calculateCartTotals = (
  items: CartItem[],
): CartTotals => {
  const totalItems = items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const rentalFee =
    totalItems * RENTAL_CONFIG.rentalFee;

  const deposit =
    totalItems * RENTAL_CONFIG.deposit;

  return {
    totalItems,
    rentalFee,
    deposit,
    totalFee: rentalFee + deposit,
  };
};