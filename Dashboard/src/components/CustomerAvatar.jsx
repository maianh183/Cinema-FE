import { useState } from 'react';
import { mediaUrl } from '@/utils/media';
import { USE_MOCK, API_BASE_URL } from '@/services/api';
export default function CustomerAvatar({ customer }) {
  const [failed, setFailed] = useState(null);
  const name = customer.cName || 'Khách hàng';
  const url = mediaUrl(customer.avatarUrl, USE_MOCK ? '/' : API_BASE_URL);
  const className = 'w-10 h-10 rounded-full object-cover shrink-0';
  return url && failed !== url ? (
    <img
      className={className}
      src={url}
      alt={`Ảnh đại diện ${name}`}
      onError={() => setFailed(url)}
    />
  ) : (
    <span
      role="img"
      aria-label={`Ảnh đại diện ${name}`}
      className={`${className} inline-flex items-center justify-center bg-indigo-50 text-indigo-700 font-bold`}
    >
      {name
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((part) => part[0])
        .join('')
        .toUpperCase()}
    </span>
  );
}
