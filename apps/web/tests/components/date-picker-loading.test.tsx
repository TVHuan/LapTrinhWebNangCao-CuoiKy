import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

const loaded = vi.hoisted(() => vi.fn());
vi.mock('@/components/ui/calendar', () => {
  loaded();
  return {
    Calendar: ({ onSelect }: { onSelect: (date: Date) => void }) => (
      <button onClick={() => onSelect(new Date(2030, 0, 2))}>Select test date</button>
    ),
  };
});
import { DatePicker } from '@/components/ui/date-picker';

it('loads calendar code on opening and preserves local-date selection and closing', async () => {
  const change = vi.fn();
  render(<DatePicker label="Date" locale="en" onChange={change} />);
  expect(loaded).not.toHaveBeenCalled();
  const trigger = screen.getByRole('button', { name: 'Date' });
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole('button', { name: 'Select test date' }));
  expect(loaded).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith('2030-01-02');
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});
