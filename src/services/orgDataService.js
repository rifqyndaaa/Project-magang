/**
 * orgDataService.js — Data Struktur Organisasi DPW IFPI Provinsi Riau (Supabase)
 *
 * Sumber kebenaran: tabel `org_divisions`, `org_members`, dan bucket `pengurus-foto`
 * di Supabase. File `src/data/orgData.js` tetap disimpan sebagai CADANGAN (fallback)
 * agar portal publik tidak pernah kosong bila jaringan/DB bermasalah.
 */

import { supabase } from '../lib/supabase';
import {
  KETUA,
  PENGURUS_INTI,
  DIVISI,
  getMemberById as getStaticMemberById,
} from '../data/orgData';

const PHOTO_BUCKET = 'pengurus-foto';

export function mapDivisionRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    kode: (row.kode || '').trim(),
    nama: (row.nama || '').trim(),
    namaLengkap: (row.nama_lengkap || '').trim(),
    deskripsi: (row.deskripsi || '').trim(),
    urutan: Number(row.urutan) || 0,
  };
}

export function mapOrgMemberRow(row, divMap = {}) {
  if (!row) return null;
  const div = row.division_id ? divMap[row.division_id] : null;
  const biodata = row.biodata && typeof row.biodata === 'object' ? row.biodata : {};
  const level = row.level || 'divisi';

  let jabatanLengkap = (row.jabatan_lengkap || '').trim();
  if (!jabatanLengkap && div) {
    jabatanLengkap = `${row.jabatan} ${div.namaLengkap}`;
  }

  let finalBiodata = { ...biodata };
  if (level === 'divisi' && div && !finalBiodata.deskripsi) {
    finalBiodata = {
      instansi: 'DPW IFPI Provinsi Riau',
      periode: '2027–2032',
      deskripsi: `${row.nama} bertugas sebagai ${row.jabatan} pada ${div.namaLengkap} di Dewan Pengurus Wilayah (DPW) Ikatan Fungsional Pengadaan Indonesia (IFPI) Provinsi Riau Masa Bakti 2027–2032.\n\n${div.deskripsi}`,
      ...finalBiodata,
    };
  }

  return {
    dbId: row.id,
    id: row.slug || row.id,
    slug: row.slug || row.id,
    level,
    divisionId: row.division_id || null,
    divisionName: div ? `${div.kode} (${div.nama})` : null,
    divisionInfo: div || null,
    jabatan: (row.jabatan || '').trim(),
    jabatanLengkap: jabatanLengkap || (row.jabatan || '').trim(),
    nama: (row.nama || '').trim(),
    foto: (row.foto || '').trim(),
    jabatanFungsional: (row.jabatan_fungsional || '').trim(),
    unitKerja: (row.unit_kerja || '').trim(),
    biodata: finalBiodata,
    urutan: Number(row.urutan) || 0,
  };
}

export function staticOrgStructure() {
  const ketua = { ...KETUA, dbId: KETUA.id, slug: KETUA.id, level: 'ketua', divisionId: null, urutan: 1 };
  const pengurusInti = PENGURUS_INTI.map((p, i) => ({
    ...p,
    dbId: p.id,
    slug: p.id,
    level: 'inti',
    divisionId: null,
    urutan: i + 1,
  }));
  const divisi = DIVISI.map((d, di) => ({
    ...d,
    urutan: di + 1,
    anggota: (d.anggota || []).map((m, mi) => ({
      ...m,
      dbId: m.id,
      slug: m.id,
      level: 'divisi',
      divisionId: d.id,
      divisionName: `${d.kode} (${d.nama})`,
      jabatanLengkap: `${m.jabatan} ${d.namaLengkap}`,
      divisionInfo: d,
      urutan: mi + 1,
    })),
  }));

  return {
    ketua,
    pengurusInti,
    divisi,
    allMembers: [ketua, ...pengurusInti, ...divisi.flatMap((d) => d.anggota)],
    source: 'cadangan',
  };
}

export async function fetchOrgStructure() {
  const [divRes, memRes] = await Promise.all([
    supabase.from('org_divisions').select('*').order('urutan', { ascending: true }),
    supabase.from('org_members').select('*').order('urutan', { ascending: true }),
  ]);

  const error = divRes.error?.message || memRes.error?.message || '';
  const divRows = (divRes.data || []).map(mapDivisionRow).filter(Boolean);
  const memRowsRaw = memRes.data || [];

  if (error || (divRows.length === 0 && memRowsRaw.length === 0)) {
    return {
      ...staticOrgStructure(),
      error: error || 'Data struktur organisasi belum tersedia di basis data.',
    };
  }

  const divMap = Object.fromEntries(divRows.map((d) => [d.id, d]));
  const members = memRowsRaw.map((r) => mapOrgMemberRow(r, divMap)).filter(Boolean);

  const ketua = members.find((m) => m.level === 'ketua') || { ...KETUA, dbId: KETUA.id, slug: KETUA.id };
  const pengurusInti = members.filter((m) => m.level === 'inti');
  const divisi = divRows.map((d) => ({
    ...d,
    anggota: members.filter((m) => m.level === 'divisi' && m.divisionId === d.id),
  }));

  return {
    ketua,
    pengurusInti,
    divisi,
    allMembers: members,
    source: 'database',
    error: '',
  };
}

