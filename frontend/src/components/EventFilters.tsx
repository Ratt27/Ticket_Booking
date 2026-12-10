import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import type { EventSearchFilters } from '../types';
import { CATEGORY_OPTIONS } from '../utils/format';

interface EventFiltersProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onReset: () => void;
}

export function EventFilters({ filters, onChange, onReset }: EventFiltersProps) {
  const updateField = <K extends keyof EventSearchFilters>(
    key: K,
    value: EventSearchFilters[K]
  ) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <section
      aria-label="Search and filter events"
      className="rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] p-5 shadow-[0_4px_20px_rgba(31,29,26,0.06)]"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1D1A]">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E2DDD5] bg-[#FAF8F5] text-[#C85A32]">
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <span>Refine Programme</span>
        </div>

        <div className="flex items-center gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1F1D1A]">
            <input
              type="checkbox"
              checked={Boolean(filters.includePast)}
              onChange={(e) => updateField('includePast', e.target.checked)}
              className="h-4 w-4 rounded border-[#E2DDD5] bg-[#FAF8F5] text-[#C85A32] focus:ring-[#C85A32]"
            />
            <span>Show past events</span>
          </label>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#1F1D1A] transition-colors duration-150 hover:border-[#C85A32]/50 hover:text-[#A84724]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="search-q" className="mb-1 block text-xs font-medium text-[#6E685F]">
            Search Name or Code
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E685F]"
              strokeWidth={1.75}
            />
            <input
              id="search-q"
              type="text"
              placeholder="e.g. Jazz, Summit, CON-2026"
              value={filters.q ?? ''}
              onChange={(e) => updateField('q', e.target.value)}
              className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] py-2 pl-9 pr-3 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="search-venue" className="mb-1 block text-xs font-medium text-[#6E685F]">
            Venue
          </label>
          <input
            id="search-venue"
            type="text"
            placeholder="City or Hall"
            value={filters.venue ?? ''}
            onChange={(e) => updateField('venue', e.target.value)}
            className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
          />
        </div>

        <div>
          <label
            htmlFor="search-category"
            className="mb-1 block text-xs font-medium text-[#6E685F]"
          >
            Category
          </label>
          <select
            id="search-category"
            value={filters.category ?? ''}
            onChange={(e) => updateField('category', e.target.value)}
            className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-sm capitalize text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
          >
            <option value="">All Categories</option>
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="search-min-price"
              className="mb-1 block text-xs font-medium text-[#6E685F]"
            >
              Min Price
            </label>
            <input
              id="search-min-price"
              type="number"
              min="0"
              placeholder="0"
              value={filters.minPrice ?? ''}
              onChange={(e) => updateField('minPrice', e.target.value)}
              className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-2.5 py-2 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
            />
          </div>
          <div>
            <label
              htmlFor="search-max-price"
              className="mb-1 block text-xs font-medium text-[#6E685F]"
            >
              Max Price
            </label>
            <input
              id="search-max-price"
              type="number"
              min="0"
              placeholder="500"
              value={filters.maxPrice ?? ''}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-2.5 py-2 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="search-start-date"
              className="mb-1 block text-xs font-medium text-[#6E685F]"
            >
              From Date
            </label>
            <input
              id="search-start-date"
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) => updateField('startDate', e.target.value)}
              className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-2 py-2 text-xs text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
            />
          </div>
          <div>
            <label
              htmlFor="search-end-date"
              className="mb-1 block text-xs font-medium text-[#6E685F]"
            >
              To Date
            </label>
            <input
              id="search-end-date"
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) => updateField('endDate', e.target.value)}
              className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-2 py-2 text-xs text-[#1F1D1A] focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
