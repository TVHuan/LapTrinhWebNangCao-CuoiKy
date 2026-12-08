import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { JobCard } from '@/features/public/components';
import { job } from '../platform/fixtures';

vi.mock('@/features/candidate/actions', () => ({
  candidateAction: vi.fn().mockResolvedValue({ success: 'OK' }),
}));

describe('JobCard heart button & hover quick preview', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/saved-jobs/ids')) {
        return Promise.resolve(
          new Response(JSON.stringify({ role: 'CANDIDATE', ids: [] }), { status: 200 }),
        );
      }
      if (url.includes('/preview')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              descriptionHtml: '<p>Tham gia phát triển sản phẩm web với Next.js.</p>',
              description: 'Tham gia phát triển sản phẩm web với Next.js.',
              requirementsHtml: null,
              quantity: 2,
              address: 'Hà Nội',
              expiresAt: job.expiresAt,
              isAcceptingApplications: true,
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(new Response('{}', { status: 404 }));
    }) as typeof fetch;
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
  });

  it('renders circular heart save button and shows compact hover popup with Apply & View details', async () => {
    render(
      <JobCard
        job={{ ...job, expiresAt: job.expiresAt ?? '2027-01-01T00:00:00.000Z' }}
        locale="vi"
      />,
    );

    // Circular heart button replaces the old open-arrow link
    const heartBtn = screen.getByRole('button', { name: 'Lưu tin' });
    expect(heartBtn).toBeInTheDocument();
    expect(heartBtn).toHaveAttribute('aria-pressed', 'false');

    // Hover job title to open compact preview popup
    const titleHeading = screen.getByRole('heading', { name: job.title });
    fireEvent.mouseEnter(titleHeading.closest('div')!);

    const dialog = await screen.findByRole('dialog', { name: job.title });
    expect(dialog).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Tham gia phát triển sản phẩm web với Next.js.')).toBeInTheDocument();
    });

    const applyLink = screen.getByRole('link', { name: 'Ứng tuyển' });
    expect(applyLink).toHaveAttribute('href', `/${job.locale}/jobs/${job.slug}?apply=1`);

    const detailLink = screen.getByRole('link', { name: 'Xem chi tiết' });
    expect(detailLink).toHaveAttribute('href', `/${job.locale}/jobs/${job.slug}`);
  });
});
