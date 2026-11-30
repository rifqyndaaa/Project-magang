import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import { ORG_METADATA } from '../../data/orgData';
import { fetchOrgStructure, staticOrgStructure } from '../../services/orgDataService';
import OrgStructurePanel from './OrgStructurePanel';

/**
 * Struktur Organisasi — dipisahkan menjadi dua ruang kerja:
 * 1. Kelola Pengurus & Divisi (CRUD + Upload Foto ke Supabase)
 * 2. Ringkasan Struktur & SK (Ikhtisar eksekutif)
 */
export default function AdminOrganisasi() {
  const [activeTab, setActiveTab] = useState('kelola'); // 'kelola' | 'ringkasan'
  const [orgData, setOrgData] = useState(() => staticOrgStructure());
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchOrgStructure().then((res) => {
      if (!active) return;
      setOrgData(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const { ketua, pengurusInti, divisi, allMembers, source } = orgData;
  const totalAnggota = allMembers.length;

  return (
    <div>
      <header className="adx-page-head">
        <div className="adx-page-head__main">
          <span className="adx-page-head__eyebrow">Data Organisasi</span>
          <h1 className="adx-page-head__title">Struktur Organisasi DPW IFPI</h1>
          <p className="adx-page-head__desc">
            {ORG_METADATA.description} Kelola pimpinan, pengurus inti, foto profil, dan divisi kerja.
          </p>
        </div>
        <div className="adx-page-head__actions">
          <Link to="/struktur" target="_blank" rel="noopener noreferrer" className="adx-btn">
            <Icon name="external-link" size={14} color="currentColor" />
            <span>Lihat di Portal Publik</span>
          </Link>
        </div>
      </header>

      <div className="adx-subtabs" role="tablist" aria-label="Bagian Struktur Organisasi">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'kelola'}
          className={`adx-subtab ${activeTab === 'kelola' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('kelola')}
        >
          <Icon name="edit" size={15} color="currentColor" />
          <span>Kelola Pengurus &amp; Divisi</span>
          <span className="adx-subtab__badge">{totalAnggota}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ringkasan'}
          className={`adx-subtab ${activeTab === 'ringkasan' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('ringkasan')}
        >
          <Icon name="shield" size={15} color="currentColor" />
          <span>Ringkasan Struktur &amp; SK</span>
          <span className="adx-subtab__badge">{divisi.length} Divisi</span>
        </button>
      </div>

      {activeTab === 'kelola' && (
        <OrgStructurePanel
          divisions={divisi}
          members={allMembers}
          loading={loading}
          source={source}
          onChanged={() => setReloadKey((k) => k + 1)}
        />
      )}

      {activeTab === 'ringkasan' && (
        <>
          <div className="adx-kpis" style={{ marginBottom: '1.5rem' }}>
            <div className="adx-kpi adx-kpi--total">
              <span className="adx-kpi__label">Total Pengurus</span>
              <span className="adx-kpi__value">{totalAnggota}</span>
              <span className="adx-kpi__note">Seluruh personel terdata</span>
            </div>
            <div className="adx-kpi adx-kpi--baru">
              <span className="adx-kpi__label">Pengurus Harian</span>
              <span className="adx-kpi__value">{1 + pengurusInti.length}</span>
              <span className="adx-kpi__note">Ketua &amp; pengurus inti</span>
            </div>
            <div className="adx-kpi adx-kpi--proses">
              <span className="adx-kpi__label">Divisi Bidang</span>
              <span className="adx-kpi__value">{divisi.length}</span>
              <span className="adx-kpi__note">Unit kerja organisasi</span>
            </div>
            <div className="adx-kpi adx-kpi--selesai">
              <span className="adx-kpi__label">Masa Khidmat</span>
              <span className="adx-kpi__value" style={{ fontSize: '1.35rem' }}>{ORG_METADATA.period}</span>
              <span className="adx-kpi__note">Surat Keputusan Resmi</span>
            </div>
          </div>

          <section className="adx-panel" style={{ marginBottom: '1.5rem' }}>
            <div className="adx-panel__head">
              <h2 className="adx-panel__title">Pimpinan &amp; Pengurus Inti</h2>
              <span className="adx-panel__meta">{ORG_METADATA.period}</span>
            </div>
            <ul className="adx-list">
              <li className="adx-list__row" style={{ gridTemplateColumns: 'minmax(0,1fr) 220px' }}>
                <div className="adx-list__main">
                  <p className="adx-list__title" style={{ color: 'var(--adx-red)', fontWeight: 700 }}>
                    {ketua.nama}
                  </p>
                  <p className="adx-list__sub">
                    {ketua.jabatanLengkap} &middot; {ketua.jabatanFungsional}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="adx-tag adx-tag--on">{ketua.jabatan}</span>
                </div>
              </li>
              {pengurusInti.map((p) => (
                <li key={p.id} className="adx-list__row" style={{ gridTemplateColumns: 'minmax(0,1fr) 220px' }}>
                  <div className="adx-list__main">
                    <p className="adx-list__title">{p.nama}</p>
                    <p className="adx-list__sub">{p.jabatanLengkap}</p>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                    <span className="adx-tag">{p.jabatan}</span>
                    {p.foto ? (
                      <span className="adx-tag adx-tag--on">Foto Ada</span>
                    ) : (
                      <span className="adx-tag adx-tag--off">Tanpa Foto</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="adx-panel">
            <div className="adx-panel__head">
              <h2 className="adx-panel__title">Daftar Divisi &amp; Anggota</h2>
              <span className="adx-panel__meta">{divisi.length} divisi aktif</span>
            </div>
            <ul className="adx-list">
              {divisi.map((div) => (
                <li key={div.id} className="adx-list__row" style={{ gridTemplateColumns: 'minmax(0,1fr) 140px' }}>
                  <div className="adx-list__main">
                    <p className="adx-list__title">{div.namaLengkap}</p>
                    <p className="adx-list__sub">{div.deskripsi}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="adx-tag adx-tag--on">{div.anggota.length} Personel</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
