import { useSiteContent } from '../../store/siteContentContext.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { mediaUrl } from '../../lib/media.js';
import { USE_MOCK } from '../../services/api.js';
export function useResource(loader, key = '', { refreshOnFocus = true } = {}) {
  const latest = useRef(loader);
  latest.current = loader;
  const refresh = useRef(() => {});
  const [state, setState] = useState({ data: null, loading: true, error: null, key });
  useEffect(() => {
    let active = true,
      running = false;
    setState({ data: null, loading: true, error: null, key });
    const fetchData = async () => {
      if (!active || running) return;
      running = true;
      setState((previous) => ({ ...previous, refreshing: true, refreshError: null }));
      try {
        const data = await latest.current();
        if (active) setState({ data, loading: false, refreshing: false, error: null, key });
      } catch (error) {
        if (active)
          setState((previous) => ({
            ...previous,
            loading: false,
            refreshing: false,
            error: previous.data == null ? error.message : null,
            refreshError: previous.data != null ? error.message : null,
          }));
      } finally {
        running = false;
      }
    };
    refresh.current = fetchData;
    fetchData();
    const focus = () => {
      if (!document.hidden) fetchData();
    };
    if (refreshOnFocus) window.addEventListener('focus', focus);
    return () => {
      active = false;
      window.removeEventListener('focus', focus);
    };
  }, [key, refreshOnFocus]);
  const reload = useCallback(() => refresh.current(), []);
  return { ...(state.key === key ? state : { data: null, loading: true, error: null }), reload };
}
export function State({ resource, children }) {
  if (resource.loading)
    return (
      <p role="status" className="notice">
        Đang tải dữ liệu…
      </p>
    );
  if (resource.error)
    return (
      <div role="alert" className="notice error">
        {resource.error}{' '}
        <button className="btn secondary" onClick={resource.reload}>
          Thử lại
        </button>
      </div>
    );
  return (
    <>
      {resource.refreshError && (
        <p role="alert" className="notice error">
          {resource.refreshError}{' '}
          <button className="text-button" onClick={resource.reload}>
            Thử lại
          </button>
        </p>
      )}
      {children}
    </>
  );
}
export function Page({ title, description, children }) {
  const {
    content: { global },
  } = useSiteContent();
  return (
    <section className="page">
      <header className="page-heading">
        <p className="eyebrow">{global.companyName}</p>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </header>
      {children}
    </section>
  );
}
export function Empty({ children = 'Không có kết quả phù hợp.' }) {
  return <p className="notice">{children}</p>;
}
export function Pagination({ page, setPage, total, pageSize = 8 }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages < 2) return null;
  return (
    <nav className="pagination" aria-label="Phân trang">
      <button className="btn secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
        Trước
      </button>
      <span>
        Trang {page} / {pages}
      </span>
      <button className="btn secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>
        Sau
      </button>
    </nav>
  );
}
export function useMutation() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  const lock = useRef(false);
  const run = async (action) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      return await action(setMessage);
    } catch (e) {
      setError(e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return { busy, error, message, run };
}
export function Feedback({ action }) {
  return (
    <>
      {action.error && (
        <p className="notice error" role="alert">
          {action.error}
        </p>
      )}
      {action.message && (
        <p className="notice success" role="status">
          {action.message}
        </p>
      )}
    </>
  );
}
export function Field({ label, children, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  );
}
export function LoginPrompt() {
  return (
    <p className="notice">
      Vui lòng <Link to="/login">đăng nhập</Link> để thực hiện chức năng này.
    </p>
  );
}
export function Modal({ title, onClose, children, busy = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const prior = document.activeElement;
    ref.current.showModal();
    return () => prior?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      aria-label={title}
    >
      <div className="modal-heading">
        <h2>{title}</h2>
        <button
          autoFocus
          aria-label="Đóng"
          className="btn secondary"
          disabled={busy}
          onClick={onClose}
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Metadata({ title, description }) {
  const {
    content: { global },
  } = useSiteContent();
  useEffect(() => {
    document.title = title ? `${title} | ${global.companyName}` : global.companyName;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = description || global.tagline;
  }, [title, description, global.companyName, global.tagline]);
  return null;
}
export function SafeImage({ src, fallback = '/placeholder-site.svg', alt = '', ...props }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const resolved = mediaUrl(src, USE_MOCK ? '/' : import.meta.env.VITE_API_BASE_URL);
  const finalSrc = resolved && failedSrc !== resolved ? resolved : fallback;
  return (
    <img
      {...props}
      src={finalSrc}
      alt={alt}
      onError={() => {
        if (resolved && failedSrc !== resolved) setFailedSrc(resolved);
      }}
    />
  );
}
