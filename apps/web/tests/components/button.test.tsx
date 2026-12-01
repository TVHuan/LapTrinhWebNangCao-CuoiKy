import { describe, it, expect, vi } from 'vitest';

import { render, screen, fireEvent } from '@testing-library/react';

import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('should render text', () => {
    render(<Button>Submit</Button>);

    expect(screen.getByText('Submit')).toBeInTheDocument();
  });

  it('should call onClick', () => {
    const handleClick = vi.fn();

    render(<Button onClick={handleClick}>Click</Button>);

    fireEvent.click(screen.getByText('Click'));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('should support disabled', () => {
    render(<Button disabled>Disabled</Button>);

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('should render danger variant', () => {
    render(<Button variant="danger">Delete</Button>);

    expect(screen.getByRole('button')).toHaveClass('bg-red-600');
  });
});
