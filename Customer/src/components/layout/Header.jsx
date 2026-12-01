import { useSiteContent } from '../../store/siteContentContext.js';
import { ContentImage } from '../shared/SiteContent.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import Avatar from '../shared/Avatar.jsx';
import { Feedback, useMutation } from '../shared/UI.jsx';
import { useUserStore } from '../../store/userStore.js';
import { useCartStore } from '../../store/cartStore.js';
import { USE_MOCK } from '../../services/api.js';
const links = [
  ['/movies', 'Phim'],
  ['/cinemas', 'Rạp chiếu'],
  ['/products', 'Sản phẩm'],
  ['/promotions', 'Ưu đãi'],
  ['/news', 'Tin tức'],
];
export default function Header() {
  const {
    content: { global },
  } = useSiteContent();
  const [open, setOpen] = useState(false),
    [accountOpen, setAccountOpen] = useState(false),
    [q, setQ] = useState(''),
    accountRef = useRef(null),
    accountButton = useRef(null),
    location = useLocation(),
    action = useMutation(),
    navigate = useNavigate(),
    user = useUserStore((s) => s.user),
    logout = useUserStore((s) => s.logout),
    count = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  useEffect(() => {
    setAccountOpen(false);
    setOpen(false);
  }, [location.pathname, location.search]);
  useEffect(() => {
    if (!accountOpen) return;
    const outside = (e) => {
      if (!accountRef.current?.contains(e.target)) setAccountOpen(false);
    };
    const escape = (e) => {
      if (e.key === 'Escape') {
        setAccountOpen(false);
        accountButton.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [accountOpen]);
  return (
    <>
      <a className="skip-link" href="#main">
        Đến nội dung chính
      </a>
      {USE_MOCK && (
        <div className="demo-banner">
          CHẾ ĐỘ DEMO · Dữ liệu mô phỏng · Không giữ ghế hoặc thu tiền thật
        </div>
      )}
      <header className="site-header">
        <Link className="brand editorial-brand" to="/" onClick={() => setOpen(false)}>
          <ContentImage src={global.logoUrl} alt="" className="site-brand-logo" />
          <strong>{global.companyName}</strong>
        </Link>
        <button
          className="mobile-toggle btn secondary"
          aria-expanded={open}
          aria-controls="navigation"
          onClick={() => setOpen(!open)}
        >
          Menu
        </button>
        <nav
          id="navigation"
          className={open ? 'navigation open' : 'navigation'}
          aria-label="Điều hướng chính"
        >
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>
        <form
          className="header-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            navigate('/movies?q=' + encodeURIComponent(q.trim()));
            setOpen(false);
          }}
        >
          <input
            aria-label="Tìm phim trên header"
            placeholder="Tìm phim…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={100}
          />
          <button aria-label="Tìm phim" type="submit">
            ⌕
          </button>
        </form>
        <div className="header-actions">
          <Link to="/cart" aria-label={`Giỏ hàng, ${count} sản phẩm`}>
            Giỏ hàng {count > 0 && <span className="cart-badge">{count}</span>}
          </Link>
          {user ? (
            <div
              className="account-menu"
              ref={accountRef}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setAccountOpen(false);
              }}
            >
              <button
                ref={accountButton}
                className="btn account-link"
                aria-expanded={accountOpen}
                aria-controls="account-navigation"
                onClick={() => setAccountOpen(!accountOpen)}
              >
                <Avatar user={user} />
                <span className="account-name">{user.fullName || 'Tài khoản'}</span>
                <span aria-hidden="true">▾</span>
              </button>
              {accountOpen && (
                <nav id="account-navigation" className="account-dropdown" aria-label="Tài khoản">
                  <Link to="/profile">Hồ sơ cá nhân</Link>
                  <Link to="/account/orders">Lịch sử đặt vé</Link>
                  <Link to="/cart">
                    Giỏ hàng {count > 0 && <span className="cart-badge">{count}</span>}
                  </Link>
                  <button
                    disabled={action.busy}
                    onClick={() =>
                      action.run(async () => {
                        await logout();
                        setAccountOpen(false);
                        navigate('/login');
                      })
                    }
                  >
                    {action.busy ? 'Đang đăng xuất…' : 'Đăng xuất'}
                  </button>
                  <Feedback action={action} />
                </nav>
              )}
            </div>
          ) : (
            <Link className="btn account-link" to="/login">
              Đăng nhập
            </Link>
          )}
        </div>
      </header>
    </>
  );
}
