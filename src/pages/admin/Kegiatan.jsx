import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import {
  deleteAgendaDb,
  deleteGalleryDb,
  deleteProgramDb,
  fetchAgendasFromDb,
  fetchGalleryFromDb,
  fetchProgramsFromDb,
  getLocalAgendas,
  getLocalGallery,
  getLocalPrograms,
  saveAgendaDb,
  saveGalleryDb,
  saveProgramDb,
  uploadGalleryPhoto,
} from '../../services/activitiesService';
import './RegionStructurePanel.css';

const DIVISI_OPTIONS = [
  { kode: 'div-1', label: 'Divisi I — Hukum' },
  { kode: 'div-2', label: 'Divisi II — Kesejahteraan Anggota' },
  { kode: 'div-3', label: 'Divisi III — Humas dan Kemitraan' },
  { kode: 'div-4', label: 'Divisi IV — Pengembangan Profesi' },
  { kode: 'div-5', label: 'Divisi V — Diklat' },
];

const EMPTY_PROGRAM = {
  id: '',
  nama: '',
  divisi: 'Divisi I — Hukum',
  divisiKode: 'div-1',
  ketuaDivisi: '',
  periode: '2027–2032',
  status: 'Aktif',
  deskripsi: '',
  urutan: 1,
};

const EMPTY_AGENDA = {
  id: '',
  nama: '',
  tanggal: '',
  hari: '',
  waktu: '',
  lokasi: '',
  kategori: 'Rapat Kerja',
  penyelenggara: 'Sekretariat DPW IFPI Riau',
  status: 'Akan Datang',
  deskripsi: '',
  urutan: 1,
};

const EMPTY_GALERI = {
  id: '',
  judul: '',
  kategori: 'Dokumentasi',
  tanggal: '',
  foto: '',
  keterangan: '',
  urutan: 1,
};

