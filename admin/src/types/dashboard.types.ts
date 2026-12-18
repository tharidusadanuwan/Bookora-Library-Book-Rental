
export interface DashboardStats {
  totalBooks: number;
  totalCategories: number;
  totalCustomers: number;
  totalRentalOrders: number;

  totalInventoryCopies: number;
  availableInventoryCopies: number;

  inventory: {
    hardcover: number;
    paperback: number;
    ebook: number;
  };

  recentRentalOrders?: Array<{
    _id: string;
    bookId: string;
    title: string;
    userId: string;
    userName: string;
    format: string;
    rentalDate: string | Date;
    dueDate?: string | Date | null;
    status: string;
    totalFee: number;
  }>;
}
