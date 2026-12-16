import { Link } from "react-router-dom";
import { EmptyState } from "../../components/common/EmptyState";

export const CartPage = () => (
  <div className="space-y-6">
    <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
      Rental Cart
    </h1>
    <EmptyState
      title="Your cart is empty"
      description="Explore our catalog and add books to your rental cart."
    >
      <Link
        to="/"
        className="inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
      >
        Browse Books
      </Link>
    </EmptyState>
  </div>
);
