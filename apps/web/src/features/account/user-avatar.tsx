'use client';
import Image from 'next/image';
import { useState } from 'react';
import { safeExternalUrl } from '@/lib/urls';

export function UserAvatar({
  url,
  name,
  size = 32,
  label,
}: {
  url?: string | null;
  name: string;
  size?: number;
  label?: string;
}) {
  const src = safeExternalUrl(url);
  const [failedSrc, setFailedSrc] = useState<string>();
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    [parts[0], parts.length > 1 ? parts.at(-1) : undefined]
      .filter(Boolean)
      .map((part) => Array.from(part!)[0])
      .join('')
      .toLocaleUpperCase() || '?';
  return (
    <span
      className="user-avatar"
      style={{ width: size, height: size, fontSize: Math.max(12, size / 3) }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {src && failedSrc !== src ? (
        <Image
          src={src}
          width={size}
          height={size}
          alt=""
          unoptimized
          onError={() => setFailedSrc(src)}
        />
      ) : (
        initials
      )}
    </span>
  );
}
