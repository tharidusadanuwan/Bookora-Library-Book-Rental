export interface CartPriceBreakdown {
  rentalFee: number;
  deposit: number;
  totalFee: number;
  totalItems: number;
}

export const RENTAL_CONFIG = {
  currency: "LKR",
  rentalPeriodDays: 14,

  // All monetary values are in minor units (cents of LKR).
  rentalFee: 35000,
  deposit: 25000,
} as const;

export const calculateOrderTotals = (
  items: Array<{ rentalFee: number; deposit: number; quantity: number }>,
): {
  rentalFee: number;
  deposit: number;
  totalFee: number;
  totalItems: number;
} => {
  const totalItems = items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const rentalFee =
    items.reduce((sum, item) => sum + item.rentalFee * item.quantity, 0);

  const deposit =
    items.reduce((sum, item) => sum + item.deposit * item.quantity, 0);

  return {
    rentalFee,
    deposit,
    totalFee: rentalFee + deposit,
    totalItems,
  };
};