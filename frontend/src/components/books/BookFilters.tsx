import { BOOK_FORMATS, DEFAULT_BOOK_FILTERS, type BookFilterValues } from "../../types/book.types";
import type { Category } from "../../types/category.types";
interface Props { filters: BookFilterValues; onChange: (filters: BookFilterValues) => void; categories: Category[]; }
export const BookFilters = ({ filters, onChange, categories }: Props) => {
  const optionClass = "flex cursor-pointer items-center gap-2 text-sm text-[#0e4b53]";
  return <aside className="space-y-6 rounded-xl border border-[#c4d7d1] bg-white p-5">
    <div className="flex items-center justify-between"><h2 className="font-bold text-[#0e4b53]">Filters</h2><button type="button" className="text-xs text-[#0f6e6a] hover:underline" onClick={() => onChange({...DEFAULT_BOOK_FILTERS})}>Reset</button></div>
    <fieldset className="space-y-3"><legend className="mb-3 text-sm font-bold text-[#0e4b53]">Categories</legend>
      <label className={optionClass}><input type="radio" name="category" checked={!filters.category} onChange={() => onChange({...filters, category: ""})} className="accent-[#0f6e6a]"/>All Categories</label>
      {categories.map(c => <label key={c._id} className={optionClass}><input type="radio" name="category" checked={filters.category === c.name} onChange={() => onChange({...filters, category: c.name})} className="accent-[#0f6e6a]"/>{c.name}</label>)}
    </fieldset>
    <fieldset className="space-y-3 border-t border-[#c4d7d1] pt-4"><legend className="text-sm font-bold text-[#0e4b53]">Book Format</legend>
      <label className={optionClass}><input type="radio" name="format" checked={!filters.format} onChange={() => onChange({...filters, format: ""})} className="accent-[#0f6e6a]"/>All Formats</label>
      {BOOK_FORMATS.map(format => <label key={format} className={optionClass}><input type="radio" name="format" checked={filters.format === format} onChange={() => onChange({...filters, format})} className="accent-[#0f6e6a]"/>{format}</label>)}
    </fieldset>
    <fieldset className="space-y-3 border-t border-[#c4d7d1] pt-4"><legend className="text-sm font-bold text-[#0e4b53]">Availability</legend>
      <label className={optionClass}><input type="radio" name="availability" checked={filters.availability === "all"} onChange={() => onChange({...filters, availability: "all"})} className="accent-[#0f6e6a]"/>All Books</label>
      <label className={optionClass}><input type="radio" name="availability" checked={filters.availability === "available"} onChange={() => onChange({...filters, availability: "available"})} className="accent-[#0f6e6a]"/>Available Only</label>
    </fieldset>
  </aside>;
};
