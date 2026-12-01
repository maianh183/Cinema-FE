import { useState } from 'react';
import { mediaUrl } from '../../lib/media.js';
import { USE_MOCK } from '../../services/api.js';

export default function Avatar({ user, className = '' }) {
  const [failed, setFailed] = useState(null);
  const name = user?.fullName || 'Khách hàng';
  const url = mediaUrl(user?.avatarUrl, USE_MOCK ? '/' : import.meta.env.VITE_API_BASE_URL);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return url && failed !== url ? (
    <img
      className={`avatar ${className}`}
      src={url}
      alt={`Ảnh đại diện ${name}`}
      onError={() => setFailed(url)}
    />
  ) : (
    <span
      className={`avatar avatar-fallback ${className}`}
      role="img"
      aria-label={`Ảnh đại diện ${name}`}
    >
      {initials}
    </span>
  );
}
