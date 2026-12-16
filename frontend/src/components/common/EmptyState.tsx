import type { ReactNode } from "react";

export const EmptyState = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) => (
  <div className="rounded-lg border border-dashed border-neutral-300 bg-white px-6 py-12 text-center">
    <h2 className="text-lg font-semibold text-neutral-800">{title}</h2>
    {description && (
      <p className="mt-2 text-sm text-neutral-600">{description}</p>
    )}
    {children && <div className="mt-4">{children}</div>}
  </div>
);