export async function fetchOrgMemberBySlug(slug) {
  if (!slug) return { member: null, keyLeaders: [] };
  const clean = String(slug).toLowerCase();
  const structure = await fetchOrgStructure();

  const found = structure.allMembers.find(
    (m) =>
      String(m.slug || m.id).toLowerCase() === clean ||
      (m.level === 'ketua' && clean === 'ketua')
  );

  const member = found || getStaticMemberById(slug);
  const keyLeaders = [structure.ketua, ...structure.pengurusInti].filter(
    (p) => p && member && p.id !== member.id
  );

  return { member, keyLeaders, source: structure.source };
}

export async function uploadOrgPhoto(file, slugHint = 'pengurus') {
  if (!file) return { success: false, message: 'Pilih file foto terlebih dahulu.' };
  if (file.size > 3 * 1024 * 1024) {
    return { success: false, message: 'Ukuran foto maksimal 3 MB.' };
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const safeSlug = String(slugHint || 'pengurus')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '') || 'pengurus';
  const filePath = `${safeSlug}-${Date.now()}.${ext}`;

  try {
    const { error: upErr } = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(filePath, file, { upsert: true, contentType: file.type || 'image/jpeg' });
    if (upErr) return { success: false, message: upErr.message };

    const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(filePath);
    return { success: true, url: data.publicUrl };
  } catch (err) {
    return { success: false, message: err.message || 'Gagal mengunggah foto.' };
  }
}

function makeSlug(nama, fallback = 'pengurus') {
  const base = String(nama || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `${base || 'pengurus'}-${Date.now().toString(36)}`;
}

export async function saveOrgMember(data) {
  if (!(data.nama || '').trim()) return { success: false, message: 'Nama pengurus wajib diisi.' };
  if (!(data.jabatan || '').trim()) return { success: false, message: 'Jabatan wajib diisi.' };

  const level = data.level || 'divisi';
  if (level === 'divisi' && !data.divisionId) {
    return { success: false, message: 'Divisi wajib dipilih untuk anggota divisi.' };
  }

  const existingBio = data.biodata && typeof data.biodata === 'object' ? data.biodata : {};
  const biodata = {
    ...existingBio,
    ...(data.deskripsi !== undefined ? { deskripsi: (data.deskripsi || '').trim() } : {}),
  };

  const payload = {
    slug: (data.slug || '').trim() || makeSlug(data.nama),
    level,
    division_id: level === 'divisi' ? data.divisionId : null,
    jabatan: (data.jabatan || '').trim(),
    jabatan_lengkap: (data.jabatanLengkap || '').trim() || null,
    nama: (data.nama || '').trim(),
    foto: (data.foto || '').trim() || null,
    jabatan_fungsional: (data.jabatanFungsional || '').trim() || null,
    unit_kerja: (data.unitKerja || '').trim() || null,
    biodata,
    urutan: Number(data.urutan) || 0,
    updated_at: new Date().toISOString(),
  };

  try {
    const isUuid =
      data.dbId &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(data.dbId));

    if (isUuid) {
      const { error } = await supabase.from('org_members').update(payload).eq('id', data.dbId);
      if (error) return { success: false, message: error.message };
      return { success: true, mode: 'update' };
    }

    const { error } = await supabase.from('org_members').insert([payload]);
    if (error) return { success: false, message: error.message };
    return { success: true, mode: 'insert' };
  } catch (err) {
    return { success: false, message: err.message || 'Gagal menyimpan pengurus.' };
  }
}

export async function deleteOrgMember(dbId) {
  try {
    const { error } = await supabase.from('org_members').delete().eq('id', dbId);
    if (error) return { success: false, message: error.message };
    return { success: true };
  } catch (err) {
    return { success: false, message: err.message || 'Gagal menghapus pengurus.' };
  }
}

export async function saveOrgDivision(data) {
  if (!data.id) return { success: false, message: 'ID divisi wajib ada.' };
  if (!(data.nama || '').trim()) return { success: false, message: 'Nama divisi wajib diisi.' };

  const payload = {
    kode: (data.kode || '').trim(),
    nama: (data.nama || '').trim(),
    nama_lengkap: (data.namaLengkap || '').trim(),
    deskripsi: (data.deskripsi || '').trim() || null,
    urutan: Number(data.urutan) || 0,
    updated_at: new Date().toISOString(),
  };

  try {
    const { error } = await supabase.from('org_divisions').update(payload).eq('id', data.id);
    if (error) return { success: false, message: error.message };
    return { success: true };
  } catch (err) {
    return { success: false, message: err.message || 'Gagal menyimpan divisi.' };
  }
}
