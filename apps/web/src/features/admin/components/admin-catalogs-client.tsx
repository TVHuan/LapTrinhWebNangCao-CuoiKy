'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { AdminCatalogItem, CatalogInput, CatalogKind, Locale } from '@ltwnc/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { saveCatalogAction, deleteCatalogAction } from '../catalog-actions';

const EMPTY: CatalogInput = { key: '', nameVi: '', nameEn: '', industryId: null };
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
  const rows = data[kind].filter(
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
        [kind]: [...current[kind].filter((row) => row.id !== item.id), item].sort((a, b) =>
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
        [kind]: current[kind].filter((item) => item.id !== deleting.id),
      }));
      if (editing === deleting.id) reset();
      setDeleting(undefined);
      toast.success(vi ? 'Đã xóa danh mục' : 'Catalog deleted');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <div>
        <h1>{vi ? 'Quản lý danh mục' : 'Manage catalogs'}</h1>
        <p>
          {vi
            ? 'Danh mục dùng chung cho bộ lọc, hồ sơ và tin tuyển dụng. Mỗi kỹ năng thuộc một lĩnh vực.'
            : 'Shared catalogs for search, profiles and job posts. Each skill belongs to an industry.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2" aria-label={vi ? 'Loại danh mục' : 'Catalog type'}>
        {(Object.keys(labels) as CatalogKind[]).map((key) => (
          <Button
            key={key}
            variant={kind === key ? 'primary' : 'outline'}
            disabled={busy}
            onClick={() => {
              setKind(key);
              setSearch('');
              setParent('');
              setDeleting(undefined);
              reset();
            }}
          >
            {labels[key]} ({data[key].length})
          </Button>
        ))}
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {deleting && (
        <div
          role="alertdialog"
          aria-label={vi ? 'Xác nhận xóa danh mục' : 'Confirm catalog deletion'}
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3"
        >
          <p>
            {vi ? 'Xóa danh mục' : 'Delete'} <strong>{name(deleting)}</strong>?
          </p>
          <div className="flex gap-2">
            <Button variant="danger" disabled={busy} onClick={remove}>
              {vi ? 'Xác nhận xóa' : 'Confirm delete'}
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                setDeleting(undefined);
                setError('');
              }}
            >
              {vi ? 'Hủy' : 'Cancel'}
            </Button>
          </div>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <Input
            label={vi ? 'Tìm danh mục' : 'Search catalogs'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {hasIndustry && (
            <Select
              label={labels.industries}
              placeholder={vi ? 'Tất cả lĩnh vực' : 'All industries'}
              value={parent}
              onValueChange={setParent}
              options={data.industries.map((item) => ({ value: item.id, label: name(item) }))}
            />
          )}
          <p className="text-sm text-slate-500">
            {rows.length} {vi ? 'danh mục' : 'items'}
          </p>
          <div className="max-h-[620px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-2">{vi ? 'Danh mục' : 'Catalog'}</th>
                  {hasIndustry && <th className="p-2">{labels.industries}</th>}
                  <th className="p-2">{vi ? 'Thao tác' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="p-2">
                      <strong className="font-semibold">{name(item)}</strong>
                      <div className="text-xs text-slate-500">{item.key}</div>
                    </td>
                    {hasIndustry && (
                      <td className="p-2">
                        {data.industries.find((industry) => industry.id === item.industryId)?.[
                          vi ? 'nameVi' : 'nameEn'
                        ] ?? '—'}
                      </td>
                    )}
                    <td className="p-2">
                      <div className="flex gap-2">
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
                          {vi ? 'Sửa' : 'Edit'}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => {
                            setDeleting(item);
                            setError('');
                          }}
                        >
                          {vi ? 'Xóa' : 'Delete'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-slate-500">
                      {vi ? 'Không có danh mục phù hợp.' : 'No matching items.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        <form
          onSubmit={save}
          className="h-fit rounded-xl border border-slate-200 bg-white p-4 space-y-4"
        >
          <h2 className="text-lg">
            {editing ? (vi ? 'Sửa danh mục' : 'Edit item') : vi ? 'Thêm danh mục' : 'Add item'}
          </h2>
          <Input
            label={vi ? 'Mã danh mục' : 'Code'}
            required
            maxLength={40}
            disabled={!!editing || busy}
            value={form.key}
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
              options={data.industries.map((item) => ({ value: item.id, label: name(item) }))}
            />
          )}
          <div className="flex gap-2">
            <Button
              type="submit"
              loading={busy}
              disabled={busy || (kind === 'skills' && !form.industryId)}
            >
              {vi ? 'Lưu danh mục' : 'Save item'}
            </Button>
            {editing && (
              <Button variant="outline" disabled={busy} onClick={reset}>
                {vi ? 'Thêm mới' : 'New item'}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
