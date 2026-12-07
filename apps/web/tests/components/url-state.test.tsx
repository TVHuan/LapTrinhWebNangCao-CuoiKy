import { it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MultiSelect } from '@/components/ui/multi-select';
import { Select } from '@/components/ui/select';
it('updates multi-select hidden fields after navigation/reset without losing edits on equal props', () => {
  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ];
  const view = render(<MultiSelect name="skills" values={['a']} options={options} />);
  view.rerender(<MultiSelect name="skills" values={['b']} options={options} />);
  expect(view.container.querySelector('input[type=hidden]')).toHaveValue('b');
  view.rerender(<MultiSelect name="skills" values={[]} options={options} />);
  expect(view.container.querySelectorAll('input[type=hidden]')).toHaveLength(0);
});
it('resets an uncontrolled select when the server URL default changes', () => {
  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ];
  const view = render(<Select name="sort" defaultValue="a" options={options} />);
  fireEvent.click(screen.getByRole('combobox'));
  fireEvent.click(screen.getByRole('option', { name: 'B' }));
  view.rerender(<Select name="sort" defaultValue="a" options={options} />);
  expect(view.container.querySelector('input[type=hidden]')).toHaveValue('b');
  view.rerender(<Select name="sort" defaultValue="" options={options} />);
  expect(view.container.querySelector('input[type=hidden]')).toHaveValue('');
});
