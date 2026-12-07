'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

import type { SelectOption } from '@/components/ui/select';
import type { FormEvent } from 'react';

export interface FilterSelectConfig {
  key: string;
  label: string;
  placeholder: string;
  options: ReadonlyArray<SelectOption>;
}

export interface FilterBarProps {
  searchPlaceholder?: string;
  searchLabel?: string;
  submitLabel?: string;
  resetLabel?: string;
  selects?: ReadonlyArray<FilterSelectConfig>;
}

export function FilterBar({
  searchPlaceholder = 'Search...',
  searchLabel,
  submitLabel = 'Filter',
  resetLabel = 'Reset',
  selects = [],
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [isNavigating, startTransition] = useTransition();

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === '') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    updateParams({ q: query.trim() || null });
  }

  function handleReset() {
    setQuery('');
    startTransition(() => router.push(pathname));
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-3 rounded-xl border border-[#e1e9e5] bg-white p-4"
    >
      <div className="min-w-[200px] flex-1">
        <Input
          label={searchLabel}
          placeholder={searchPlaceholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {selects.map((select) => (
        <div key={select.key} className="min-w-[160px]">
          <Select
            label={select.label}
            placeholder={select.placeholder}
            options={select.options}
            value={searchParams.get(select.key) ?? ''}
            onValueChange={(value) => updateParams({ [select.key]: value || null })}
          />
        </div>
      ))}

      <div className="flex gap-2">
        <Button type="submit" size="md" loading={isNavigating}>
          {submitLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={handleReset}
          loading={isNavigating}
        >
          {resetLabel}
        </Button>
      </div>
    </form>
  );
}
