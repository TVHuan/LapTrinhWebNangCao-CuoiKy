'use client';

import { useEffect, useState, useTransition } from 'react';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import type { Locale } from '@/lib/routes';

interface SavedStoreState {
  loaded: boolean;
  role: string | null;
  ids: Set<string>;
}

let storeState: SavedStoreState = {
  loaded: false,
  role: null,
  ids: new Set<string>(),
};
let inflightLoad: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function ensureLoaded() {
  if (storeState.loaded || inflightLoad) return;
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  inflightLoad = fetch('/api/saved-jobs/ids', { credentials: 'same-origin' })
    .then(async (res) => {
      if (!res.ok) return;
      const data = (await res.json()) as { role?: string | null; ids?: string[] };
      storeState = {
        loaded: true,
        role: data.role ?? null,
        ids: new Set(Array.isArray(data.ids) ? data.ids : []),
      };
      notify();
    })
    .catch(() => {
      /* Ignore network errors during initial passive check */
    })
    .finally(() => {
      inflightLoad = null;
    });
}

/** Sự kiện để trang "Việc đã lưu" tự làm mới danh sách (không tải lại cả trang). */
export const SAVED_JOBS_CHANGED_EVENT = 'internpath:saved-jobs-changed';

function announceSavedJobsChange() {
  window.dispatchEvent(new Event(SAVED_JOBS_CHANGED_EVENT));
}

export function setSavedJobInStore(jobId: string, saved: boolean) {
  const next = new Set(storeState.ids);
  if (saved) next.add(jobId);
  else next.delete(jobId);
  storeState = { ...storeState, loaded: true, role: storeState.role ?? 'CANDIDATE', ids: next };
  notify();
}

export function useSavedJobsSummary() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);
    ensureLoaded();
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  void tick;
  return {
    loaded: storeState.loaded,
    role: storeState.role,
    count: storeState.ids.size,
  };
}

export function SaveJobHeartButton({
  jobId,
  locale,
  initialSaved = false,
  controlledSaved,
  onToggled,
  size = 'sm',
}: {
  jobId: string;
  locale: Locale;
  /** Used before the client saved-jobs store finishes loading (e.g. `true` on `/candidate/saved-jobs`). */
  initialSaved?: boolean;
  /** When provided (e.g. on Job Detail page), uses this authoritative state instead of fetching `/api/saved-jobs/ids`. */
  controlledSaved?: boolean;
  onToggled?: (nextSaved: boolean) => void;
  size?: 'sm' | 'md';
}) {
  const vi = locale === 'vi';
  const [tick, setTick] = useState(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);
    if (controlledSaved === undefined) {
      ensureLoaded();
    }
    return () => {
      listeners.delete(onChange);
    };
  }, [controlledSaved]);

  // Reference tick so React knows this component subscribes to storeState
  void tick;
  const saved =
    controlledSaved !== undefined
      ? controlledSaved
      : storeState.loaded
        ? storeState.ids.has(jobId)
        : initialSaved;

  const label = saved ? (vi ? 'Bỏ lưu tin' : 'Remove saved job') : vi ? 'Lưu tin' : 'Save job';

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;

    if (controlledSaved === undefined && storeState.loaded) {
      if (!storeState.role) {
        toast.info(vi ? 'Vui lòng đăng nhập để lưu việc làm.' : 'Please sign in to save this job.');
        const returnTo = encodeURIComponent(window.location.pathname + window.location.search);
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/${locale}/login?returnTo=${returnTo}`);
        return;
      }
      if (storeState.role !== 'CANDIDATE') {
        toast.info(
          vi
            ? 'Chỉ tài khoản ứng viên mới có thể lưu việc làm.'
            : 'Only candidate accounts can save jobs.',
        );
        return;
      }
    }

    const nextSaved = !saved;
    setSavedJobInStore(jobId, nextSaved);

    startTransition(async () => {
      try {
        const res = await fetch(`/api/saved-jobs/${encodeURIComponent(jobId)}?lang=${locale}`, {
          method: nextSaved ? 'PUT' : 'DELETE',
          credentials: 'same-origin',
        });
        if (res.status === 401) {
          setSavedJobInStore(jobId, !nextSaved);
          toast.info(
            vi ? 'Vui lòng đăng nhập để lưu việc làm.' : 'Please sign in to save this job.',
          );
          const returnTo = encodeURIComponent(window.location.pathname + window.location.search);
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign(`/${locale}/login?returnTo=${returnTo}`);
          return;
        }
        if (res.status === 403) {
          setSavedJobInStore(jobId, !nextSaved);
          toast.info(
            vi
              ? 'Chỉ tài khoản ứng viên mới có thể lưu việc làm.'
              : 'Only candidate accounts can save jobs.',
          );
          return;
        }
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          setSavedJobInStore(jobId, !nextSaved);
          toast.error(body?.error ?? (vi ? 'Không thể cập nhật.' : 'Could not update.'));
          return;
        }
        onToggled?.(nextSaved);
        if (nextSaved) {
          toast.success(vi ? 'Đã lưu việc làm vào danh sách.' : 'Job saved to your list.');
          return;
        }
        announceSavedJobsChange();
        // Bỏ lưu có thể bấm nhầm: cho hoàn tác ngay trên thông báo.
        toast.success(vi ? 'Đã bỏ lưu việc làm.' : 'Removed from saved jobs.', {
          action: {
            label: vi ? 'Hoàn tác' : 'Undo',
            onClick: () => {
              setSavedJobInStore(jobId, true);
              void fetch(`/api/saved-jobs/${encodeURIComponent(jobId)}?lang=${locale}`, {
                method: 'PUT',
                credentials: 'same-origin',
              })
                .then((undo) => {
                  if (!undo.ok) throw new Error('undo failed');
                  onToggled?.(true);
                  announceSavedJobsChange();
                })
                .catch(() => {
                  setSavedJobInStore(jobId, false);
                  toast.error(vi ? 'Không hoàn tác được.' : 'Could not undo.');
                });
            },
          },
        });
      } catch {
        setSavedJobInStore(jobId, !nextSaved);
        toast.error(vi ? 'Lỗi kết nối. Vui lòng thử lại.' : 'Network error. Please try again.');
      }
    });
  };

  const dims = size === 'md' ? 'h-11 w-11' : 'h-8 w-8';
  const iconSize = size === 'md' ? 19 : 16;

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-label={label}
      aria-pressed={saved}
      title={label}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all disabled:opacity-60 ${dims} ${
        saved
          ? 'border-[#0f5d4e] bg-[#ecf3ef] text-[#0f5d4e] hover:bg-[#e2ede7]'
          : 'border-[#0f5d4e]/70 bg-white text-[#0f5d4e] hover:border-[#0f5d4e] hover:bg-[#ecf3ef]'
      }`}
    >
      <Heart
        size={iconSize}
        className={saved ? 'fill-[#0f5d4e] text-[#0f5d4e]' : 'text-[#0f5d4e]'}
        aria-hidden="true"
      />
    </button>
  );
}
