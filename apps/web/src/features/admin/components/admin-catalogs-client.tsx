'use client';

import {
  AlertCircle,
  Briefcase,
  Check,
  Cpu,
  FolderKanban,
  Laptop,
  Layers,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

import { deleteCatalogAction, saveCatalogAction } from '../catalog-actions';

import type { AdminCatalogItem, CatalogInput, CatalogKind, Locale } from '@ltwnc/shared';
import type { LucideIcon } from 'lucide-react';

const EMPTY: CatalogInput = { key: '', nameVi: '', nameEn: '', industryId: null };

const KIND_ICONS: Record<CatalogKind, LucideIcon> = {
  industries: Layers,
  positions: Briefcase,
  skills: Cpu,
  locations: MapPin,
  'work-modes': Laptop,
};

export function AdminCatalogsClient({
  locale,
  initialData,
}: {
  locale: Locale;
  initialData: Record<CatalogKind, AdminCatalogItem[]>;
}) {
  const vi = locale === 'vi';
  const [data, setData] = useState(initialData);
  const [kind, setKind] = useState<CatalogKind>('industries');
  const [search, setSearch] = useState('');
  const [parent, setParent] = useState('');
  const [editing, setEditing] = useState<string>();
  const [form, setForm] = useState<CatalogInput>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<AdminCatalogItem>();

  const labels: Record<CatalogKind, string> = {
    industries: vi ? 'Lĩnh vực' : 'Industries',
    positions: vi ? 'Vị trí công việc' : 'Job positions',
    skills: vi ? 'Kỹ năng' : 'Skills',
    locations: vi ? 'Địa điểm' : 'Locations',
    'work-modes': vi ? 'Hình thức làm việc' : 'Work modes',
  };

  const hasIndustry = kind === 'skills' || kind === 'positions';
  const name = (item: AdminCatalogItem) => (vi ? item.nameVi : item.nameEn);
  const currentList = data[kind] ?? [];
  const totalCount = (Object.keys(labels) as CatalogKind[]).reduce(
    (sum, key) => sum + (data[key]?.length ?? 0),
    0,
  );

  const rows = currentList.filter(
    (item) =>
      (!parent || !hasIndustry || item.industryId === parent) &&
      `${item.nameVi} ${item.nameEn} ${item.key}`
        .toLocaleLowerCase()
        .includes(search.toLocaleLowerCase()),
  );

  function reset() {
    setEditing(undefined);
    setForm(EMPTY);
    setError('');
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await saveCatalogAction(locale, kind, form, editing);
      if (!result.ok || !result.data) {
        setError(
          result.error?.statusCode === 409
            ? vi
              ? 'Mã danh mục đã tồn tại.'
              : 'This code already exists.'
            : (result.error?.message ?? 'Error'),
        );
        return;
      }
      const item = result.data;
      setData((current) => ({
        ...current,
        [kind]: [...(current[kind] ?? []).filter((row) => row.id !== item.id), item].sort((a, b) =>
          name(a).localeCompare(name(b), locale),
        ),
      }));
      reset();
      toast.success(vi ? 'Đã lưu danh mục' : 'Catalog saved');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError('');
    try {
      const result = await deleteCatalogAction(locale, kind, deleting.id);
      if (!result.ok) {
        setError(
          result.error?.statusCode === 409
            ? vi
              ? 'Danh mục đang được sử dụng hoặc còn kỹ năng con. Hãy chuyển dữ liệu liên quan trước khi xóa.'
              : 'This item is in use or has child skills. Reassign related data before deleting.'
            : (result.error?.message ?? 'Error'),
        );
        return;
      }
      setData((current) => ({
        ...current,
        [kind]: (current[kind] ?? []).filter((item) => item.id !== deleting.id),
      }));
      if (editing === deleting.id) reset();
      setDeleting(undefined);
      toast.success(vi ? 'Đã xóa danh mục' : 'Catalog deleted');
    } finally {
      setBusy(false);
    }
  }

  const ActiveIcon = KIND_ICONS[kind];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ecf3ef] text-[#0f5d4e]">
            <FolderKanban className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#172c29]">
                {vi ? 'Quản lý danh mục' : 'Manage catalogs'}
              </h1>
              <Badge tone="info">
                {totalCount} {vi ? 'mục' : 'items'}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-[#546b61]">
              {vi
                ? 'Danh mục dùng chung cho bộ lọc, hồ sơ và tin tuyển dụng. Mỗi kỹ năng thuộc một lĩnh vực.'
                : 'Shared catalogs for search, profiles and job posts. Each skill belongs to an industry.'}
            </p>
          </div>
        </div>
      </div>

      <div
        role="tablist"
        aria-label={vi ? 'Loại danh mục' : 'Catalog type'}
        className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[#e1e9e5] bg-[#f7faf8] p-1.5"
      >
        {(Object.keys(labels) as CatalogKind[]).map((key) => {
          const Icon = KIND_ICONS[key];
          const active = kind === key;
          const count = data[key]?.length ?? 0;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={busy}
              onClick={() => {
                setKind(key);
                setSearch('');
                setParent('');
                setDeleting(undefined);
                reset();
              }}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition',
                'focus-visible:ring-2 focus-visible:ring-[#2f8a74] focus-visible:outline-none',
                active
                  ? 'bg-[#0f5d4e] text-white shadow-xs'
                  : 'text-[#52675c] hover:bg-white hover:text-[#172c29]',
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{labels[key]}</span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
                  active ? 'bg-white/20 text-white' : 'bg-[#ecf3ef] text-[#0f5d4e]',
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label={vi ? 'Đóng thông báo' : 'Dismiss'}
            className="rounded-md p-0.5 text-red-500 transition hover:bg-red-100 hover:text-red-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-[#e1e9e5] bg-white shadow-xs">
          <div className="space-y-3 border-b border-[#e1e9e5] bg-[#fafaf7] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ActiveIcon className="h-4 w-4 text-[#0f5d4e]" />
                <h2 className="text-base font-semibold text-[#172c29]">{labels[kind]}</h2>
              </div>
              <span className="rounded-full bg-[#f3f6f4] px-2.5 py-0.5 text-xs font-medium text-[#546b61]">
                {rows.length} / {currentList.length} {vi ? 'mục' : 'items'}
              </span>
            </div>

            <div className={cn('grid gap-3', hasIndustry ? 'sm:grid-cols-2' : 'grid-cols-1')}>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#62736f]" />
                <Input
                  aria-label={vi ? 'Tìm danh mục' : 'Search catalogs'}
                  placeholder={
                    vi ? 'Tìm theo tên hoặc mã danh mục...' : 'Search by name or code...'
                  }
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-8"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label={vi ? 'Xóa từ khóa' : 'Clear search'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#62736f] hover:bg-[#f2f6f2] hover:text-[#172c29]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {hasIndustry && (
                <Select
                  aria-label={labels.industries}
                  placeholder={vi ? 'Tất cả lĩnh vực' : 'All industries'}
                  value={parent}
                  onValueChange={setParent}
                  options={(data.industries ?? []).map((item) => ({
                    value: item.id,
                    label: name(item),
                  }))}
                />
              )}
            </div>
          </div>

          {rows.length > 0 ? (
            <div className="max-h-[620px] overflow-auto">
              <table className="w-full border-collapse text-left text-sm text-[#172c29]">
                <thead className="sticky top-0 z-10 bg-[#f2f6f2] text-xs font-semibold uppercase tracking-wider text-[#52675c]">
                  <tr className="border-b border-[#e1e9e5]">
                    <th scope="col" className="px-4 py-3">
                      {vi ? 'Danh mục' : 'Catalog'}
                    </th>
                    {hasIndustry && (
                      <th scope="col" className="px-4 py-3">
                        {labels.industries}
                      </th>
                    )}
                    <th scope="col" className="px-4 py-3 text-right">
                      {vi ? 'Thao tác' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e1e9e5]">
                  {rows.map((item) => {
                    const isEditing = editing === item.id;
                    const industryName = (data.industries ?? []).find(
                      (industry) => industry.id === item.industryId,
                    )?.[vi ? 'nameVi' : 'nameEn'];
                    return (
                      <tr
                        key={item.id}
                        className={cn(
                          'transition-colors',
                          isEditing ? 'bg-[#ecf3ef]/70' : 'hover:bg-[#fafaf7]',
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#172c29]">{name(item)}</span>
                              {isEditing && (
                                <Badge tone="info">{vi ? 'Đang sửa' : 'Editing'}</Badge>
                              )}
                            </div>
                            <span className="w-fit rounded-md bg-[#f3f6f4] px-2 py-0.5 font-mono text-xs text-[#546b61]">
                              {item.key}
                            </span>
                          </div>
                        </td>
                        {hasIndustry && (
                          <td className="px-4 py-3">
                            {industryName ? (
                              <Badge tone="neutral">{industryName}</Badge>
                            ) : (
                              <span className="text-xs text-[#62736f]">—</span>
                            )}
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                setEditing(item.id);
                                setForm({
                                  key: item.key,
                                  nameVi: item.nameVi,
                                  nameEn: item.nameEn,
                                  industryId: item.industryId,
                                });
                                setDeleting(undefined);
                                setError('');
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              {vi ? 'Sửa' : 'Edit'}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              className="border-red-200 !text-red-700 hover:border-red-300 hover:bg-red-50 hover:!text-red-800"
                              onClick={() => {
                                setDeleting(item);
                                setError('');
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              {vi ? 'Xóa' : 'Delete'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6">
              <EmptyState
                title={vi ? 'Không có danh mục phù hợp' : 'No matching items'}
                description={
                  vi
                    ? 'Thử đổi từ khóa tìm kiếm hoặc chọn lĩnh vực khác.'
                    : 'Try adjusting your search query or industry filter.'
                }
                action={
                  (search || parent) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearch('');
                        setParent('');
                      }}
                    >
                      {vi ? 'Đặt lại bộ lọc' : 'Reset filters'}
                    </Button>
                  )
                }
              />
            </div>
          )}
        </section>

        <form
          onSubmit={save}
          className="overflow-hidden rounded-2xl border border-[#e1e9e5] bg-white shadow-xs xl:sticky xl:top-6"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#e1e9e5] bg-[#fafaf7] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ecf3ef] text-[#0f5d4e]">
                {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#172c29]">
                  {editing
                    ? vi
                      ? 'Sửa danh mục'
                      : 'Edit item'
                    : vi
                      ? 'Thêm danh mục'
                      : 'Add item'}
                </h2>
                <p className="text-xs text-[#546b61]">{labels[kind]}</p>
              </div>
            </div>
            {editing && <Badge tone="info">{vi ? 'Chỉnh sửa' : 'Editing'}</Badge>}
          </div>

          <div className="space-y-4 p-5">
            <Input
              label={vi ? 'Mã danh mục' : 'Code'}
              required
              maxLength={40}
              disabled={!!editing || busy}
              value={form.key}
              placeholder={kind === 'work-modes' ? 'FLEXIBLE' : 'software-engineering'}
              pattern={kind === 'work-modes' ? '[A-Z0-9]+(_[A-Z0-9]+)*' : '[a-z0-9]+(-[a-z0-9]+)*'}
              hint={
                kind === 'work-modes'
                  ? vi
                    ? 'Chữ hoa, nối bằng dấu gạch dưới. Ví dụ: FLEXIBLE'
                    : 'Uppercase with underscores. Example: FLEXIBLE'
                  : vi
                    ? 'Chữ thường không dấu, nối bằng dấu gạch ngang.'
                    : 'Lowercase letters and numbers separated by hyphens.'
              }
              onChange={(e) => setForm({ ...form, key: e.target.value })}
            />
            <Input
              label={vi ? 'Tên tiếng Việt' : 'Vietnamese name'}
              required
              maxLength={100}
              disabled={busy}
              value={form.nameVi}
              onChange={(e) => setForm({ ...form, nameVi: e.target.value })}
            />
            <Input
              label={vi ? 'Tên tiếng Anh' : 'English name'}
              required
              maxLength={100}
              disabled={busy}
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
            />
            {hasIndustry && (
              <Select
                label={
                  kind === 'positions'
                    ? `${labels.industries} (${vi ? 'không bắt buộc' : 'optional'})`
                    : labels.industries
                }
                required={kind === 'skills'}
                disabled={busy}
                value={form.industryId ?? ''}
                placeholder={vi ? 'Chọn lĩnh vực' : 'Choose industry'}
                onValueChange={(value) => setForm({ ...form, industryId: value || null })}
                options={(data.industries ?? []).map((item) => ({
                  value: item.id,
                  label: name(item),
                }))}
              />
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                type="submit"
                loading={busy}
                disabled={busy || (kind === 'skills' && !form.industryId)}
                className="flex-1"
              >
                <Check className="h-4 w-4" />
                {editing ? (vi ? 'Cập nhật' : 'Update item') : vi ? 'Lưu danh mục' : 'Save item'}
              </Button>
              {editing && (
                <Button type="button" variant="outline" disabled={busy} onClick={reset}>
                  {vi ? 'Hủy' : 'Cancel'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={vi ? 'Xác nhận xóa danh mục' : 'Confirm catalog deletion'}
        description={
          deleting && (
            <span>
              {vi ? 'Bạn có chắc muốn xóa danh mục ' : 'Are you sure you want to delete '}
              <strong className="text-[#172c29]">{name(deleting)}</strong>{' '}
              <span className="rounded bg-[#f3f6f4] px-1.5 py-0.5 font-mono text-xs text-[#546b61]">
                {deleting.key}
              </span>
              ?
            </span>
          )
        }
        confirmLabel={vi ? 'Xác nhận xóa' : 'Confirm delete'}
        cancelLabel={vi ? 'Hủy' : 'Cancel'}
        destructive
        loading={busy}
        onCancel={() => {
          setDeleting(undefined);
          setError('');
        }}
        onConfirm={remove}
      />
    </div>
  );
}
