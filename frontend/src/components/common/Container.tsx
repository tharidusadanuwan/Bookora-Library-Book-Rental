import type { ReactNode, HTMLAttributes } from "react";

export const Container = ({
  children,
  className = "",
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) => (
  <div
    className={`
      mx-auto
      w-full
      max-w-[1440px]
      px-5
      sm:px-8
      lg:px-12
      ${className}
    `}
  >
    {children}
  </div>
);