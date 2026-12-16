export const BookCatalogPage = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
        Book Catalog
      </h1>
      <p className="text-sm text-neutral-600">
        Browse and search available books for rental.
      </p>
    </div>
    <div className="grid gap-4 sm:grid-cols-5">
      <input
        placeholder="Search title, author, description…"
        className="sm:col-span-2"
        disabled
      />
      <select disabled aria-label="Category filter">
        <option>All Categories</option>
      </select>
      <select disabled aria-label="Format filter">
        <option>All Formats</option>
      </select>
      <select disabled aria-label="Availability filter">
        <option>All</option>
        <option>Available</option>
      </select>
    </div>
    <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
      Book listings will appear here once the backend API is connected.
    </div>
  </div>
);
