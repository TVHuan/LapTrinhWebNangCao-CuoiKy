'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SAVED_JOBS_CHANGED_EVENT } from './save-job-heart';

/** Gắn trên trang "Việc đã lưu": bỏ lưu / hoàn tác thì làm mới dữ liệu server tại chỗ. */
export function SavedJobsRefresher() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener(SAVED_JOBS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(SAVED_JOBS_CHANGED_EVENT, refresh);
  }, [router]);
  return null;
}
