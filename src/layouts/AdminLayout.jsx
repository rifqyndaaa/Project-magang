import { useEffect, useMemo, useState } from 'react';
import { Outlet, useNavigate, Link, NavLink, useLocation } from 'react-router-dom';
import { getAdminSession, logoutAdmin, getReportStats } from '../services/storage';
import Icon from '../components/Icon';

/**
 * Kelompok Navigasi Menu Admin Resmi IFPI Riau
 */
const NAV_GROUPS = [
  {
    label: 'Layanan Publik',
    items: [
      { to: '/admin', label: 'Panel Kendali', icon: 'shield', end: true },
      { to: '/admin/pengajuan', label: 'Data Pengajuan', icon: 'file-check', countKey: 'total' },
      { to: '/admin/penanganan', label: 'Verifikasi & Penanganan', icon: 'clock', countKey: 'baru' }
    ]
  },
  {
    label: 'Organisasi & Wilayah',
    items: [
      { to: '/admin/organisasi', label: 'Struktur Organisasi', icon: 'users' },
      { to: '/admin/wilayah', label: 'Wilayah & Personel', icon: 'map-pin' },
      { to: '/admin/kegiatan', label: 'Kegiatan & Agenda', icon: 'calendar' }
    ]
  },
  {
    label: 'Publikasi & Etalase',
    items: [
      { to: '/admin/pengaturan?tab=artikel', label: 'Artikel & Informasi', icon: 'file-text' },
      { to: '/admin/merchandise', label: 'Merchandise & Produk', icon: 'shopping-bag' }
    ]
  },
  {
    label: 'Sistem',
    items: [
      { to: '/admin/pengaturan?tab=sistem', label: 'Pengaturan & Ekspor', icon: 'lock' }
    ]
  }
];

