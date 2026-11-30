import { useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import { REKAPITULASI_JF_RIAU } from '../../data/regionsData';
import {
  categoryLabel,
  deleteRegionFile,
  fetchRegionFiles,
  FILE_CATEGORIES,
  formatUkuran,
  saveRegionFile,
  uploadRegionDocument,
} from '../../services/regionFileService';
import './RegionStructurePanel.css';

const EMPTY_FILE = {
  id: '',
  regionId: 'prov-riau',
  fileTitle: '',
  docNumber: '',
  category: 'sk',
  fileName: '',
  fileUrl: '',
  fileSize: 0,
  fileType: 'application/pdf',
  description: '',
  isPublic: true,
};

export default function RegionFilesPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [filterRegion, setFilterRegion] = useState('ALL');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FILE);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    fetchRegionFiles().then(({ rows: data, error }) => {
      if (!active) return;
      if (error) {
        setFeedback({ type: 'error', text: `Gagal memuat berkas: ${error}` });
      }
      setRows(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filterRegion !== 'ALL' && r.regionId !== filterRegion) return false;
      if (!q) return true;
      return (
        r.fileTitle.toLowerCase().includes(q) ||
        r.docNumber.toLowerCase().includes(q) ||
        r.regionName.toLowerCase().includes(q)
      );
    });
  }, [rows, filterRegion, search]);

  const openAdd = () => {
    setForm({
      ...EMPTY_FILE,
      regionId: filterRegion !== 'ALL' ? filterRegion : 'prov-riau',
    });
    setFeedback({ type: '', text: '' });
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setForm({
      id: row.id,
      regionId: row.regionId,
      fileTitle: row.fileTitle,
      docNumber: row.docNumber,
      category: row.category,
      fileName: row.fileName,
      fileUrl: row.fileUrl,
      fileSize: row.fileSize,
      fileType: row.fileType,
      description: row.description,
      isPublic: row.isPublic,
    });
    setFeedback({ type: '', text: '' });
    setFormOpen(true);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setFeedback({ type: '', text: '' });
    const res = await uploadRegionDocument(file, form.regionId);
    setUploading(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: `Gagal unggah berkas: ${res.message}` });
      return;
    }
    setForm((prev) => ({
      ...prev,
      fileUrl: res.url,
      fileName: res.fileName,
      fileSize: res.fileSize,
      fileType: res.fileType,
      fileTitle: prev.fileTitle || res.fileName.replace(/\.[^.]+$/, ''),
    }));
    setFeedback({ type: 'ok', text: 'Berkas berhasil diunggah. Klik Simpan Dokumen untuk menyimpan.' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    const res = await saveRegionFile(form);
    setSaving(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setFormOpen(false);
    setFeedback({
      type: 'ok',
      text: res.mode === 'update' ? 'Dokumen wilayah berhasil diperbarui.' : 'Dokumen wilayah baru berhasil ditambahkan.',
    });
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Yakin hapus dokumen "${row.fileTitle}"?`)) return;
    const res = await deleteRegionFile(row.id);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setFeedback({ type: 'ok', text: `"${row.fileTitle}" berhasil dihapus.` });
    setReloadKey((k) => k + 1);
  };

  return (
    <section className="rsp" id="berkas-wilayah">
      <header className="rsp-head">
        <div>
          <h2 className="rsp-head__title">Kelola Berkas &amp; SK Wilayah (Supabase)</h2>
          <p className="rsp-head__desc">
            Unggah, ubah, atau hapus dokumen resmi (SK Kepengurusan, Surat Edaran, Peraturan) untuk masing-masing kabupaten/kota dan Pemprov Riau.
          </p>
        </div>
      </header>

      {feedback.text && (
        <div className={`rsp-alert ${feedback.type === 'error' ? 'is-error' : 'is-ok'}`}>
          <span>{feedback.text}</span>
          <button
            type="button"
            className="rsp-alert__close"
            onClick={() => setFeedback({ type: '', text: '' })}
            aria-label="Tutup pesan"
          >
            &times;
          </button>
        </div>
      )}

      <div className="rsp-toolbar">
        <div className="rsp-field rsp-field--filter">
          <label htmlFor="rfp-region">Filter Wilayah</label>
          <select
            id="rfp-region"
            className="rsp-input"
            value={filterRegion}
            onChange={(e) => setFilterRegion(e.target.value)}
          >
            <option value="ALL">Semua Wilayah ({rows.length})</option>
            {REKAPITULASI_JF_RIAU.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="rsp-field rsp-field--filter">
          <label htmlFor="rfp-search">Cari Dokumen</label>
          <div className="rsp-search">
            <Icon name="search" size={14} color="#64748B" />
            <input
              id="rfp-search"
              type="text"
              className="rsp-input rsp-input--search"
              placeholder="Judul atau nomor surat..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="rsp-toolbar__spacer" />

        <button type="button" className="adx-btn adx-btn--primary" onClick={openAdd}>
          <Icon name="plus" size={14} color="currentColor" />
          <span>Tambah Berkas</span>
        </button>
      </div>

      {formOpen && (
        <form className="rsp-card" onSubmit={handleSave}>
          <div className="rsp-card__head">
            <h3>{form.id ? 'Edit Berkas Wilayah' : 'Tambah Berkas Wilayah Baru'}</h3>
            <button type="button" className="adx-btn adx-btn--xs" onClick={() => setFormOpen(false)}>
              Tutup
            </button>
          </div>

          <div className="rsp-grid">
            <div className="rsp-field">
              <label htmlFor="rfp-wilayah">Wilayah *</label>
              <select
                id="rfp-wilayah"
                className="rsp-input"
                value={form.regionId}
                onChange={(e) => setForm({ ...form, regionId: e.target.value })}
              >
                {REKAPITULASI_JF_RIAU.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="rsp-field">
              <label htmlFor="rfp-cat">Kategori</label>
              <select
                id="rfp-cat"
                className="rsp-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {FILE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="rsp-field rsp-field--wide">
              <label htmlFor="rfp-title">Judul Dokumen *</label>
              <input
                id="rfp-title"
                type="text"
                className="rsp-input"
                required
                value={form.fileTitle}
                onChange={(e) => setForm({ ...form, fileTitle: e.target.value })}
                placeholder="Contoh: SK Kepengurusan DPC IFPI Kabupaten Kampar"
              />
            </div>

            <div className="rsp-field">
              <label htmlFor="rfp-num">Nomor Dokumen</label>
              <input
                id="rfp-num"
                type="text"
                className="rsp-input"
                value={form.docNumber}
                onChange={(e) => setForm({ ...form, docNumber: e.target.value })}
                placeholder="Contoh: 012/SK-DPW/2026"
              />
            </div>

            <div className="rsp-field rsp-field--wide">
              <label htmlFor="rfp-url">File Dokumen (Upload atau Tautan URL) *</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  id="rfp-url"
                  type="text"
                  className="rsp-input"
                  style={{ flex: '1 1 260px' }}
                  required
                  value={form.fileUrl}
                  onChange={(e) => setForm({ ...form, fileUrl: e.target.value })}
                  placeholder="https://... atau unggah file di samping"
                />
                <label className="adx-btn" style={{ cursor: 'pointer' }}>
                  <Icon name="upload" size={14} color="currentColor" />
                  <span>{uploading ? 'Mengunggah...' : 'Unggah File (PDF/DOC)'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*"
                    style={{ display: 'none' }}
                    disabled={uploading}
                    onChange={handleUpload}
                  />
                </label>
              </div>
              {form.fileName && (
                <span className="rsp-note">
                  Berkas: {form.fileName} {form.fileSize ? `(${formatUkuran(form.fileSize)})` : ''}
                </span>
              )}
            </div>

            <div className="rsp-field rsp-field--wide">
              <label htmlFor="rfp-desc">Keterangan Singkat</label>
              <textarea
                id="rfp-desc"
                rows={2}
                className="rsp-input"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Opsional — ringkasan isi dokumen"
              />
            </div>

            <div className="rsp-field">
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.isPublic}
                  onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
                />
                <span>Tampilkan ke Portal Publik</span>
              </label>
            </div>
          </div>

          <div className="rsp-footer">
            <button type="submit" className="adx-btn adx-btn--primary" disabled={saving || uploading}>
              {saving ? 'Menyimpan...' : 'Simpan Dokumen'}
            </button>
            <button type="button" className="adx-btn" onClick={() => setFormOpen(false)}>
              Batal
            </button>
          </div>
        </form>
      )}

      <p className="rsp-count">
        {loading ? 'Memuat berkas...' : `Menampilkan ${filtered.length} dari ${rows.length} berkas`}
      </p>

      <div className="adx-table-scroll rsp-table-scroll">
        <table className="adx-table rsp-table">
          <thead>
            <tr>
              <th>Judul Dokumen</th>
              <th>Wilayah</th>
              <th>Kategori</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <td>
                  <span className="adx-person__name">{row.fileTitle}</span>
                  {(row.docNumber || row.fileSize > 0) && (
                    <span className="rsp-note">
                      {[row.docNumber, row.fileSize ? formatUkuran(row.fileSize) : ''].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </td>
                <td>{row.regionName}</td>
                <td><span className="rsp-badge">{categoryLabel(row.category)}</span></td>
                <td>
                  <span className={`rsp-status ${row.isPublic ? 'is-active' : 'is-pending'}`}>
                    {row.isPublic ? 'Publik' : 'Internal'}
                  </span>
                </td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                    {row.fileUrl && (
                      <a
                        href={row.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="adx-btn adx-btn--xs"
                      >
                        Buka
                      </a>
                    )}
                    <button
                      type="button"
                      className="adx-btn adx-btn--xs"
                      onClick={() => openEdit(row)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="adx-btn adx-btn--xs rsp-btn-danger"
                      onClick={() => handleDelete(row)}
                    >
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#64748B', padding: '1.5rem' }}>
                  Belum ada berkas wilayah yang cocok dengan filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
