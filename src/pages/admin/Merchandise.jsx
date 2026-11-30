import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import {
  deleteProductDb,
  EDITABLE_PRODUCT_CATEGORIES,
  fetchProductsFromDb,
  formatRupiah,
  getAllProducts,
  resetProductsToDefault,
  saveProductDb,
  toggleProductVisibilityDb,
  uploadProductPhoto,
} from '../../services/productStorage';
import './RegionStructurePanel.css';

const EMPTY_PRODUCT = {
  id: '',
  name: '',
  category: EDITABLE_PRODUCT_CATEGORIES[0] || 'Merchandise',
  productType: 'dijual',
  price: 0,
  sellerName: '',
  sellerContact: '',
  originRegion: 'Kota Pekanbaru',
  image: '',
  shortDescription: '',
  description: '',
  status: 'published',
};

/**
 * Merchandise — pengelolaan etalase produk lengkap (Tambah, Edit, Upload Foto, Visibilitas, Hapus)
 * terhubung ke Supabase dengan cadangan localStorage.
 */
export default function AdminMerchandise() {
  const [version, setVersion] = useState(0);
  const [products, setProducts] = useState(() => getAllProducts());
  const [source, setSource] = useState('local');
  const [notice, setNotice] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    fetchProductsFromDb().then(({ rows, source: src }) => {
      if (!active) return;
      if (Array.isArray(rows)) setProducts(rows);
      if (src) setSource(src);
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

  const openAdd = () => {
    setForm(EMPTY_PRODUCT);
    setFormOpen(true);
  };

  const openEdit = (p) => {
    setForm({
      id: p.id || '',
      name: p.name || '',
      category: p.category || EDITABLE_PRODUCT_CATEGORIES[0],
      productType: p.productType || 'dijual',
      price: p.price || 0,
      sellerName: p.sellerName || '',
      sellerContact: p.sellerContact || '',
      originRegion: p.originRegion || '',
      image: p.image || '',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      status: p.status || 'published',
    });
    setFormOpen(true);
  };

  const handleUploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    const res = await uploadProductPhoto(file);
    setUploading(false);
    if (!res.success) {
      flash('err', `Gagal unggah foto: ${res.message}`);
      return;
    }
    setForm((prev) => ({ ...prev, image: res.url }));
    flash('ok', 'Foto produk berhasil diunggah. Klik Simpan Produk untuk menyimpan.');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      flash('err', 'Nama produk wajib diisi.');
      return;
    }
    setSaving(true);
    const res = await saveProductDb(form);
    setSaving(false);
    if (!res.success) {
      flash('err', res.error || res.message || 'Gagal menyimpan produk.');
      return;
    }
    const wasEdit = Boolean(form.id);
    setFormOpen(false);
    reload();
    flash('ok', wasEdit ? 'Produk berhasil diperbarui.' : 'Produk baru berhasil ditambahkan.');
  };

  const handleToggle = async (p) => {
    const res = await toggleProductVisibilityDb(p.id, p.status);
    if (res.success) {
      reload();
      flash(
        'ok',
        res.newStatus === 'published'
          ? 'Produk ditampilkan di portal publik.'
          : 'Produk disembunyikan dari portal publik.'
      );
    }
  };

  const handleDelete = async (id) => {
    const res = await deleteProductDb(id);
    if (res.success) {
      reload();
      setConfirmDelete(null);
      flash('ok', 'Produk dihapus dari etalase.');
    }
  };

  const handleReset = () => {
    const res = resetProductsToDefault();
    if (res.success) {
      reload();
      flash('warn', 'Data etalase lokal dipulihkan ke daftar contoh awal.');
    }
  };

  const publishedCount = products.filter((p) => p.status === 'published').length;

  return (
    <div>
      <header className="adx-page-head">
        <div className="adx-page-head__main">
          <span className="adx-page-head__eyebrow">Etalase</span>
          <h1 className="adx-page-head__title">Merchandise &amp; Produk</h1>
          <p className="adx-page-head__desc">
            {products.length} produk terdaftar, {publishedCount} tampil di portal publik.
            Sumber data: <strong>{source === 'database' ? 'Supabase (Live)' : 'Lokal / Cadangan'}</strong>.
          </p>
        </div>
        <div className="adx-page-head__actions" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="adx-btn adx-btn--primary" onClick={openAdd}>
            <Icon name="plus" size={14} color="currentColor" />
            <span>Tambah Produk</span>
          </button>
          <button type="button" className="adx-btn" onClick={handleReset}>
            <Icon name="refresh" size={14} color="currentColor" />
            <span>Pulihkan Contoh</span>
          </button>
        </div>
      </header>

      {notice && (
        <div className={`adx-notice adx-notice--${notice.type}`} role="status">
          {notice.message}
        </div>
      )}

      {formOpen && (
        <form className="rsp-card" style={{ marginBottom: '1.5rem' }} onSubmit={handleSave}>
          <div className="rsp-card__head">
            <h3>{form.id ? 'Edit Produk Merchandise' : 'Tambah Produk Baru'}</h3>
            <button type="button" className="adx-btn adx-btn--xs" onClick={() => setFormOpen(false)}>
              Tutup
            </button>
          </div>

          <div className="rsp-grid">
            <div className="rsp-field rsp-field--wide">
              <label htmlFor="prd-name">Nama Produk *</label>
              <input
                id="prd-name"
                type="text"
                className="rsp-input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Polo Shirt Bordir Resmi IFPI Riau"
              />
            </div>

            <div className="rsp-field">
              <label htmlFor="prd-cat">Kategori</label>
              <select
                id="prd-cat"
                className="rsp-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {EDITABLE_PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="rsp-field">
              <label htmlFor="prd-type">Jenis Etalase</label>
              <select
                id="prd-type"
                className="rsp-input"
                value={form.productType}
                onChange={(e) => setForm({ ...form, productType: e.target.value })}
              >
                <option value="dijual">Dijual (Ada Harga)</option>
                <option value="dipamerkan">Hanya Dipamerkan</option>
              </select>
            </div>

            {form.productType === 'dijual' && (
              <div className="rsp-field">
                <label htmlFor="prd-price">Harga (Rp)</label>
                <input
                  id="prd-price"
                  type="number"
                  min={0}
                  className="rsp-input"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                />
              </div>
            )}

            <div className="rsp-field">
              <label htmlFor="prd-region">Wilayah Asal</label>
              <input
                id="prd-region"
                type="text"
                className="rsp-input"
                value={form.originRegion}
                onChange={(e) => setForm({ ...form, originRegion: e.target.value })}
                placeholder="Kota Pekanbaru / Kabupaten Siak"
              />
            </div>

            <div className="rsp-field">
              <label htmlFor="prd-seller">Nama Penjual / UMKM</label>
              <input
                id="prd-seller"
                type="text"
                className="rsp-input"
                value={form.sellerName}
                onChange={(e) => setForm({ ...form, sellerName: e.target.value })}
              />
            </div>

            <div className="rsp-field">
              <label htmlFor="prd-contact">Kontak / WhatsApp</label>
              <input
                id="prd-contact"
                type="text"
                className="rsp-input"
                value={form.sellerContact}
                onChange={(e) => setForm({ ...form, sellerContact: e.target.value })}
              />
            </div>

            <div className="rsp-field rsp-field--wide">
              <label htmlFor="prd-img">Foto Produk (Upload atau URL)</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {form.image && (
                  <img
                    src={form.image}
                    alt="Preview"
                    style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #CBD5E1' }}
                  />
                )}
                <input
                  id="prd-img"
                  type="text"
                  className="rsp-input"
                  style={{ flex: '1 1 240px' }}
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="/images/products/... atau unggah file di samping"
                />
                <label className="adx-btn" style={{ cursor: 'pointer' }}>
                  <Icon name="upload" size={14} color="currentColor" />
                  <span>{uploading ? 'Mengunggah...' : 'Unggah Foto'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    disabled={uploading}
                    onChange={handleUploadPhoto}
                  />
                </label>
              </div>
            </div>

            <div className="rsp-field rsp-field--wide">
              <label htmlFor="prd-short">Ringkasan Singkat</label>
              <input
                id="prd-short"
                type="text"
                className="rsp-input"
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              />
            </div>

            <div className="rsp-field rsp-field--wide">
              <label htmlFor="prd-desc">Deskripsi Lengkap</label>
              <textarea
                id="prd-desc"
                rows={3}
                className="rsp-input"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>

          <div className="rsp-footer">
            <button type="submit" className="adx-btn adx-btn--primary" disabled={saving || uploading}>
              {saving ? 'Menyimpan...' : 'Simpan Produk'}
            </button>
            <button type="button" className="adx-btn" onClick={() => setFormOpen(false)}>
              Batal
            </button>
          </div>
        </form>
      )}

      <section className="adx-panel">
        <div className="adx-table-scroll">
          <table className="adx-table">
            <thead>
              <tr>
                <th>Nama Produk</th>
                <th>Kategori</th>
                <th>Wilayah Asal</th>
                <th>Harga</th>
                <th>Status</th>
                <th data-align="center">Tindakan</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className="adx-subject">
                      <span className="adx-subject__title">{p.name}</span>
                      <span className="adx-subject__desc">{p.sellerName}</span>
                    </span>
                  </td>
                  <td>{p.category}</td>
                  <td>{p.originRegion}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {p.productType === 'dipamerkan' ? 'Dipamerkan' : formatRupiah(p.price)}
                  </td>
                  <td>
                    {p.status === 'published' ? (
                      <span className="adx-tag adx-tag--on">Tampil</span>
                    ) : (
                      <span className="adx-tag adx-tag--off">Disembunyikan</span>
                    )}
                  </td>
                  <td data-align="center" style={{ whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      className="adx-btn adx-btn--xs"
                      style={{ marginRight: '0.3rem' }}
                      onClick={() => openEdit(p)}
                    >
                      Edit
                    </button>
                    <button type="button" className="adx-btn adx-btn--xs" onClick={() => handleToggle(p)}>
                      {p.status === 'published' ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                    {confirmDelete === p.id ? (
                      <>
                        <button
                          type="button"
                          className="adx-btn adx-btn--xs"
                          style={{ marginLeft: '0.3rem', color: '#B8202D', borderColor: '#B8202D' }}
                          onClick={() => handleDelete(p.id)}
                        >
                          Yakin hapus
                        </button>
                        <button
                          type="button"
                          className="adx-btn adx-btn--xs"
                          style={{ marginLeft: '0.25rem' }}
                          onClick={() => setConfirmDelete(null)}
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="adx-btn adx-btn--xs adx-btn--quiet"
                        style={{ marginLeft: '0.3rem' }}
                        onClick={() => setConfirmDelete(p.id)}
                      >
                        Hapus
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {products.length === 0 && (
            <div className="adx-empty">
              <p className="adx-empty__title">Etalase kosong</p>
              <p className="adx-empty__desc">Tambah produk baru atau pulihkan data contoh.</p>
              <button type="button" className="adx-btn" onClick={handleReset}>Pulihkan Contoh</button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