function resolvePageContext(pathname, search) {
  if (pathname === '/admin') return { group: 'Layanan Publik', title: 'Panel Kendali' };
  if (pathname.startsWith('/admin/pengajuan/')) return { group: 'Layanan Publik', title: 'Detail Pengajuan' };
  if (pathname === '/admin/pengajuan') return { group: 'Layanan Publik', title: 'Data Pengajuan' };
  if (pathname === '/admin/penanganan') return { group: 'Layanan Publik', title: 'Verifikasi & Penanganan' };
  if (pathname.startsWith('/admin/report/')) return { group: 'Layanan Publik', title: 'Detail & Verifikasi Tiket' };
  if (pathname === '/admin/organisasi') return { group: 'Organisasi & Wilayah', title: 'Struktur Organisasi' };
  if (pathname === '/admin/wilayah') return { group: 'Organisasi & Wilayah', title: 'Wilayah & Personel' };
  if (pathname === '/admin/kegiatan') return { group: 'Organisasi & Wilayah', title: 'Kegiatan & Agenda' };
  if (pathname === '/admin/merchandise') return { group: 'Publikasi & Etalase', title: 'Merchandise & Produk' };
  if (pathname === '/admin/pengaturan') {
    const isArtikel = search.includes('tab=artikel');
    return isArtikel
      ? { group: 'Publikasi & Etalase', title: 'Artikel & Informasi' }
      : { group: 'Sistem', title: 'Pengaturan & Ekspor' };
  }
  return { group: 'Administrasi', title: 'Panel Petugas IFPI' };
}

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [adminUser] = useState(() => getAdminSession());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!adminUser) navigate('/admin/login', { replace: true });
  }, [adminUser, navigate]);

  const counts = useMemo(
    () => {
      if (!adminUser) return { total: 0, baru: 0 };
      const stats = getReportStats();
      return { total: stats.total, baru: stats.baru };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adminUser, location.pathname]
  );

  const pageContext = resolvePageContext(location.pathname, location.search);

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin/login');
  };

  if (!adminUser) return null;

  const initials = (adminUser.name || 'Admin')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="adx-shell">
      <a href="#adx-main-content" className="adx-skip-link">
        Lompat ke konten utama
      </a>

      {/* HEADER UTAMA ADMIN */}
      <header className="adx-header">
        <div className="adx-header__left">
          <button
            type="button"
            className="adx-header__toggle"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup navigasi' : 'Buka navigasi'}
            aria-expanded={mobileMenuOpen}
          >
            <Icon name={mobileMenuOpen ? 'x' : 'menu'} size={20} color="currentColor" />
          </button>

          <Link to="/admin" className="adx-header__brand">
            <img src="/images/logo.jpeg" alt="Logo IFPI" className="adx-header__logo" />
            <div className="adx-header__titles">
              <span className="adx-header__title">DPW IFPI Riau</span>
              <span className="adx-header__subtitle">Sistem Administrasi</span>
            </div>
          </Link>

          <div className="adx-header__context">
            <nav className="adx-breadcrumb" aria-label="Breadcrumb admin">
              <span>Admin</span>
              <span className="adx-breadcrumb__sep">/</span>
              <span>{pageContext.group}</span>
              <span className="adx-breadcrumb__sep">/</span>
              <span className="adx-breadcrumb__current">{pageContext.title}</span>
            </nav>
            <span className="adx-header__page-title">{pageContext.title}</span>
          </div>
        </div>

        <div className="adx-header__right">
          <Link
            to="/admin/penanganan"
            className="adx-notif-btn"
            title={counts.baru > 0 ? `${counts.baru} pengajuan menunggu verifikasi` : 'Antrean verifikasi'}
          >
            <Icon name="bell" size={14} color="currentColor" />
            <span>Antrean</span>
            {counts.baru > 0 && <span className="adx-notif-badge">{counts.baru}</span>}
          </Link>

          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="adx-portal-link"
            title="Buka portal publik di tab baru"
          >
            <Icon name="external-link" size={13} color="currentColor" />
            <span>Portal Publik</span>
          </Link>

          <div className="adx-account">
            <div className="adx-account__avatar" aria-hidden="true">
              {initials || 'AD'}
            </div>
            <div className="adx-account__text">
              <span className="adx-account__name">{adminUser.name}</span>
              <span className="adx-account__meta">
                <span className="adx-account__badge">{adminUser.role}</span>
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* FRAME: SIDEBAR + MAIN CONTENT */}
      <div className="adx-frame">
        {mobileMenuOpen && (
          <div
            className="adx-sidebar-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* SIDEBAR NAVIGASI */}
        <aside
          className={`adx-sidebar ${mobileMenuOpen ? 'is-open' : ''}`}
          aria-label="Navigasi panel admin"
        >
          <div className="adx-sidebar__content">
            {NAV_GROUPS.map((group) => (
              <div className="adx-sidebar__group" key={group.label}>
                <span className="adx-sidebar__label">{group.label}</span>
                <nav className="adx-nav">
                  {group.items.map((item) => {
                    const hasQuery = item.to.includes('?');
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setMobileMenuOpen(false)}
                        className={({ isActive }) => {
                          const active = hasQuery
                            ? `${location.pathname}${location.search || '?tab=sistem'}` === item.to
                            : isActive;
                          return `adx-nav__item${active ? ' is-active' : ''}`;
                        }}
                      >
                        <Icon name={item.icon} size={15} color="currentColor" />
                        <span className="adx-nav__text">{item.label}</span>
                        {item.countKey && counts[item.countKey] > 0 && (
                          <span className="adx-nav__count" aria-hidden="true">
                            {counts[item.countKey]}
                          </span>
                        )}
                        {item.countKey && counts[item.countKey] > 0 && (
                          <span className="gov-visually-hidden">
                            , {counts[item.countKey]} pengajuan
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>

          <div className="adx-sidebar__foot">
            <div className="adx-sidebar__profile">
              <div className="adx-sidebar__avatar" aria-hidden="true">
                {initials || 'AD'}
              </div>
              <div className="adx-sidebar__profile-info">
                <span className="adx-sidebar__profile-name">{adminUser.name}</span>
                <span className="adx-sidebar__profile-role">{adminUser.role}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="adx-sidebar__logout"
              title="Keluar dari panel admin"
            >
              <Icon name="log-out" size={14} color="currentColor" />
              <span>Keluar dari Sesi</span>
            </button>

            <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span className="adx-sidebar__foot-badge">
                <span className="adx-sidebar__dot" />
                <span>Supabase Aktif</span>
              </span>
              <span className="adx-sidebar__foot-copy" style={{ margin: 0 }}>
                2026
              </span>
            </div>
          </div>
        </aside>

        {/* AREA KONTEN UTAMA */}
        <main className="adx-main" id="adx-main-content" tabIndex={-1}>
          <div className="adx-main__inner">
            <Outlet />
          </div>
        </main>
      </div>

      {/* NAVIGASI BAWAH MOBILE (<= 768px) */}
      <nav className="adx-mobile-nav" aria-label="Navigasi cepat mobile">
        <NavLink
          to="/admin"
          end
          className={({ isActive }) => `adx-mobile-nav__item${isActive ? ' is-active' : ''}`}
        >
          <Icon name="shield" size={16} color="currentColor" />
          <span>Kendali</span>
        </NavLink>
        <NavLink
          to="/admin/pengajuan"
          className={({ isActive }) => `adx-mobile-nav__item${isActive ? ' is-active' : ''}`}
        >
          <Icon name="file-check" size={16} color="currentColor" />
          <span>Pengajuan</span>
        </NavLink>
        <NavLink
          to="/admin/penanganan"
          className={({ isActive }) => `adx-mobile-nav__item${isActive ? ' is-active' : ''}`}
        >
          <Icon name="clock" size={16} color="currentColor" />
          <span>Antrean</span>
        </NavLink>
        <button
          type="button"
          className={`adx-mobile-nav__item${mobileMenuOpen ? ' is-active' : ''}`}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
        >
          <Icon name="menu" size={16} color="currentColor" />
          <span>Semua Menu</span>
        </button>
      </nav>
    </div>
  );
}
