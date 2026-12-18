import { Construction } from "lucide-react";

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export default function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-[#0e4b53]">
          {title}
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          {description}
        </p>
      </div>

      <div className="flex min-h-100 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center">

        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf2f2] text-[#0f6e6a]">
          <Construction size={30} />
        </div>

        <h2 className="text-xl font-semibold text-[#0e4b53]">
          Under Development
        </h2>

        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-500">
          This management module will be implemented
          in the upcoming development phase.
        </p>

      </div>

    </div>
  );
}