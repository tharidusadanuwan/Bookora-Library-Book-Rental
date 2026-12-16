import { useParams, Link } from "react-router-dom";

export const BookDetailsPage = () => {
  const { id } = useParams();
  return (
    <div className="space-y-6">
      <Link to="/" className="text-sm font-medium text-primary hover:underline">
        ← Back to Catalog
      </Link>
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-neutral-900">
          Book Details (ID: {id})
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Book details, availability per format, and rental actions will appear
          here.
        </p>
      </div>
    </div>
  );
};
