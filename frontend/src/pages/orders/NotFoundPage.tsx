import { Link } from "react-router-dom";

export const NotFoundPage = () => (
  <div className="py-16 text-center">
    <h1 className="text-4xl font-bold text-neutral-900">404</h1>
    <p className="mt-2 text-sm text-neutral-600">
      The page you are looking for does not exist.
    </p>
    <div className="mt-6">
      <Link
        to="/"
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
      >
        Return to Catalog
      </Link>
    </div>
  </div>
);
