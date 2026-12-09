import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/*
 * Hiệu ứng trượt lên bằng CSS cuộn (animation-timeline: view(), xem globals.css), không dùng JS.
 * Bản cũ dùng thư viện motion: nội dung được render ở trạng thái opacity 0 và chỉ hiện sau khi
 * JS tải xong, làm chậm LCP và Speed Index. Trình duyệt không hỗ trợ thì nội dung hiện ngay.
 */

/** Khối trượt nhẹ lên khi cuộn tới. */
export function Reveal({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
  /** Giữ để tương thích chữ ký cũ; hiệu ứng CSS chạy theo vị trí cuộn nên không cần trễ. */
  delay?: number;
}) {
  return <div className={cn('reveal', className)}>{children}</div>;
}

/** Lưới thẻ: mỗi thẻ con (`RevealItem`) tự trượt lên khi cuộn tới. */
export function RevealGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}

export function RevealItem({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('reveal', className)}>{children}</div>;
}
