import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Icon from "../../components/Icon";
import StatusBadge from "../../components/StatusBadge";
import {
  CATEGORIES,
  RIAU_REGIONS,
  ADMIN_STATUSES,
  getCategoryDetails
} from '../../data/categories';
import { getAllReports, getReportStats, filterReports, exportReportsToCSV, syncReportsFromSupabase } from "../../services/storage";

const EMPTY_FILTER = { query: '', status: '', category: '', region: '' };
const PAGE_SIZE = 10;

export default function AdminDashboard() {
  const [filterState, setFilterState] = useState(EMPTY_FILTER);
  const [page, setPage] = useState(1);
  const [, setRefreshKey] = useState(0);

  useEffect(() => {
    // Sinkronisasi otomatis data terbaru dari Supabase cloud saat dashboard dibuka
    syncReportsFromSupabase().then(() => {
      setRefreshKey(k => k + 1);
    });
  }, []);

  const allReports = getAllReports();
  const reports = filterReports(filterState);
  const stats = getReportStats();
  const lastSynced = new Date();

  const totalPages = Math.max(1, Math.ceil(reports.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedReports = reports.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const categoryCounts = useMemo(() => {
    const map = {};
    for (const r of allReports) {
      map[r.category] = (map[r.category] || 0) + 1;
    }
    return CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      count: map[c.id] || 0,
    }));
  }, [allReports]);

  const recentReports = useMemo(() => allReports.slice(0, 4), [allReports]);

  const loadData = () => {
    syncReportsFromSupabase().then(() => setRefreshKey(k => k + 1));
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setPage(1);
    setFilterState(prev => ({ ...prev, [name]: value }));
  };

  const handleResetFilter = () => {
    setPage(1);
    setFilterState(EMPTY_FILTER);
  };

  const handleExport = () => exportReportsToCSV(reports);

  const hasFilter = Boolean(
    filterState.query || filterState.status || filterState.category || filterState.region
  );

  const kpis = [
    {
      key: '',
      tone: 'total',
      icon: 'file-text',
      label: 'Total Pengajuan',
      value: stats.total,
      note: 'Seluruh kategori layanan'
    },
    {
      key: 'Baru',
      tone: 'baru',
      icon: 'alert-circle',
      label: 'Baru Diterima',
      value: stats.baru,
      note: 'Menunggu verifikasi petugas'
    },
    {
      key: 'Diproses',
      tone: 'proses',
      icon: 'clock',
      label: 'Sedang Diproses',
      value: stats.diproses,
      note: 'Sedang ditelaah atau ditindaklanjuti'
    },
    {
      key: 'Selesai',
      tone: 'selesai',
      icon: 'check-circle',
      label: 'Selesai Ditangani',
      value: stats.selesai,
      note: `${stats.ditanggapi} pengajuan bertanggapan resmi`
    }
  ];

  return (
    <div>
      <header className="adx-page-head">
        <div className="adx-page-head__main">
          <span className="adx-page-head__eyebrow">Panel Kendali IFPI</span>
          <h1 className="adx-page-head__title">Rekapitulasi Layanan &amp; Pengaduan</h1>
          <p className="adx-page-head__desc">
            Daftar pengajuan yang masuk dari portal publik beserta status penanganannya.
            Seluruh angka di bawah dihitung langsung dari data pengajuan yang tersimpan di cloud database.
          </p>
        </div>

        <div className="adx-page-head__actions">
          <button type="button" onClick={handleExport} className="adx-btn adx-btn--outline" id="btn-admin-export-csv">
            <Icon name="download" size={14} color="currentColor" />
            <span>Ekspor Data ({reports.length})</span>
          </button>
          <button type="button" onClick={loadData} className="adx-btn adx-btn--primary">
            <Icon name="refresh" size={14} color="currentColor" />
            <span>Segarkan Data</span>
          </button>
        </div>
      </header>

      {/* Kartu Statistik Proporsional */}
      <div className="adx-kpis">
        {kpis.map((kpi) => (
          <button
            key={kpi.key}
            type="button"
            className={`adx-kpi adx-kpi--${kpi.tone}${filterState.status === kpi.key ? ' is-active' : ''}`}
            onClick={() => {
              setPage(1);
              setFilterState(prev => ({ ...prev, status: kpi.key }));
            }}
            aria-pressed={filterState.status === kpi.key}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '0.2rem' }}>
              <span className="adx-kpi__label">{kpi.label}</span>
              <Icon name={kpi.icon} size={15} color="currentColor" />
            </div>
            <span className="adx-kpi__value">{kpi.value}</span>
            <span className="adx-kpi__note">{kpi.note}</span>
          </button>
        ))}
      </div>

      {/* Ringkasan Distribusi & Aktivitas Terbaru (Data Asli) */}
      <div className="adx-overview-grid">
        <section className="adx-overview-card" aria-label="Distribusi status pengajuan">
          <div className="adx-overview-card__head">
            <h2 className="adx-overview-card__title">Progres Penanganan &amp; Kategori</h2>
            <span className="adx-overview-card__meta">{stats.total} total</span>
          </div>

          <div className="adx-progress-track" aria-hidden="true">
            {stats.total > 0 && (
              <>
                <div
                  className="adx-progress-seg adx-progress-seg--baru"
                  style={{ width: `${(stats.baru / stats.total) * 100}%` }}
                />
                <div
                  className="adx-progress-seg adx-progress-seg--proses"
                  style={{ width: `${(stats.diproses / stats.total) * 100}%` }}
                />
                <div
                  className="adx-progress-seg adx-progress-seg--selesai"
                  style={{ width: `${(stats.selesai / stats.total) * 100}%` }}
                />
              </>
            )}
          </div>

          <div className="adx-legend-row">
            <span className="adx-legend-item">
              <span className="adx-legend-dot" style={{ backgroundColor: 'var(--adx-red)' }} />
              Baru ({stats.baru})
            </span>
            <span className="adx-legend-item">
              <span className="adx-legend-dot" style={{ backgroundColor: '#0284C7' }} />
              Diproses ({stats.diproses})
            </span>
            <span className="adx-legend-item">
              <span className="adx-legend-dot" style={{ backgroundColor: '#059669' }} />
              Selesai ({stats.selesai})
            </span>
          </div>

          <div className="adx-cat-list">
            {categoryCounts.map((c) => (
              <div key={c.id} className="adx-cat-item">
                <span className="adx-cat-item__name">{c.name}</span>
                <span className="adx-cat-item__val">{c.count}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="adx-overview-card" aria-label="Pengajuan terbaru">
          <div className="adx-overview-card__head">
            <h2 className="adx-overview-card__title">Pengajuan Terbaru</h2>
            <Link to="/admin/penanganan" className="adx-btn adx-btn--xs adx-btn--outline">
              Buka Antrean
            </Link>
          </div>

          {recentReports.length > 0 ? (
            <ul className="adx-recent-list">
              {recentReports.map((item) => (
                <li key={item.id}>
                  <Link to={`/admin/report/${item.id}`} className="adx-recent-item">
                    <div className="adx-recent-item__main">
                      <span className="adx-recent-item__title">{item.title}</span>
                      <span className="adx-recent-item__meta">
                        {item.ticketNumber} &middot; {item.name} &middot; {item.region || 'Provinsi Riau'}
                      </span>
                    </div>
                    <StatusBadge status={item.status} size="sm" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--adx-ink-mute)' }}>
              Belum ada pengajuan yang masuk.
            </p>
          )}
        </section>
      </div>

      <section className="adx-panel">
        <div className="adx-panel__head">
          <h2 className="adx-panel__title">Daftar Pengajuan</h2>
          <span className="adx-panel__meta">
            {lastSynced
              ? `Diperbarui ${lastSynced.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`
              : ''}
          </span>
        </div>

        {/* Pencarian & penyaringan */}
        <div className="adx-toolbar">
          <div className="adx-field">
            <label htmlFor="filter-query" className="adx-field__label">Pencarian</label>
            <div className="adx-search-wrap">
              <Icon name="search" size={14} color="currentColor" />
              <input
                type="text"
                id="filter-query"
                name="query"
                className="adx-input"
                placeholder="Nomor tiket, nama pelapor, atau lokasi"
                value={filterState.query}
                onChange={handleFilterChange}
              />
            </div>
          </div>

          <div className="adx-field">
            <label htmlFor="filter-status" className="adx-field__label">Status</label>
            <select
              id="filter-status"
              name="status"
              className="adx-select"
              value={filterState.status}
              onChange={handleFilterChange}
            >
              <option value="">Semua status</option>
              {ADMIN_STATUSES.map(s => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          <div className="adx-field">
            <label htmlFor="filter-category" className="adx-field__label">Kategori layanan</label>
            <select
              id="filter-category"
              name="category"
              className="adx-select"
              value={filterState.category}
              onChange={handleFilterChange}
            >
              <option value="">Semua kategori</option>
              {CATEGORIES.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="adx-field">
            <label htmlFor="filter-region" className="adx-field__label">Kabupaten / kota</label>
            <select
              id="filter-region"
              name="region"
              className="adx-select"
              value={filterState.region}
              onChange={handleFilterChange}
            >
              <option value="">Semua wilayah</option>
              {RIAU_REGIONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        {hasFilter && (
          <div className="adx-filterbar">
            <span>
              Menampilkan <strong>{reports.length}</strong> dari <strong>{stats.total}</strong> pengajuan
            </span>
            <button type="button" className="adx-filterbar__reset" onClick={handleResetFilter}>
              Bersihkan filter
            </button>
          </div>
        )}

        <div className="adx-table-scroll adx-desktop-table">
          <table className="adx-table">
            <thead>
              <tr>
                <th>Nomor Tiket</th>
                <th>Tanggal Masuk</th>
                <th>Status</th>
                <th>Kategori Layanan</th>
                <th>Judul Permohonan / Aduan</th>
                <th>Nama Pelapor</th>
                <th>Kontak</th>
                <th>Tanggapan</th>
                <th data-align="center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {pagedReports.map((report) => {
                const catObj = getCategoryDetails(report.category);
                const created = new Date(report.createdAt);
                return (
                  <tr key={report.id}>
                    <td>
                      <Link to={`/admin/report/${report.id}`} className="adx-ticket">
                        {report.ticketNumber}
                      </Link>
                    </td>
                    <td>
                      <span className="adx-date">
                        {created.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                        <span className="adx-date__time">
                          {created.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                        </span>
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={report.status} size="sm" />
                    </td>
                    <td>
                      <span className="adx-cat">
                        <span className="adx-cat__name">
                          {catObj ? catObj.name : report.category}
                          {catObj?.isLegacy && <span className="adx-chip">Arsip</span>}
                        </span>
                        <span className="adx-cat__sub">{report.region || 'Provinsi Riau'}</span>
                      </span>
                    </td>
                    <td>
                      <span className="adx-subject">
                        <span className="adx-subject__title">{report.title}</span>
                        <span className="adx-subject__desc">{report.serviceType || report.message}</span>
                      </span>
                    </td>
                    <td>
                      <span className="adx-person">
                        <span className="adx-person__name">{report.name}</span>
                      </span>
                    </td>
                    <td>
                      <span className="adx-person__contact">{report.contact}</span>
                    </td>
                    <td>
                      {report.adminResponse?.message ? (
                        <span className="adx-flag adx-flag--yes">
                          <span className="adx-flag__dot" />
                          Sudah
                        </span>
                      ) : (
                        <span className="adx-flag adx-flag--no">
                          <span className="adx-flag__dot" />
                          Belum
                        </span>
                      )}
                    </td>
                    <td data-align="center">
                      <Link to={`/admin/report/${report.id}`} className="adx-btn adx-btn--xs">
                        Detail
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Tampilan Kartu Mobile (<= 768px) */}
        <div className="adx-mobile-cards">
          {pagedReports.map((report) => {
            const catObj = getCategoryDetails(report.category);
            const created = new Date(report.createdAt);
            return (
              <article key={report.id} className="adx-mcard">
                <div className="adx-mcard__top">
                  <Link to={`/admin/report/${report.id}`} className="adx-ticket">
                    {report.ticketNumber}
                  </Link>
                  <StatusBadge status={report.status} size="sm" />
                </div>
                <h3 className="adx-mcard__title">{report.title}</h3>
                <div className="adx-mcard__meta">
                  <div><strong>{report.name}</strong> &middot; {report.contact}</div>
                  <div>{catObj ? catObj.name : report.category} &middot; {report.region || 'Provinsi Riau'}</div>
                  <div>{created.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                </div>
                <div className="adx-mcard__foot">
                  {report.adminResponse?.message ? (
                    <span className="adx-flag adx-flag--yes"><span className="adx-flag__dot" />Sudah Ditanggapi</span>
                  ) : (
                    <span className="adx-flag adx-flag--no"><span className="adx-flag__dot" />Belum Ditanggapi</span>
                  )}
                  <Link to={`/admin/report/${report.id}`} className="adx-btn adx-btn--xs adx-btn--primary">
                    Detail
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

          {reports.length === 0 && (
            <div className="adx-empty">
              <p className="adx-empty__title">
                {stats.total === 0 ? 'Belum ada pengajuan masuk' : 'Tidak ada pengajuan yang cocok'}
              </p>
              <p className="adx-empty__desc">
                {stats.total === 0
                  ? 'Pengajuan yang dikirim masyarakat melalui portal publik akan otomatis muncul di sini.'
                  : 'Ubah kata kunci pencarian atau bersihkan filter untuk melihat seluruh pengajuan.'}
              </p>
              {hasFilter && (
                <button type="button" onClick={handleResetFilter} className="adx-btn">
                  Bersihkan filter
                </button>
              )}
            </div>
          )}

          {reports.length > PAGE_SIZE && (
            <div className="adx-pagination">
              <span>
                Halaman <strong>{safePage}</strong> dari <strong>{totalPages}</strong> ({reports.length} data)
              </span>
              <div className="adx-pagination__controls">
                <button
                  type="button"
                  className="adx-btn adx-btn--xs"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  className="adx-btn adx-btn--xs"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
      </section>
    </div>
  );
}
