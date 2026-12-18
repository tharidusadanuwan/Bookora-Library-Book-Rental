export type RentalStatus =
  | "PENDING_COLLECTION"
  | "ACTIVE"
  | "RETURNED"
  | "OVERDUE"
  | "CANCELLED";

export type PaymentMethod =
  | "MOCK_CARD"
  | "CASH_ON_COLLECTION";

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "VOIDED";

export interface Customer {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt?: string;
  totalOrders?: number;
  activeRentals?: number;
}

export interface RentalOrderItem {
  bookId: string;
  title: string;
  format: string;
  quantity: number;
  rentalFee: number;
  deposit: number;
  totalFee: number;
}

export interface RentalOrder {
  _id: string;

  userId: string | Customer;
  customer?: Customer;

  orderItems: RentalOrderItem[];

  status?: RentalStatus;

  totalFee: number;
  rentalPeriodDays: number;

  orderDate: string;
  rentalDate?: string;
  dueDate?: string;

  collectedAt?: string;
  returnedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;

  paymentReference?: string;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;

  rentalFee?: number;
  deposit?: number;
  totalAmount?: number;
  currency?: string;

  paidAt?: string;
  refundedAmount?: number;
  refundedAt?: string;

  createdAt?: string;
  updatedAt?: string;
}

export interface Pagination {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

export interface PaginatedOrders {
  orders: RentalOrder[];
  pagination: Pagination;
}

export interface PaginatedCustomers {
  customers: Customer[];
  pagination: Pagination;
}

export interface OrderQuery {
  search?: string;
  status?: RentalStatus;
  page: number;
  limit: number;
}

export interface CustomerQuery {
  search?: string;
  page: number;
  limit: number;
}

export function getOrderCustomer(
  order: RentalOrder,
): Customer | undefined {
  if (order.customer) {
    return order.customer;
  }

  if (
    order.userId &&
    typeof order.userId === "object"
  ) {
    return order.userId;
  }

  return undefined;
}

export function getRentalStatus(
  order: RentalOrder,
): RentalStatus | "UNKNOWN" {
  if (
    order.status === "PENDING_COLLECTION" ||
    order.status === "RETURNED" ||
    order.status === "CANCELLED" ||
    order.status === "OVERDUE"
  ) {
    return order.status;
  }

  if (order.status === "ACTIVE") {
    const dueDate = order.dueDate
      ? new Date(order.dueDate).getTime()
      : NaN;

    if (
      Number.isFinite(dueDate) &&
      dueDate < Date.now()
    ) {
      return "OVERDUE";
    }

    return "ACTIVE";
  }

  return "UNKNOWN";
}

export function getStatusLabel(
  status: RentalStatus | "UNKNOWN",
): string {
  switch (status) {
    case "PENDING_COLLECTION":
      return "Pending Collection";

    case "ACTIVE":
      return "Active";

    case "RETURNED":
      return "Returned";

    case "OVERDUE":
      return "Overdue";

    case "CANCELLED":
      return "Cancelled";

    default:
      return "Unknown";
  }
}

export function getStatusColor(
  status: RentalStatus | "UNKNOWN",
): string {
  switch (status) {
    case "PENDING_COLLECTION":
      return "bg-amber-50 text-amber-700";

    case "ACTIVE":
      return "bg-emerald-50 text-emerald-700";

    case "RETURNED":
      return "bg-blue-50 text-blue-700";

    case "OVERDUE":
      return "bg-red-50 text-red-600";

    case "CANCELLED":
      return "bg-slate-100 text-slate-600";

    default:
      return "bg-gray-100 text-gray-600";
  }
}

export function getPaymentMethodLabel(
  method?: string,
): string {
  switch (method) {
    case "MOCK_CARD":
      return "Credit / Debit Card (Mock)";

    case "CASH_ON_COLLECTION":
      return "Cash on Collection";

    default:
      return method
        ? method.replace(/_/g, " ")
        : "N/A";
  }
}

export function getPaymentStatusLabel(
  status?: string,
): string {
  switch (status) {
    case "PENDING":
      return "Pending";

    case "PAID":
      return "Paid";

    case "FAILED":
      return "Failed";

    case "REFUNDED":
      return "Refunded";

    case "PARTIALLY_REFUNDED":
      return "Partially Refunded";

    case "VOIDED":
      return "Voided";

    default:
      return status
        ? status.replace(/_/g, " ")
        : "N/A";
  }
}

export function formatCurrency(
  amount: number,
): string {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 2,
  }).format(amount / 100);
}

export function formatDate(
  value?: string | null,
): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Colombo",
  });
}

export function getRentalDateLabel(
  order: RentalOrder,
): string {
  if (order.status === "PENDING_COLLECTION") {
    return "Awaiting collection";
  }

  return formatDate(order.rentalDate);
}

export function getDueDateLabel(
  order: RentalOrder,
): string {
  if (order.status === "PENDING_COLLECTION") {
    return "Not assigned";
  }

  return formatDate(order.dueDate);
}