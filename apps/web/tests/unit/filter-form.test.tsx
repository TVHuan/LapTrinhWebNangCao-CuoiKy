import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

import { FilterForm } from '@/components/ui/filter-form';

describe('FilterForm', () => {
  beforeEach(() => push.mockReset());

  it('drops empty params from the URL on submit', () => {
    render(
      <FilterForm action="/vi/jobs">
        <input name="q" defaultValue=" react " />
        <input type="hidden" name="positionId" value="" />
        <input type="hidden" name="locationId" value="" />
        <button type="submit">Lọc</button>
      </FilterForm>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lọc' }));
    expect(push).toHaveBeenCalledWith('/vi/jobs?q=react', { scroll: false });
  });

  it('goes to the bare path when every field is empty', () => {
    render(
      <FilterForm action="/vi/jobs">
        <input type="hidden" name="workMode" value="" />
        <button type="submit">Lọc</button>
      </FilterForm>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lọc' }));
    expect(push).toHaveBeenCalledWith('/vi/jobs', { scroll: false });
  });

  it('applies right away when a checkbox changes', async () => {
    vi.useFakeTimers();
    render(
      <FilterForm action="/vi/jobs">
        <input type="checkbox" name="isPaid" value="true" aria-label="Có lương" />
      </FilterForm>,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Có lương' }));
    vi.runAllTimers();
    vi.useRealTimers();
    expect(push).toHaveBeenCalledWith('/vi/jobs?isPaid=true', { scroll: false });
  });
});
