export const LoadingSpinner = ({ label = "Loading…" }: { label?: string }) => (
  <div
    role="status"
    className="flex items-center gap-3 py-10 text-sm text-neutral-600"
  >
    <span
      aria-hidden="true"
      className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-primary"
    />
    {label}
  </div>
);
