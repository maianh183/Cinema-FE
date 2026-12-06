import { useSiteContent } from '../../store/siteContentContext.js';
import { ContentImage } from '../shared/SiteContent.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Film, Search } from 'lucide-react';
import Avatar from '../shared/Avatar.jsx';
import { Feedback, SafeImage, useMutation } from '../shared/UI.jsx';
import { useUserStore } from '../../store/userStore.js';
import { useCartStore } from '../../store/cartStore.js';
import { catalogService } from '../../services/customer.js';
import { todayVN } from '../../lib/business.js';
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
    [searchOpen, setSearchOpen] = useState(false),
    [movies, setMovies] = useState(null),
    [moviesLoading, setMoviesLoading] = useState(false),
    [q, setQ] = useState(''),
    accountRef = useRef(null),
    accountButton = useRef(null),
    searchRef = useRef(null),
    location = useLocation(),
    action = useMutation(),
    navigate = useNavigate(),
    user = useUserStore((s) => s.user),
    logout = useUserStore((s) => s.logout),
    count = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  useEffect(() => {
    setAccountOpen(false);
    setSearchOpen(false);
    setOpen(false);
  }, [location.pathname, location.search]);
  useEffect(() => {
    if (!searchOpen) return;
    const outside = (e) => {
      if (!searchRef.current?.contains(e.target)) setSearchOpen(false);
    };
    const escape = (e) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [searchOpen]);
  async function loadSearchMovies() {
    if (movies !== null || moviesLoading) return;
    setMoviesLoading(true);
    try {
      const list = await catalogService.movies();
      setMovies(Array.isArray(list) ? list : []);
    } catch {
      setMovies([]);
    } finally {
      setMoviesLoading(false);
    }
  }
  const searchResults = useMemo(() => {
    const keyword = q.trim().toLocaleLowerCase('vi');
    if (!keyword || !movies) return [];
    return movies
      .filter((m) => {
        const name = String(m.mName || '').toLocaleLowerCase('vi');
        const genreText = (m.genres || []).map((g) => g.genre || g).join(' ').toLocaleLowerCase('vi');
        return name.includes(keyword) || genreText.includes(keyword);
      })
      .slice(0, 6);
  }, [q, movies]);
  const today = todayVN();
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
          {global.logoUrl ? (
            <ContentImage src={global.logoUrl} alt="" className="site-brand-logo" />
          ) : (
            <Film size={22} className="shrink-0" aria-hidden="true" />
          )}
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
        <div className="header-search-wrap" ref={searchRef}>
          <form
            className="header-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setSearchOpen(false);
              navigate('/movies?q=' + encodeURIComponent(q.trim()));
              setOpen(false);
            }}
          >
            <input
              aria-label="Tìm phim trên header"
              placeholder="Tìm phim…"
              value={q}
              onFocus={() => {
                loadSearchMovies();
                if (q.trim()) setSearchOpen(true);
              }}
              onChange={(e) => {
                const next = e.target.value;
                setQ(next);
                loadSearchMovies();
                setSearchOpen(Boolean(next.trim()));
              }}
              maxLength={100}
            />
            <button aria-label="Tìm phim" type="submit">
              <Search size={16} aria-hidden="true" />
            </button>
          </form>
          {searchOpen && q.trim() && (
            <div className="header-search-dropdown" role="region" aria-label="Kết quả tìm kiếm phim">
              {moviesLoading && movies === null ? (
                <p className="header-search-empty">Đang tìm phim…</p>
              ) : searchResults.length > 0 ? (
                <>
                  <div className="header-search-list">
                    {searchResults.map((m) => (
                      <Link
                        key={m.movieId}
                        to={'/movie/' + m.slug}
                        className="header-search-item"
                        onClick={() => {
                          setSearchOpen(false);
                          setOpen(false);
                        }}
                      >
                        <SafeImage
                          src={m.posterUrl}
                          fallback="/placeholder-movie.svg"
                          alt={m.mName}
                          className="header-search-thumb"
                        />
                        <div className="header-search-meta">
                          <strong>{m.mName}</strong>
                          <span>
                            {m.runTime ? `${m.runTime} phút` : ''}
                            {m.ageRating ? ` · ${m.ageRating}` : ''}
                            {m.releaseDate > today ? ' · Sắp chiếu' : ' · Đang chiếu'}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                  <Link
                    to={'/movies?q=' + encodeURIComponent(q.trim())}
                    className="header-search-all"
                    onClick={() => {
                      setSearchOpen(false);
                      setOpen(false);
                    }}
                  >
                    Xem tất cả kết quả cho “{q.trim()}” →
                  </Link>
                </>
              ) : (
                <p className="header-search-empty">Không có kết quả phù hợp.</p>
              )}
            </div>
          )}
        </div>
        <div className="header-actions">
          <Link to="/cart" aria-label={`Giỏ hàng, ${count} sản phẩm`}>
            Giỏ hàng {count > 0 && <span className="cart-badge">{count}</span>}
          </Link>
          {user ? (
            <div
              className="account-menu"
              ref={accountRef}
              onBlur={(e) => {
                if (!action.busy && !e.currentTarget.contains(e.relatedTarget))
                  setAccountOpen(false);
              }}
            >
              <button
                ref={accountButton}
                type="button"
                className="account-trigger account-link"
                title={user.fullName || 'Tài khoản'}
                aria-label={user.fullName ? `Tài khoản ${user.fullName}` : 'Tài khoản'}
                aria-expanded={accountOpen}
                aria-controls="account-navigation"
                onClick={() => setAccountOpen(!accountOpen)}
              >
                <Avatar user={user} />
              </button>
              {accountOpen && (
                <nav id="account-navigation" className="account-dropdown" aria-label="Tài khoản">
                  <div className="account-dropdown-header">
                    <strong>{user.fullName || 'Tài khoản'}</strong>
                    {user.email && <span>{user.email}</span>}
                  </div>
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
