import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/server', () => ({ apiPage: vi.fn() }));
vi.mock('@/lib/api/meta', () => ({ getMeta: vi.fn() }));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
}));
import Jobs from '@/app/[locale]/(public)/jobs/page';
import { apiPage } from '@/lib/api/server';
import { getMeta } from '@/lib/api/meta';
import type { SearchQuery } from '@/features/public/query';

const skillA = '11111111-1111-4111-8111-111111111111';
const skillB = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(apiPage).mockResolvedValue({
    data: [],
    meta: { page: 1, limit: 12, total: 24, totalPages: 2 },
  });
  vi.mocked(getMeta).mockResolvedValue({
    skills: [skillA, skillB].map((id, index) => ({
      id,
      slug: `skill-${index}`,
      name: `Skill ${index}`,
      industryId: skillA,
    })),
    industries: [],
    locations: [],
    workModes: [],
    positions: [],
  });
});

describe('job search query normalization', () => {
  it.each<SearchQuery>([
    { 'skills[]': [skillA, skillB] },
    { skills: `${skillA},${skillB}` },
    { skills: [skillA, skillB] },
  ])(
    'preserves skills in the API request, controls and pagination for %j',
    async (searchParams) => {
      const { container } = render(
        await Jobs({
          params: Promise.resolve({ locale: 'vi' }),
          searchParams: Promise.resolve(searchParams),
        }),
      );
      const path = vi.mocked(apiPage).mock.calls[0]![0];
      const forwarded = new URL(path, 'http://test.local').searchParams;
      expect(forwarded.getAll('skills')).toEqual([skillA, skillB]);
      expect(forwarded.get('limit')).toBe('12');
      expect(
        [...container.querySelectorAll<HTMLInputElement>('input[name="skills"]')].map(
          (input) => input.value,
        ),
      ).toEqual([skillA, skillB]);
      const next = screen.getByRole('link', { name: /Tiếp|Next/i });
      const pagination = new URL(next.getAttribute('href')!, 'http://test.local').searchParams;
      expect(pagination.getAll('skills')).toEqual([skillA, skillB]);
      expect(pagination.has('skills[]')).toBe(false);
    },
  );

  it('rejects invalid skills instead of silently sending an unfiltered request', async () => {
    render(
      await Jobs({
        params: Promise.resolve({ locale: 'vi' }),
        searchParams: Promise.resolve({ 'skills[]': 'bad-id' }),
      }),
    );
    expect(apiPage).not.toHaveBeenCalled();
    expect(screen.getByText('Bộ lọc không hợp lệ. Vui lòng xóa và chọn lại.')).toBeInTheDocument();
  });
});
