'use client';

import { createContext, useContext, useRef, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import type { FormEvent, ReactNode } from 'react';

interface FilterFormContextValue {
  /** Áp dụng bộ lọc ngay (gọi khi người dùng đổi một lựa chọn). */
  apply: () => void;
  pending: boolean;
}

const FilterFormContext = createContext<FilterFormContextValue | null>(null);

/** null khi component không nằm trong FilterForm. */
export function useFilterForm(): FilterFormContextValue | null {
  return useContext(FilterFormContext);
}

/** Query string từ form, bỏ các ô để trống (URL gọn: không còn `positionId=&locationId=`). */
export function filterQuery(form: HTMLFormElement): string {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (typeof value === 'string' && value.trim() !== '') params.append(key, value.trim());
  }
  return params.toString();
}

/**
 * Form lọc GET: chuyển trang phía client, URL không chứa tham số rỗng, và các lựa chọn
 * (Select, checkbox) áp dụng ngay khi đổi, không cần bấm "Áp dụng bộ lọc".
 * Ô nhập chữ vẫn áp dụng khi bấm nút hoặc Enter. Không có JS thì vẫn là form GET thường.
 */
export function FilterForm({
  action,
  className,
  children,
}: {
  action: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  function navigate(form: HTMLFormElement) {
    const query = filterQuery(form);
    startTransition(() => {
      router.push(query ? `${action}?${query}` : action, { scroll: false });
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(event.currentTarget);
  }

  function apply() {
    // Chờ React cập nhật ô ẩn của Select rồi mới đọc giá trị form.
    setTimeout(() => {
      if (formRef.current) navigate(formRef.current);
    }, 0);
  }

  return (
    <FilterFormContext.Provider value={{ apply, pending }}>
      <form
        ref={formRef}
        action={action}
        className={className}
        aria-busy={pending}
        onSubmit={handleSubmit}
        onChange={(event) => {
          const target: EventTarget = event.target;
          if (
            target instanceof HTMLInputElement &&
            (target.type === 'checkbox' || target.type === 'radio')
          )
            apply();
        }}
      >
        {children}
      </form>
    </FilterFormContext.Provider>
  );
}
