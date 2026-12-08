import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminCatalogsClient } from '@/features/admin/components/admin-catalogs-client';
import { saveCatalogAction, deleteCatalogAction } from '@/features/admin/catalog-actions';

vi.mock('@/features/admin/catalog-actions', () => ({
  saveCatalogAction: vi.fn(),
  deleteCatalogAction: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
const industry = {
  id: 'industry-a',
  key: 'it',
  nameVi: 'Công nghệ',
  nameEn: 'Technology',
  industryId: null,
};

describe('Admin catalogs', () => {
  beforeEach(() => vi.clearAllMocks());

  it('creates a child skill and displays the saved result immediately', async () => {
    const user = userEvent.setup();
    const skill = {
      id: 'skill-a',
      key: 'react',
      nameVi: 'React',
      nameEn: 'React',
      industryId: industry.id,
    };
    vi.mocked(saveCatalogAction).mockResolvedValue({ ok: true, data: skill });
    render(
      <AdminCatalogsClient
        locale="vi"
        initialData={{
          industries: [industry],
          positions: [],
          skills: [],
          locations: [],
          'work-modes': [],
        }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Kỹ năng (0)' }));
    expect(screen.getByRole('button', { name: 'Lưu danh mục' })).toBeDisabled();
    await user.type(screen.getByLabelText('Mã danh mục'), 'react');
    await user.type(screen.getByLabelText('Tên tiếng Việt'), 'React');
    await user.type(screen.getByLabelText('Tên tiếng Anh'), 'React');
    await user.click(screen.getAllByRole('combobox', { name: 'Lĩnh vực' })[1]);
    await user.click(screen.getByRole('option', { name: 'Công nghệ' }));
    await user.click(screen.getByRole('button', { name: 'Lưu danh mục' }));
    expect(saveCatalogAction).toHaveBeenCalledWith(
      'vi',
      'skills',
      { key: 'react', nameVi: 'React', nameEn: 'React', industryId: industry.id },
      undefined,
    );
    expect(screen.getByRole('cell', { name: 'React react' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Kỹ năng (1)' })).toBeVisible();
  });

  it('keeps in-use items and shows a useful deletion error', async () => {
    const user = userEvent.setup();
    vi.mocked(deleteCatalogAction).mockResolvedValue({
      ok: false,
      error: { statusCode: 409, code: 'CONFLICT', message: 'Conflict', details: null },
    });
    render(
      <AdminCatalogsClient
        locale="vi"
        initialData={{
          industries: [industry],
          positions: [],
          skills: [],
          locations: [],
          'work-modes': [],
        }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Xóa' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận xóa' }));
    expect(deleteCatalogAction).toHaveBeenCalledWith('vi', 'industries', industry.id);
    expect(screen.getByRole('alert')).toHaveTextContent('đang được sử dụng');
    expect(screen.getByRole('cell', { name: 'Công nghệ it' })).toBeVisible();
  });
});
