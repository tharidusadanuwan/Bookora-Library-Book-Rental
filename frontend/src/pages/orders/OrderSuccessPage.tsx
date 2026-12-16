import { Link, useParams } from "react-router-dom";

export const OrderSuccessPage = () => {
  const { id } = useParams();
  return (
    <div className="mx-auto max-w-md space-y-6 rounded-lg border border-neutral-200 bg-white p-8 text-center shadow-xs">
      <h1 className="text-2xl font-bold text-neutral-900">
        Order Confirmation
      </h1>
      <p className="text-sm text-neutral-600">
        Order{" "}
        <code className="px-1 rounded bg-neutral-100 font-mono">{id}</code> is
        pending backend confirmation. This page will display real order details
        once the API integration is complete.
      </p>
      <Link
        to="/"
        className="inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
      >
        Return to Catalog
      </Link>
    </div>
  );
};
