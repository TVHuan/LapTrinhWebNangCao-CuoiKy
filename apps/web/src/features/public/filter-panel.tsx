'use client';
import { useState } from 'react';
import { SlidersHorizontal, ChevronDown } from 'lucide-react';
export function FilterPanel({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <aside className="filter-panel">
      <h2 className="filter-desktop-title flex items-center gap-2">
        <SlidersHorizontal size={18} />
        {title}
      </h2>
      <button
        className="filter-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="job-search-filters"
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={18} />
        {title}
        <ChevronDown size={17} />
      </button>
      <div id="job-search-filters" className="filter-content" data-open={open}>
        {children}
      </div>
    </aside>
  );
}
