import { describe, expect, it, vi } from 'vitest';

import { fireEvent, render, screen } from '@testing-library/react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { FileUpload } from '@/components/ui/file-upload';
import { Modal } from '@/components/ui/modal';
import { Pagination } from '@/components/ui/pagination';
import { StatusBadge } from '@/components/ui/status-badge';
import { Stepper } from '@/components/ui/stepper';

describe('UI primitives (T01)', () => {
  it('Modal opens via Trigger, links aria-labelledby, and closes on Escape', () => {
    render(
      <Modal.Root>
        <Modal.Trigger>
          <button type="button">Open Modal</button>
        </Modal.Trigger>
        <Modal.Content>
          <Modal.Title>Dialog Heading</Modal.Title>
          <Modal.Close>Close</Modal.Close>
        </Modal.Content>
      </Modal.Root>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Open Modal'));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const title = screen.getByText('Dialog Heading');
    expect(dialog).toHaveAttribute('aria-labelledby', title.id);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ConfirmDialog calls onConfirm and onCancel', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Delete item"
        description="Are you sure?"
        confirmLabel="Confirm"
        cancelLabel="Cancel"
        destructive
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    fireEvent.click(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Confirm'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('Pagination disables bounds and navigates pages', () => {
    const onPageChange = vi.fn();
    render(<Pagination page={1} limit={20} totalPages={3} onPageChange={onPageChange} />);

    expect(screen.getByText('Previous')).toBeDisabled();
    expect(screen.getByText('Page 1 / 3')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Next'));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('FileUpload validates file type and size before calling onSelect', () => {
    const onSelect = vi.fn();
    render(
      <FileUpload
        label="Upload PDF"
        accept=".pdf,application/pdf"
        maxSizeBytes={100}
        messages={{ tooLarge: 'Too large', wrongType: 'Wrong type' }}
        onSelect={onSelect}
      />,
    );

    const input = screen.getByLabelText('Upload PDF') as HTMLInputElement;
    const badFile = new File(['hello'], 'image.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [badFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Wrong type');
    expect(onSelect).not.toHaveBeenCalled();

    const bigPdf = new File([new Uint8Array(200)], 'cv.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [bigPdf] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Too large');
    expect(onSelect).not.toHaveBeenCalled();

    const okPdf = new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [okPdf] } });
    expect(onSelect).toHaveBeenCalledWith(okPdf);
  });

  it('StatusBadge, Stepper, and DataTable render states correctly', () => {
    const { rerender } = render(<StatusBadge status="APPROVED" label="Approved" />);
    expect(screen.getByText('Approved')).toHaveAttribute('data-status', 'APPROVED');

    rerender(
      <Stepper
        steps={[
          { id: '1', label: 'Basic' },
          { id: '2', label: 'Edu' },
        ]}
        currentIndex={1}
      />,
    );
    expect(screen.getByText('Edu').closest('li')).toHaveAttribute('aria-current', 'step');

    rerender(
      <DataTable
        columns={[
          { key: 'name', header: 'Name', render: (r: { id: string; name: string }) => r.name },
        ]}
        rows={[]}
        getRowKey={(r) => r.id}
        emptyTitle="No rows"
      />,
    );
    expect(screen.getByText('No rows')).toBeInTheDocument();
  });
});