export default function AdminKegiatan() {
  const [activeTab, setActiveTab] = useState('program'); // 'program' | 'agenda' | 'galeri'
  const [version, setVersion] = useState(0);

  const [programs, setPrograms] = useState(() => getLocalPrograms());
  const [agendas, setAgendas] = useState(() => getLocalAgendas());
  const [gallery, setGallery] = useState(() => getLocalGallery());

  const [source, setSource] = useState('local');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [programForm, setProgramForm] = useState(EMPTY_PROGRAM);
  const [agendaForm, setAgendaForm] = useState(EMPTY_AGENDA);
  const [galeriForm, setGaleriForm] = useState(EMPTY_GALERI);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null); // { tab, id, title }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchProgramsFromDb(),
      fetchAgendasFromDb(),
      fetchGalleryFromDb(),
    ]).then(([pRes, aRes, gRes]) => {
      if (!active) return;
      if (Array.isArray(pRes.rows)) setPrograms(pRes.rows);
      if (Array.isArray(aRes.rows)) setAgendas(aRes.rows);
      if (Array.isArray(gRes.rows)) setGallery(gRes.rows);

      if (pRes.source === 'supabase' || aRes.source === 'supabase' || gRes.source === 'supabase') {
        setSource('supabase');
      } else {
        setSource('local');
      }
    });
    return () => {
      active = false;
    };
  }, [version]);

  const reload = () => setVersion((v) => v + 1);

  const flash = (type, message) => {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 5000);
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setFormOpen(false);
    setConfirmDelete(null);
    setSearch('');
  };

  /* ---------- Handlers Buka Form Tambah / Edit ---------- */
  const openAdd = () => {
    if (activeTab === 'program') {
      setProgramForm({ ...EMPTY_PROGRAM, urutan: programs.length + 1 });
    } else if (activeTab === 'agenda') {
      setAgendaForm({ ...EMPTY_AGENDA, urutan: agendas.length + 1 });
    } else {
      setGaleriForm({ ...EMPTY_GALERI, urutan: gallery.length + 1 });
    }
    setFormOpen(true);
  };

  const openEditProgram = (item) => {
    setProgramForm({
      id: item.id || '',
      nama: item.nama || '',
      divisi: item.divisi || 'Divisi I — Hukum',
      divisiKode: item.divisiKode || 'div-1',
      ketuaDivisi: item.ketuaDivisi || '',
      periode: item.periode || '2027–2032',
      status: item.status || 'Aktif',
      deskripsi: item.deskripsi || '',
      urutan: item.urutan || 1,
      kegiatan: item.kegiatan || [],
      kpi: item.kpi || [],
    });
    setFormOpen(true);
  };

  const openEditAgenda = (item) => {
    setAgendaForm({
      id: item.id || '',
      nama: item.nama || '',
      tanggal: item.tanggal || '',
      hari: item.hari || '',
      waktu: item.waktu || '',
      lokasi: item.lokasi || '',
      kategori: item.kategori || 'Rapat Kerja',
      penyelenggara: item.penyelenggara || 'Sekretariat DPW IFPI Riau',
      status: item.status || 'Akan Datang',
      deskripsi: item.deskripsi || '',
      urutan: item.urutan || 1,
    });
    setFormOpen(true);
  };

  const openEditGaleri = (item) => {
    setGaleriForm({
      id: item.id || '',
      judul: item.judul || '',
      kategori: item.kategori || 'Dokumentasi',
      tanggal: item.tanggal || '',
      foto: item.foto || '',
      keterangan: item.keterangan || '',
      urutan: item.urutan || 1,
    });
    setFormOpen(true);
  };

  /* ---------- Handlers Simpan ---------- */
  const handleSaveProgram = async (e) => {
    e.preventDefault();
    if (!programForm.nama.trim()) {
      flash('err', 'Nama program kerja wajib diisi.');
      return;
    }
    setSaving(true);
    const res = await saveProgramDb(programForm);
    setSaving(false);
    if (res.ok) {
      flash(
        'ok',
        programForm.id
          ? 'Program kerja berhasil diperbarui.'
          : 'Program kerja baru berhasil ditambahkan.'
      );
      setFormOpen(false);
      reload();
    } else {
      flash('err', res.error || 'Gagal menyimpan program kerja.');
    }
  };

  const handleSaveAgenda = async (e) => {
    e.preventDefault();
    if (!agendaForm.nama.trim() || !agendaForm.tanggal.trim()) {
      flash('err', 'Nama agenda dan tanggal wajib diisi.');
      return;
    }
    setSaving(true);
    const res = await saveAgendaDb(agendaForm);
    setSaving(false);
    if (res.ok) {
      flash(
        'ok',
        agendaForm.id
          ? 'Agenda kegiatan berhasil diperbarui.'
          : 'Agenda kegiatan baru berhasil ditambahkan.'
      );
      setFormOpen(false);
      reload();
    } else {
      flash('err', res.error || 'Gagal menyimpan agenda kegiatan.');
    }
  };

  const handleSaveGaleri = async (e) => {
    e.preventDefault();
    if (!galeriForm.judul.trim() || !galeriForm.foto.trim()) {
      flash('err', 'Judul dan foto dokumentasi wajib diisi.');
      return;
    }
    setSaving(true);
    const res = await saveGalleryDb(galeriForm);
    setSaving(false);
    if (res.ok) {
      flash(
        'ok',
        galeriForm.id
          ? 'Foto galeri berhasil diperbarui.'
          : 'Foto galeri baru berhasil ditambahkan.'
      );
      setFormOpen(false);
      reload();
    } else {
      flash('err', res.error || 'Gagal menyimpan foto galeri.');
    }
  };

  const handleUploadFoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const res = await uploadGalleryPhoto(file);
    setUploading(false);
    if (res.ok && res.url) {
      setGaleriForm((prev) => ({ ...prev, foto: res.url }));
      flash('ok', 'Foto berhasil diunggah.');
    } else {
      flash('err', res.error || 'Gagal mengunggah foto.');
    }
  };

  /* ---------- Handler Hapus ---------- */
  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const { tab, id } = confirmDelete;
    let res;
    if (tab === 'program') res = await deleteProgramDb(id);
    else if (tab === 'agenda') res = await deleteAgendaDb(id);
    else res = await deleteGalleryDb(id);

    setConfirmDelete(null);
    if (res.ok) {
      flash('ok', 'Data berhasil dihapus.');
      reload();
    } else {
      flash('err', res.error || 'Gagal menghapus data.');
    }
  };

  /* ---------- Filter Pencarian ---------- */
  const filteredPrograms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return programs;
    return programs.filter(
      (p) =>
        (p.nama || '').toLowerCase().includes(q) ||
        (p.divisi || '').toLowerCase().includes(q) ||
        (p.ketuaDivisi || '').toLowerCase().includes(q)
    );
  }, [programs, search]);

  const filteredAgendas = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return agendas;
    return agendas.filter(
      (a) =>
        (a.nama || '').toLowerCase().includes(q) ||
        (a.kategori || '').toLowerCase().includes(q) ||
        (a.lokasi || '').toLowerCase().includes(q)
    );
  }, [agendas, search]);

  const filteredGallery = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return gallery;
    return gallery.filter(
      (g) =>
        (g.judul || '').toLowerCase().includes(q) ||
        (g.kategori || '').toLowerCase().includes(q)
    );
  }, [gallery, search]);

  const activeProgramsCount = programs.filter(
    (p) => p.status === 'Aktif' || p.status === 'Berjalan'
  ).length;

  return (
    <div>
      <header className="adx-page-head">
        <div className="adx-page-head__main">
          <span className="adx-page-head__eyebrow">Data Organisasi</span>
          <h1 className="adx-page-head__title">Kegiatan &amp; Agenda</h1>
          <p className="adx-page-head__desc">
            Kelola program kerja, agenda kegiatan, dan galeri dokumentasi DPW IFPI Provinsi Riau.
            Sumber data aktif:{' '}
            <strong>
              {source === 'supabase' ? 'Supabase (Live)' : 'Lokal (Cadangan / Belum Terhubung Tabel)'}
            </strong>
          </p>
        </div>
        <div className="adx-page-head__actions">
          <Link to="/kegiatan" target="_blank" rel="noopener noreferrer" className="adx-btn adx-btn--outline">
            <Icon name="external-link" size={14} color="currentColor" />
            <span>Lihat di Portal</span>
          </Link>
          <button type="button" className="adx-btn adx-btn--primary" onClick={openAdd}>
            <Icon name="plus" size={14} color="currentColor" />
            <span>
              Tambah{' '}
              {activeTab === 'program'
                ? 'Program'
                : activeTab === 'agenda'
                ? 'Agenda'
                : 'Galeri'}
            </span>
          </button>
        </div>
      </header>

      {/* KPI Ringkas */}
      <section className="adx-kpis" style={{ marginBottom: '1.25rem' }}>
        <div className="adx-kpi adx-kpi--total">
          <span className="adx-kpi__label">Program Kerja</span>
          <span className="adx-kpi__value">{programs.length}</span>
          <span className="adx-kpi__note">Rencana strategis divisi</span>
        </div>
        <div className="adx-kpi adx-kpi--baru">
          <span className="adx-kpi__label">Agenda Terjadwal</span>
          <span className="adx-kpi__value">{agendas.length}</span>
          <span className="adx-kpi__note">Rakerwil, bimtek, forum</span>
        </div>
        <div className="adx-kpi adx-kpi--proses">
          <span className="adx-kpi__label">Dokumentasi</span>
          <span className="adx-kpi__value">{gallery.length}</span>
          <span className="adx-kpi__note">Foto kegiatan resmi</span>
        </div>
        <div className="adx-kpi adx-kpi--selesai">
          <span className="adx-kpi__label">Program Aktif</span>
          <span className="adx-kpi__value">{activeProgramsCount}</span>
          <span className="adx-kpi__note">Status aktif / berjalan</span>
        </div>
      </section>

      {/* Notifikasi */}
      {notice && (
        <div
          className={`rsp-alert ${notice.type === 'ok' ? 'rsp-alert--ok' : 'rsp-alert--err'}`}
          role="status"
          style={{ marginBottom: '1rem' }}
        >
          <span>{notice.message}</span>
        </div>
      )}

      {/* Subtab Navigasi */}
      <div className="adx-subtabs" role="tablist" aria-label="Bagian Kegiatan">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'program'}
          className={`adx-subtab ${activeTab === 'program' ? 'is-active' : ''}`}
          onClick={() => switchTab('program')}
        >
          <Icon name="briefcase" size={15} color="currentColor" />
          <span>Program Kerja</span>
          <span className="adx-subtab__badge">{programs.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'agenda'}
          className={`adx-subtab ${activeTab === 'agenda' ? 'is-active' : ''}`}
          onClick={() => switchTab('agenda')}
        >
          <Icon name="calendar" size={15} color="currentColor" />
          <span>Agenda Terjadwal</span>
          <span className="adx-subtab__badge">{agendas.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'galeri'}
          className={`adx-subtab ${activeTab === 'galeri' ? 'is-active' : ''}`}
          onClick={() => switchTab('galeri')}
        >
          <Icon name="image" size={15} color="currentColor" />
          <span>Galeri Dokumentasi</span>
          <span className="adx-subtab__badge">{gallery.length}</span>
        </button>
      </div>

      {/* Form Tambah / Edit Program Kerja */}
      {formOpen && activeTab === 'program' && (
        <form className="adx-form-panel adx-form-panel--accent" onSubmit={handleSaveProgram} style={{ marginBottom: '1.25rem' }}>
          <h3 className="adx-form-panel__title">
            {programForm.id ? 'Edit Program Kerja' : 'Tambah Program Kerja Baru'}
          </h3>
          <div className="rsp-form-grid">
            <div className="rsp-field rsp-field--full">
              <label>Nama Program Kerja *</label>
              <input
                type="text"
                value={programForm.nama}
                onChange={(e) => setProgramForm({ ...programForm, nama: e.target.value })}
                placeholder="Contoh: Program Kerja Divisi I — Hukum"
                required
              />
            </div>

            <div className="rsp-field">
              <label>Divisi Pelaksana *</label>
              <select
                value={programForm.divisiKode}
                onChange={(e) => {
                  const opt = DIVISI_OPTIONS.find((d) => d.kode === e.target.value);
                  setProgramForm({
                    ...programForm,
                    divisiKode: e.target.value,
                    divisi: opt ? opt.label : programForm.divisi,
                  });
                }}
              >
                {DIVISI_OPTIONS.map((d) => (
                  <option key={d.kode} value={d.kode}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="rsp-field">
              <label>Ketua Divisi</label>
              <input
                type="text"
                value={programForm.ketuaDivisi}
                onChange={(e) => setProgramForm({ ...programForm, ketuaDivisi: e.target.value })}
                placeholder="Nama ketua divisi"
              />
            </div>

            <div className="rsp-field">
              <label>Periode</label>
              <input
                type="text"
                value={programForm.periode}
                onChange={(e) => setProgramForm({ ...programForm, periode: e.target.value })}
                placeholder="2027–2032"
              />
            </div>

            <div className="rsp-field">
              <label>Status</label>
              <select
                value={programForm.status}
                onChange={(e) => setProgramForm({ ...programForm, status: e.target.value })}
              >
                <option value="Aktif">Aktif</option>
                <option value="Berjalan">Berjalan</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>

            <div className="rsp-field">
              <label>Urutan Tampil</label>
              <input
                type="number"
                min={1}
                value={programForm.urutan}
                onChange={(e) => setProgramForm({ ...programForm, urutan: Number(e.target.value) || 1 })}
              />
            </div>

            <div className="rsp-field rsp-field--full">
              <label>Deskripsi Singkat</label>
              <textarea
                rows={3}
                value={programForm.deskripsi}
                onChange={(e) => setProgramForm({ ...programForm, deskripsi: e.target.value })}
                placeholder="Penjelasan ringkas sasaran program kerja..."
              />
            </div>
          </div>

          <div className="rsp-form-actions">
            <button type="submit" className="adx-btn adx-btn--primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Program'}
            </button>
            <button type="button" className="adx-btn adx-btn--quiet" onClick={() => setFormOpen(false)}>
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Form Tambah / Edit Agenda */}
      {formOpen && activeTab === 'agenda' && (
        <form className="adx-form-panel adx-form-panel--accent" onSubmit={handleSaveAgenda} style={{ marginBottom: '1.25rem' }}>
          <h3 className="adx-form-panel__title">
            {agendaForm.id ? 'Edit Agenda Kegiatan' : 'Tambah Agenda Kegiatan Baru'}
          </h3>
          <div className="rsp-form-grid">
            <div className="rsp-field rsp-field--full">
              <label>Nama Agenda *</label>
              <input
                type="text"
                value={agendaForm.nama}
                onChange={(e) => setAgendaForm({ ...agendaForm, nama: e.target.value })}
                placeholder="Contoh: Rapat Kerja Wilayah (Rakerwil) I DPW IFPI Riau"
                required
              />
            </div>

            <div className="rsp-field">
              <label>Tanggal *</label>
              <input
                type="text"
                value={agendaForm.tanggal}
                onChange={(e) => setAgendaForm({ ...agendaForm, tanggal: e.target.value })}
                placeholder="Contoh: 24 April 2027"
                required
              />
            </div>

            <div className="rsp-field">
              <label>Hari</label>
              <input
                type="text"
                value={agendaForm.hari}
                onChange={(e) => setAgendaForm({ ...agendaForm, hari: e.target.value })}
                placeholder="Contoh: Sabtu"
              />
            </div>

            <div className="rsp-field">
              <label>Waktu</label>
              <input
                type="text"
                value={agendaForm.waktu}
                onChange={(e) => setAgendaForm({ ...agendaForm, waktu: e.target.value })}
                placeholder="08.30 – 16.30 WIB"
              />
            </div>

            <div className="rsp-field">
              <label>Kategori</label>
              <select
                value={agendaForm.kategori}
                onChange={(e) => setAgendaForm({ ...agendaForm, kategori: e.target.value })}
              >
                <option value="Rapat Kerja">Rapat Kerja</option>
                <option value="Workshop">Workshop</option>
                <option value="Forum Diskusi">Forum Diskusi</option>
                <option value="Bimbingan Teknis">Bimbingan Teknis</option>
                <option value="Seminar">Seminar</option>
              </select>
            </div>

            <div className="rsp-field">
              <label>Status</label>
              <select
                value={agendaForm.status}
                onChange={(e) => setAgendaForm({ ...agendaForm, status: e.target.value })}
              >
                <option value="Akan Datang">Akan Datang</option>
                <option value="Sedang Berlangsung">Sedang Berlangsung</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>

            <div className="rsp-field">
              <label>Penyelenggara</label>
              <input
                type="text"
                value={agendaForm.penyelenggara}
                onChange={(e) => setAgendaForm({ ...agendaForm, penyelenggara: e.target.value })}
                placeholder="Sekretariat DPW IFPI Riau"
              />
            </div>

            <div className="rsp-field rsp-field--full">
              <label>Lokasi</label>
              <input
                type="text"
                value={agendaForm.lokasi}
                onChange={(e) => setAgendaForm({ ...agendaForm, lokasi: e.target.value })}
                placeholder="Alamat atau tautan daring kegiatan"
              />
            </div>

            <div className="rsp-field rsp-field--full">
              <label>Deskripsi Agenda</label>
              <textarea
                rows={3}
                value={agendaForm.deskripsi}
                onChange={(e) => setAgendaForm({ ...agendaForm, deskripsi: e.target.value })}
                placeholder="Rincian pelaksanaan agenda..."
              />
            </div>
          </div>

          <div className="rsp-form-actions">
            <button type="submit" className="adx-btn adx-btn--primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Agenda'}
            </button>
            <button type="button" className="adx-btn adx-btn--quiet" onClick={() => setFormOpen(false)}>
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Form Tambah / Edit Galeri */}
      {formOpen && activeTab === 'galeri' && (
        <form className="adx-form-panel adx-form-panel--accent" onSubmit={handleSaveGaleri} style={{ marginBottom: '1.25rem' }}>
          <h3 className="adx-form-panel__title">
            {galeriForm.id ? 'Edit Dokumentasi Galeri' : 'Tambah Dokumentasi Galeri Baru'}
          </h3>
          <div className="rsp-form-grid">
            <div className="rsp-field rsp-field--full">
              <label>Judul Foto / Dokumentasi *</label>
              <input
                type="text"
                value={galeriForm.judul}
                onChange={(e) => setGaleriForm({ ...galeriForm, judul: e.target.value })}
                placeholder="Contoh: Rapat Koordinasi DPW IFPI Provinsi Riau"
                required
              />
            </div>

            <div className="rsp-field">
              <label>Kategori</label>
              <input
                type="text"
                value={galeriForm.kategori}
                onChange={(e) => setGaleriForm({ ...galeriForm, kategori: e.target.value })}
                placeholder="Pelantikan Pengurus / Kemitraan / Fasilitas"
              />
            </div>

            <div className="rsp-field">
              <label>Tanggal / Tahun</label>
              <input
                type="text"
                value={galeriForm.tanggal}
                onChange={(e) => setGaleriForm({ ...galeriForm, tanggal: e.target.value })}
                placeholder="Contoh: 2027 atau 12-11-2026"
              />
            </div>

            <div className="rsp-field rsp-field--full">
              <label>Unggah Foto atau Masukkan URL *</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
                <input
                  type="text"
                  value={galeriForm.foto}
                  onChange={(e) => setGaleriForm({ ...galeriForm, foto: e.target.value })}
                  placeholder="/images/... atau URL gambar"
                  style={{ flex: '1 1 240px' }}
                  required
                />
                <label className="adx-btn adx-btn--outline" style={{ cursor: 'pointer' }}>
                  <Icon name="upload" size={14} color="currentColor" />
                  <span>{uploading ? 'Mengunggah...' : 'Pilih Foto'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadFoto}
                    style={{ display: 'none' }}
                    disabled={uploading}
                  />
                </label>
              </div>
              {galeriForm.foto && (
                <div style={{ marginTop: '0.6rem' }}>
                  <img
                    src={galeriForm.foto}
                    alt="Pratinjau"
                    style={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid #e2e8f0' }}
                  />
                </div>
              )}
            </div>

            <div className="rsp-field rsp-field--full">
              <label>Keterangan</label>
              <textarea
                rows={3}
                value={galeriForm.keterangan}
                onChange={(e) => setGaleriForm({ ...galeriForm, keterangan: e.target.value })}
                placeholder="Keterangan singkat dokumentasi..."
              />
            </div>
          </div>

          <div className="rsp-form-actions">
            <button type="submit" className="adx-btn adx-btn--primary" disabled={saving || uploading}>
              {saving ? 'Menyimpan...' : 'Simpan Galeri'}
            </button>
            <button type="button" className="adx-btn adx-btn--quiet" onClick={() => setFormOpen(false)}>
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Konfirmasi Hapus */}
      {confirmDelete && (
        <div className="rsp-confirm" role="alertdialog" style={{ marginBottom: '1rem' }}>
          <p style={{ margin: 0 }}>
            Hapus data <strong>{confirmDelete.title}</strong> secara permanen?
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="adx-btn adx-btn--danger adx-btn--xs" onClick={handleConfirmDelete}>
              Ya, Hapus
            </button>
            <button type="button" className="adx-btn adx-btn--quiet adx-btn--xs" onClick={() => setConfirmDelete(null)}>
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Panel Daftar + Pencarian */}
      <section className="adx-panel">
        <div className="adx-panel__head" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 className="adx-panel__title">
              {activeTab === 'program'
                ? 'Daftar Program Kerja'
                : activeTab === 'agenda'
                ? 'Daftar Agenda Terjadwal'
                : 'Daftar Galeri Dokumentasi'}
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari data..."
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                minWidth: 200,
              }}
            />
          </div>
        </div>

        {/* TAB 1: PROGRAM KERJA */}
        {activeTab === 'program' && (
          <>
            <div className="adx-desktop-table adx-table-scroll">
              <table className="adx-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Nama Program Kerja</th>
                    <th>Divisi &amp; Ketua</th>
                    <th>Periode</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPrograms.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                        Belum ada data program kerja.
                      </td>
                    </tr>
                  ) : (
                    filteredPrograms.map((prog, idx) => (
                      <tr key={prog.id}>
                        <td>{idx + 1}</td>
                        <td>
                          <strong>{prog.nama}</strong>
                          {prog.deskripsi && (
                            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 2 }}>
                              {prog.deskripsi.slice(0, 90)}
                              {prog.deskripsi.length > 90 ? '...' : ''}
                            </div>
                          )}
                        </td>
                        <td>
                          <div>{prog.divisi}</div>
                          {prog.ketuaDivisi && (
                            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                              Ketua: {prog.ketuaDivisi}
                            </div>
                          )}
                        </td>
                        <td>{prog.periode || '2027–2032'}</td>
                        <td>
                          <span
                            className={
                              prog.status === 'Aktif' || prog.status === 'Berjalan'
                                ? 'adx-tag adx-tag--on'
                                : 'adx-tag adx-tag--off'
                            }
                          >
                            {prog.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="adx-btn adx-btn--outline adx-btn--xs"
                              onClick={() => openEditProgram(prog)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="adx-btn adx-btn--danger adx-btn--xs"
                              onClick={() =>
                                setConfirmDelete({ tab: 'program', id: prog.id, title: prog.nama })
                              }
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="adx-mobile-cards">
              {filteredPrograms.map((prog) => (
                <article key={prog.id} className="adx-mcard">
                  <div className="adx-mcard__top">
                    <span className="adx-mcard__meta">{prog.divisi}</span>
                    <span
                      className={
                        prog.status === 'Aktif' || prog.status === 'Berjalan'
                          ? 'adx-tag adx-tag--on'
                          : 'adx-tag adx-tag--off'
                      }
                    >
                      {prog.status}
                    </span>
                  </div>
                  <h3 className="adx-mcard__title">{prog.nama}</h3>
                  <div className="adx-mcard__meta">
                    Periode: {prog.periode || '2027–2032'}
                    {prog.ketuaDivisi ? ` · Ketua: ${prog.ketuaDivisi}` : ''}
                  </div>
                  <div className="adx-mcard__foot">
                    <button
                      type="button"
                      className="adx-btn adx-btn--outline adx-btn--xs"
                      onClick={() => openEditProgram(prog)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="adx-btn adx-btn--danger adx-btn--xs"
                      onClick={() =>
                        setConfirmDelete({ tab: 'program', id: prog.id, title: prog.nama })
                      }
                    >
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {/* TAB 2: AGENDA TERJADWAL */}
        {activeTab === 'agenda' && (
          <>
            <div className="adx-desktop-table adx-table-scroll">
              <table className="adx-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Nama Agenda</th>
                    <th>Tanggal &amp; Waktu</th>
                    <th>Lokasi</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAgendas.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                        Belum ada data agenda kegiatan.
                      </td>
                    </tr>
                  ) : (
                    filteredAgendas.map((agenda, idx) => (
                      <tr key={agenda.id}>
                        <td>{idx + 1}</td>
                        <td>
                          <strong>{agenda.nama}</strong>
                          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 2 }}>
                            {agenda.kategori} · {agenda.penyelenggara}
                          </div>
                        </td>
                        <td>
                          <div>{agenda.tanggal}</div>
                          {(agenda.hari || agenda.waktu) && (
                            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                              {[agenda.hari, agenda.waktu].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </td>
                        <td style={{ maxWidth: 260 }}>{agenda.lokasi || '-'}</td>
                        <td>
                          <span
                            className={
                              agenda.status === 'Selesai'
                                ? 'adx-tag adx-tag--off'
                                : 'adx-tag adx-tag--on'
                            }
                          >
                            {agenda.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="adx-btn adx-btn--outline adx-btn--xs"
                              onClick={() => openEditAgenda(agenda)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="adx-btn adx-btn--danger adx-btn--xs"
                              onClick={() =>
                                setConfirmDelete({ tab: 'agenda', id: agenda.id, title: agenda.nama })
                              }
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="adx-mobile-cards">
              {filteredAgendas.map((agenda) => (
                <article key={agenda.id} className="adx-mcard">
                  <div className="adx-mcard__top">
                    <span className="adx-mcard__meta">{agenda.kategori}</span>
                    <span
                      className={
                        agenda.status === 'Selesai'
                          ? 'adx-tag adx-tag--off'
                          : 'adx-tag adx-tag--on'
                      }
                    >
                      {agenda.status}
                    </span>
                  </div>
                  <h3 className="adx-mcard__title">{agenda.nama}</h3>
                  <div className="adx-mcard__meta">
                    {agenda.tanggal}
                    {agenda.waktu ? ` · ${agenda.waktu}` : ''}
                    {agenda.lokasi ? ` · ${agenda.lokasi}` : ''}
                  </div>
                  <div className="adx-mcard__foot">
                    <button
                      type="button"
                      className="adx-btn adx-btn--outline adx-btn--xs"
                      onClick={() => openEditAgenda(agenda)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="adx-btn adx-btn--danger adx-btn--xs"
                      onClick={() =>
                        setConfirmDelete({ tab: 'agenda', id: agenda.id, title: agenda.nama })
                      }
                    >
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {/* TAB 3: GALERI DOKUMENTASI */}
        {activeTab === 'galeri' && (
          <>
            <div className="adx-desktop-table adx-table-scroll">
              <table className="adx-table">
                <thead>
                  <tr>
                    <th>Foto</th>
                    <th>Judul Dokumentasi</th>
                    <th>Kategori</th>
                    <th>Tanggal</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGallery.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                        Belum ada foto dokumentasi.
                      </td>
                    </tr>
                  ) : (
                    filteredGallery.map((item) => (
                      <tr key={item.id}>
                        <td style={{ width: 88 }}>
                          <img
                            src={item.foto}
                            alt={item.judul}
                            style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 6, border: '1px solid #e2e8f0' }}
                          />
                        </td>
                        <td>
                          <strong>{item.judul}</strong>
                          {item.keterangan && (
                            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 2 }}>
                              {item.keterangan.slice(0, 90)}
                              {item.keterangan.length > 90 ? '...' : ''}
                            </div>
                          )}
                        </td>
                        <td>{item.kategori}</td>
                        <td>{item.tanggal || '-'}</td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="adx-btn adx-btn--outline adx-btn--xs"
                              onClick={() => openEditGaleri(item)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="adx-btn adx-btn--danger adx-btn--xs"
                              onClick={() =>
                                setConfirmDelete({ tab: 'galeri', id: item.id, title: item.judul })
                              }
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="adx-mobile-cards">
              {filteredGallery.map((item) => (
                <article key={item.id} className="adx-mcard">
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <img
                      src={item.foto}
                      alt={item.judul}
                      style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                    />
                    <div>
                      <div className="adx-mcard__meta">
                        {item.kategori} {item.tanggal ? `· ${item.tanggal}` : ''}
                      </div>
                      <h3 className="adx-mcard__title">{item.judul}</h3>
                    </div>
                  </div>
                  <div className="adx-mcard__foot">
                    <button
                      type="button"
                      className="adx-btn adx-btn--outline adx-btn--xs"
                      onClick={() => openEditGaleri(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="adx-btn adx-btn--danger adx-btn--xs"
                      onClick={() =>
                        setConfirmDelete({ tab: 'galeri', id: item.id, title: item.judul })
                      }
                    >
                      Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
