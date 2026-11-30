import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import {
  deleteOrgMember,
  saveOrgDivision,
  saveOrgMember,
  uploadOrgPhoto,
} from '../../services/orgDataService';
import './RegionStructurePanel.css';
import './OrgStructurePanel.css';

const EMPTY_MEMBER = {
  dbId: '',
  slug: '',
  level: 'divisi',
  divisionId: 'divisi-1',
  jabatan: 'Anggota',
  jabatanLengkap: '',
  nama: '',
  foto: '',
  jabatanFungsional: '',
  unitKerja: '',
  deskripsi: '',
  urutan: 1,
  biodata: {},
};

function initials(nama) {
  const words = (nama || '').replace(/[^a-zA-Z\s]/g, '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'IF';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function OrgStructurePanel({ divisions = [], members = [], loading = false, source = 'cadangan', onChanged }) {
  const [tab, setTab] = useState('members');
  const [filterScope, setFilterScope] = useState('all');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_MEMBER);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [divFormOpen, setDivFormOpen] = useState(false);
  const [divForm, setDivForm] = useState(null);

  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (filterScope === 'ketua' && m.level !== 'ketua') return false;
      if (filterScope === 'inti' && m.level !== 'inti') return false;
      if (filterScope.startsWith('divisi-') && m.divisionId !== filterScope) return false;
      if (!q) return true;
      return (
        (m.nama || '').toLowerCase().includes(q) ||
        (m.jabatan || '').toLowerCase().includes(q) ||
        (m.divisionName || '').toLowerCase().includes(q)
      );
    });
  }, [members, filterScope, search]);

  const openAddMember = () => {
    const defaultDiv = filterScope.startsWith('divisi-') ? filterScope : (divisions[0]?.id || 'divisi-1');
    const defaultLevel = filterScope === 'ketua' ? 'ketua' : filterScope === 'inti' ? 'inti' : 'divisi';
    setForm({
      ...EMPTY_MEMBER,
      level: defaultLevel,
      divisionId: defaultDiv,
      urutan: members.length + 1,
    });
    setFeedback({ type: '', text: '' });
    setFormOpen(true);
  };

  const openEditMember = (m) => {
    setForm({
      dbId: m.dbId || '',
      slug: m.slug || m.id || '',
      level: m.level || 'divisi',
      divisionId: m.divisionId || divisions[0]?.id || 'divisi-1',
      jabatan: m.jabatan || '',
      jabatanLengkap: m.jabatanLengkap || '',
      nama: m.nama || '',
      foto: m.foto || '',
      jabatanFungsional: m.jabatanFungsional || '',
      unitKerja: m.unitKerja || '',
      deskripsi: m.biodata?.deskripsi || '',
      urutan: m.urutan || 0,
      biodata: m.biodata || {},
    });
    setFeedback({ type: '', text: '' });
    setFormOpen(true);
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setFeedback({ type: '', text: '' });
    const res = await uploadOrgPhoto(file, form.slug || form.nama);
    setUploading(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: `Gagal unggah foto: ${res.message}` });
      return;
    }
    setForm((prev) => ({ ...prev, foto: res.url }));
    setFeedback({ type: 'ok', text: 'Foto berhasil diunggah. Klik Simpan untuk menyimpan perubahan.' });
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    const res = await saveOrgMember(form);
    setSaving(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setFormOpen(false);
    setFeedback({
      type: 'ok',
      text: res.mode === 'update' ? 'Data pengurus berhasil diperbarui.' : 'Pengurus baru berhasil ditambahkan.',
    });
    if (onChanged) onChanged();
  };

  const handleDeleteMember = async (m) => {
    const isUuid = m.dbId && /^[0-9a-f]{8}-/i.test(String(m.dbId));
    if (!isUuid) {
      setFeedback({ type: 'error', text: 'Data cadangan statis tidak bisa dihapus sebelum tabel Supabase diisi.' });
      return;
    }
    if (!window.confirm(`Yakin hapus "${m.nama}" (${m.jabatan})?`)) return;
    const res = await deleteOrgMember(m.dbId);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setFeedback({ type: 'ok', text: `"${m.nama}" berhasil dihapus.` });
    if (onChanged) onChanged();
  };

  const openEditDivision = (d) => {
    setDivForm({
      id: d.id,
      kode: d.kode,
      nama: d.nama,
      namaLengkap: d.namaLengkap,
      deskripsi: d.deskripsi || '',
      urutan: d.urutan || 0,
    });
    setFeedback({ type: '', text: '' });
    setDivFormOpen(true);
  };

  const handleSaveDivision = async (e) => {
    e.preventDefault();
    if (!divForm) return;
    setSaving(true);
    const res = await saveOrgDivision(divForm);
    setSaving(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setDivFormOpen(false);
    setFeedback({ type: 'ok', text: 'Informasi divisi berhasil diperbarui.' });
    if (onChanged) onChanged();
  };

  return (
    <section className="rsp" id="kelola-organisasi">
      <header className="rsp-head">
        <div>
          <h2 className="rsp-head__title">Kelola Pengurus &amp; Divisi Organisasi</h2>
          <p className="rsp-head__desc">
            Tambah, ubah, unggah foto, atau hapus pengurus DPW IFPI Provinsi Riau.
            Sumber data aktif:{' '}
            <strong>{source === 'database' ? 'Supabase (Live)' : 'Cadangan Statis'}</strong>.
          </p>
        </div>
      </header>

      <div className="rsp-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'members'}
          className={`rsp-tab ${tab === 'members' ? 'is-active' : ''}`}
          onClick={() => setTab('members')}
        >
          <span>Daftar Pengurus</span>
          <span className="rsp-tab__count">{members.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'divisions'}
          className={`rsp-tab ${tab === 'divisions' ? 'is-active' : ''}`}
          onClick={() => setTab('divisions')}
        >
          <span>Divisi Bidang</span>
          <span className="rsp-tab__count">{divisions.length}</span>
        </button>
      </div>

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

      {tab === 'members' && (
        <>
          <div className="rsp-toolbar">
            <div className="rsp-field rsp-field--filter">
              <label htmlFor="osp-filter">Filter Posisi / Divisi</label>
              <select
                id="osp-filter"
                className="rsp-input"
                value={filterScope}
                onChange={(e) => setFilterScope(e.target.value)}
              >
                <option value="all">Semua Pengurus ({members.length})</option>
                <option value="ketua">Ketua</option>
                <option value="inti">Pengurus Inti (Bendahara &amp; Sekretaris)</option>
                {divisions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.kode} — {d.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="rsp-field rsp-field--filter">
              <label htmlFor="osp-search">Cari Nama / Jabatan</label>
              <div className="rsp-search">
                <Icon name="search" size={14} color="#64748B" />
                <input
                  id="osp-search"
                  type="text"
                  className="rsp-input rsp-input--search"
                  placeholder="Ketik nama atau jabatan..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="rsp-toolbar__spacer" />

            <button type="button" className="adx-btn adx-btn--primary" onClick={openAddMember}>
              <Icon name="plus" size={14} color="currentColor" />
              <span>Tambah Pengurus</span>
            </button>
          </div>

          {formOpen && (
            <form className="rsp-card" onSubmit={handleSaveMember}>
              <div className="rsp-card__head">
                <h3>{form.dbId && /^[0-9a-f]{8}-/i.test(String(form.dbId)) ? 'Edit Pengurus' : 'Tambah Pengurus Baru'}</h3>
                <button type="button" className="adx-btn adx-btn--xs" onClick={() => setFormOpen(false)}>
                  Tutup
                </button>
              </div>

              <div className="rsp-grid">
                <div className="rsp-field rsp-field--wide">
                  <label>Foto Pengurus (Langsung Upload)</label>
                  <div className="osp-photo-box">
                    {form.foto ? (
                      <img src={form.foto} alt="Preview" className="osp-photo-preview" />
                    ) : (
                      <span className="osp-avatar osp-avatar--empty osp-photo-preview">
                        {initials(form.nama)}
                      </span>
                    )}
                    <div className="osp-photo-actions">
                      <div className="osp-photo-btns">
                        <label className="osp-file-label">
                          <Icon name="upload" size={13} color="currentColor" />
                          <span>{uploading ? 'Mengunggah...' : 'Pilih Foto dari Perangkat'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            disabled={uploading}
                            onChange={handlePhotoChange}
                          />
                        </label>
                        {form.foto && (
                          <button
                            type="button"
                            className="adx-btn adx-btn--xs rsp-btn-danger"
                            onClick={() => setForm((p) => ({ ...p, foto: '' }))}
                          >
                            Hapus Foto
                          </button>
                        )}
                      </div>
                      <span className="osp-file-hint">
                        Format JPG/PNG/WebP, maksimal 3 MB. Foto otomatis tersimpan di Supabase Storage.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rsp-field rsp-field--wide">
                  <label htmlFor="osp-nama">Nama Lengkap *</label>
                  <input
                    id="osp-nama"
                    type="text"
                    className="rsp-input"
                    required
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    placeholder="Contoh: Budi Santoso, S.T., M.M."
                  />
                </div>

                <div className="rsp-field">
                  <label htmlFor="osp-level">Tingkat Kepengurusan</label>
                  <select
                    id="osp-level"
                    className="rsp-input"
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                  >
                    <option value="ketua">Ketua</option>
                    <option value="inti">Pengurus Inti</option>
                    <option value="divisi">Anggota / Koordinator Divisi</option>
                  </select>
                </div>

                {form.level === 'divisi' && (
                  <div className="rsp-field">
                    <label htmlFor="osp-divisi">Divisi *</label>
                    <select
                      id="osp-divisi"
                      className="rsp-input"
                      value={form.divisionId}
                      onChange={(e) => setForm({ ...form, divisionId: e.target.value })}
                    >
                      {divisions.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.kode} — {d.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="rsp-field">
                  <label htmlFor="osp-jabatan">Jabatan *</label>
                  <input
                    id="osp-jabatan"
                    type="text"
                    className="rsp-input"
                    required
                    value={form.jabatan}
                    onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                    placeholder="Koordinator / Anggota / Sekretaris"
                  />
                </div>

                <div className="rsp-field rsp-field--narrow">
                  <label htmlFor="osp-urutan">Urutan</label>
                  <input
                    id="osp-urutan"
                    type="number"
                    className="rsp-input"
                    value={form.urutan}
                    onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })}
                  />
                </div>

                <div className="rsp-field rsp-field--wide">
                  <label htmlFor="osp-jfung">Jabatan Fungsional</label>
                  <input
                    id="osp-jfung"
                    type="text"
                    className="rsp-input"
                    value={form.jabatanFungsional}
                    onChange={(e) => setForm({ ...form, jabatanFungsional: e.target.value })}
                    placeholder="Contoh: Pengelola Pengadaan Barang/Jasa Ahli Muda"
                  />
                </div>

                <div className="rsp-field rsp-field--wide">
                  <label htmlFor="osp-unit">Unit Kerja / Instansi</label>
                  <input
                    id="osp-unit"
                    type="text"
                    className="rsp-input"
                    value={form.unitKerja}
                    onChange={(e) => setForm({ ...form, unitKerja: e.target.value })}
                    placeholder="Contoh: Biro PBJ Setda Provinsi Riau"
                  />
                </div>

                <div className="rsp-field rsp-field--wide">
                  <label htmlFor="osp-desk">Profil / Deskripsi Singkat</label>
                  <textarea
                    id="osp-desk"
                    rows={3}
                    className="rsp-input"
                    value={form.deskripsi}
                    onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
                    placeholder="Opsional — tampil di halaman detail profil pengurus"
                  />
                </div>
              </div>

              <div className="rsp-footer">
                <button type="submit" className="adx-btn adx-btn--primary" disabled={saving || uploading}>
                  {saving ? 'Menyimpan...' : 'Simpan Pengurus'}
                </button>
                <button type="button" className="adx-btn" onClick={() => setFormOpen(false)}>
                  Batal
                </button>
              </div>
            </form>
          )}

          <p className="rsp-count">
            {loading ? 'Memuat data...' : `Menampilkan ${filteredMembers.length} dari ${members.length} pengurus`}
          </p>

          <div className="adx-table-scroll rsp-table-scroll">
            <table className="adx-table rsp-table">
              <thead>
                <tr>
                  <th style={{ width: '54px' }}>Foto</th>
                  <th>Nama Pengurus</th>
                  <th>Posisi / Divisi</th>
                  <th>Jabatan</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((m) => (
                  <tr key={m.dbId || m.id}>
                    <td>
                      {m.foto ? (
                        <img src={m.foto} alt={m.nama} className="osp-avatar" />
                      ) : (
                        <span className="osp-avatar osp-avatar--empty">{initials(m.nama)}</span>
                      )}
                    </td>
                    <td>
                      <span className="adx-person__name">{m.nama}</span>
                      {m.jabatanFungsional && (
                        <span className="rsp-note">{m.jabatanFungsional}</span>
                      )}
                    </td>
                    <td>
                      {m.level === 'ketua'
                        ? 'Pimpinan Utama'
                        : m.level === 'inti'
                          ? 'Pengurus Inti'
                          : m.divisionName || m.divisionId}
                    </td>
                    <td>
                      <span className="rsp-badge">{m.jabatan}</span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                        <Link
                          to={`/struktur/${m.slug || m.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="adx-btn adx-btn--xs"
                          title="Lihat profil di portal publik"
                        >
                          Lihat
                        </Link>
                        <button
                          type="button"
                          className="adx-btn adx-btn--xs"
                          onClick={() => openEditMember(m)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="adx-btn adx-btn--xs rsp-btn-danger"
                          onClick={() => handleDeleteMember(m)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredMembers.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: '#64748B', padding: '1.5rem' }}>
                      Tidak ada pengurus yang cocok dengan filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'divisions' && (
        <>
          {divFormOpen && divForm && (
            <form className="rsp-card" onSubmit={handleSaveDivision}>
              <div className="rsp-card__head">
                <h3>Edit Divisi: {divForm.kode}</h3>
                <button type="button" className="adx-btn adx-btn--xs" onClick={() => setDivFormOpen(false)}>
                  Tutup
                </button>
              </div>
              <div className="rsp-grid">
                <div className="rsp-field">
                  <label htmlFor="osp-div-kode">Kode</label>
                  <input
                    id="osp-div-kode"
                    type="text"
                    className="rsp-input"
                    required
                    value={divForm.kode}
                    onChange={(e) => setDivForm({ ...divForm, kode: e.target.value })}
                  />
                </div>
                <div className="rsp-field">
                  <label htmlFor="osp-div-nama">Nama Singkat *</label>
                  <input
                    id="osp-div-nama"
                    type="text"
                    className="rsp-input"
                    required
                    value={divForm.nama}
                    onChange={(e) => setDivForm({ ...divForm, nama: e.target.value })}
                  />
                </div>
                <div className="rsp-field rsp-field--wide">
                  <label htmlFor="osp-div-lengkap">Nama Lengkap *</label>
                  <input
                    id="osp-div-lengkap"
                    type="text"
                    className="rsp-input"
                    required
                    value={divForm.namaLengkap}
                    onChange={(e) => setDivForm({ ...divForm, namaLengkap: e.target.value })}
                  />
                </div>
                <div className="rsp-field rsp-field--wide">
                  <label htmlFor="osp-div-desk">Deskripsi Tugas Divisi</label>
                  <textarea
                    id="osp-div-desk"
                    rows={3}
                    className="rsp-input"
                    value={divForm.deskripsi}
                    onChange={(e) => setDivForm({ ...divForm, deskripsi: e.target.value })}
                  />
                </div>
              </div>
              <div className="rsp-footer">
                <button type="submit" className="adx-btn adx-btn--primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Divisi'}
                </button>
                <button type="button" className="adx-btn" onClick={() => setDivFormOpen(false)}>
                  Batal
                </button>
              </div>
            </form>
          )}

          <div className="adx-table-scroll rsp-table-scroll">
            <table className="adx-table rsp-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Divisi</th>
                  <th>Personel</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {divisions.map((d) => (
                  <tr key={d.id}>
                    <td><span className="rsp-badge">{d.kode}</span></td>
                    <td>
                      <span className="adx-person__name">{d.namaLengkap}</span>
                      <span className="rsp-note">{d.deskripsi}</span>
                    </td>
                    <td>{(d.anggota || []).length} orang</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="adx-btn adx-btn--xs"
                        onClick={() => openEditDivision(d)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
