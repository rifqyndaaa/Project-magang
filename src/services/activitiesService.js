import { supabase } from '../lib/supabase';
import {
  PROGRAM_KERJA_DATA,
  AGENDA_DATA,
  GALERI_DATA,
} from '../data/activitiesData';

const PROGRAM_KEY = 'ifpi_program_kerja_v1';
const AGENDA_KEY = 'ifpi_agenda_kegiatan_v1';
const GALERI_KEY = 'ifpi_galeri_kegiatan_v1';

const BUCKET_GALERI = 'galeri-foto';

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, rows) {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
  } catch {
    // Abaikan kuota penuh
  }
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/* ============================================================
 * 1. PROGRAM KERJA
 * ============================================================ */

function mapProgramFromDb(row) {
  return {
    id: row.id,
    nama: row.nama || '',
    divisi: row.divisi || '',
    divisiKode: row.divisi_kode || 'div-1',
    ketuaDivisi: row.ketua_divisi || '',
    periode: row.periode || '2027–2032',
    status: row.status || 'Aktif',
    deskripsi: row.deskripsi || '',
    kegiatan: Array.isArray(row.kegiatan) ? row.kegiatan : [],
    kpi: Array.isArray(row.kpi) ? row.kpi : [],
    urutan: Number(row.urutan) || 1,
  };
}

function mapProgramToDb(item) {
  return {
    id: item.id,
    nama: item.nama,
    divisi: item.divisi,
    divisi_kode: item.divisiKode || 'div-1',
    ketua_divisi: item.ketuaDivisi || '',
    periode: item.periode || '2027–2032',
    status: item.status || 'Aktif',
    deskripsi: item.deskripsi || '',
    kegiatan: Array.isArray(item.kegiatan) ? item.kegiatan : [],
    kpi: Array.isArray(item.kpi) ? item.kpi : [],
    urutan: Number(item.urutan) || 1,
    updated_at: new Date().toISOString(),
  };
}

export function getLocalPrograms() {
  return readLocal(PROGRAM_KEY, PROGRAM_KERJA_DATA);
}

export async function fetchProgramsFromDb() {
  if (!supabase) {
    return { rows: getLocalPrograms(), source: 'local', error: null };
  }
  try {
    const { data, error } = await supabase
      .from('program_kerja')
      .select('*')
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      return { rows: getLocalPrograms(), source: 'local', error: error.message };
    }

    const mapped = (data || []).map(mapProgramFromDb);
    // Gabungkan fallback kegiatan/kpi dari data statis jika di DB masih kosong
    const enriched = mapped.map((item) => {
      const staticMatch = PROGRAM_KERJA_DATA.find((s) => s.id === item.id);
      if (!staticMatch) return item;
      return {
        ...item,
        kegiatan: item.kegiatan.length > 0 ? item.kegiatan : (staticMatch.kegiatan || []),
        kpi: item.kpi.length > 0 ? item.kpi : (staticMatch.kpi || []),
      };
    });

    if (enriched.length > 0) {
      writeLocal(PROGRAM_KEY, enriched);
    }
    return { rows: enriched, source: 'supabase', error: null };
  } catch (err) {
    return { rows: getLocalPrograms(), source: 'local', error: err.message };
  }
}

export async function saveProgramDb(payload) {
  const isNew = !payload.id;
  const item = {
    id: payload.id || makeId('prog'),
    nama: (payload.nama || '').trim(),
    divisi: (payload.divisi || '').trim(),
    divisiKode: payload.divisiKode || 'div-1',
    ketuaDivisi: (payload.ketuaDivisi || '').trim(),
    periode: (payload.periode || '2027–2032').trim(),
    status: payload.status || 'Aktif',
    deskripsi: (payload.deskripsi || '').trim(),
    kegiatan: Array.isArray(payload.kegiatan) ? payload.kegiatan : [],
    kpi: Array.isArray(payload.kpi) ? payload.kpi : [],
    urutan: Number(payload.urutan) || 1,
  };

  if (supabase) {
    try {
      const dbRow = mapProgramToDb(item);
      const { error } = isNew
        ? await supabase.from('program_kerja').insert([dbRow])
        : await supabase.from('program_kerja').upsert([dbRow], { onConflict: 'id' });

      if (!error) {
        const current = getLocalPrograms();
        const next = isNew
          ? [...current, item]
          : current.map((p) => (p.id === item.id ? item : p));
        writeLocal(PROGRAM_KEY, next);
        return { ok: true, item, source: 'supabase', error: null };
      }
      return { ok: false, item: null, source: 'supabase', error: error.message };
    } catch (err) {
      return { ok: false, item: null, source: 'supabase', error: err.message };
    }
  }

  const current = getLocalPrograms();
  const next = isNew
    ? [...current, item]
    : current.map((p) => (p.id === item.id ? item : p));
  writeLocal(PROGRAM_KEY, next);
  return { ok: true, item, source: 'local', error: null };
}

export async function deleteProgramDb(id) {
  if (supabase) {
    try {
      const { error } = await supabase.from('program_kerja').delete().eq('id', id);
      if (error) {
        return { ok: false, source: 'supabase', error: error.message };
      }
    } catch (err) {
      return { ok: false, source: 'supabase', error: err.message };
    }
  }
  const current = getLocalPrograms().filter((p) => p.id !== id);
  writeLocal(PROGRAM_KEY, current);
  return { ok: true, source: supabase ? 'supabase' : 'local', error: null };
}

/* ============================================================
 * 2. AGENDA TERJADWAL
 * ============================================================ */

function mapAgendaFromDb(row) {
  return {
    id: row.id,
    nama: row.nama || '',
    tanggal: row.tanggal || '',
    hari: row.hari || '',
    waktu: row.waktu || '',
    lokasi: row.lokasi || '',
    kategori: row.kategori || 'Rapat Kerja',
    penyelenggara: row.penyelenggara || 'Sekretariat DPW IFPI Riau',
    status: row.status || 'Akan Datang',
    deskripsi: row.deskripsi || '',
    urutan: Number(row.urutan) || 1,
  };
}

function mapAgendaToDb(item) {
  return {
    id: item.id,
    nama: item.nama,
    tanggal: item.tanggal,
    hari: item.hari,
    waktu: item.waktu,
    lokasi: item.lokasi,
    kategori: item.kategori,
    penyelenggara: item.penyelenggara,
    status: item.status,
    deskripsi: item.deskripsi,
    urutan: Number(item.urutan) || 1,
    updated_at: new Date().toISOString(),
  };
}

export function getLocalAgendas() {
  return readLocal(AGENDA_KEY, AGENDA_DATA);
}

export async function fetchAgendasFromDb() {
  if (!supabase) {
    return { rows: getLocalAgendas(), source: 'local', error: null };
  }
  try {
    const { data, error } = await supabase
      .from('agenda_kegiatan')
      .select('*')
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      return { rows: getLocalAgendas(), source: 'local', error: error.message };
    }

    const mapped = (data || []).map(mapAgendaFromDb);
    if (mapped.length > 0) {
      writeLocal(AGENDA_KEY, mapped);
    }
    return { rows: mapped, source: 'supabase', error: null };
  } catch (err) {
    return { rows: getLocalAgendas(), source: 'local', error: err.message };
  }
}

export async function saveAgendaDb(payload) {
  const isNew = !payload.id;
  const item = {
    id: payload.id || makeId('agenda'),
    nama: (payload.nama || '').trim(),
    tanggal: (payload.tanggal || '').trim(),
    hari: (payload.hari || '').trim(),
    waktu: (payload.waktu || '').trim(),
    lokasi: (payload.lokasi || '').trim(),
    kategori: (payload.kategori || 'Rapat Kerja').trim(),
    penyelenggara: (payload.penyelenggara || 'Sekretariat DPW IFPI Riau').trim(),
    status: payload.status || 'Akan Datang',
    deskripsi: (payload.deskripsi || '').trim(),
    urutan: Number(payload.urutan) || 1,
  };

  if (supabase) {
    try {
      const dbRow = mapAgendaToDb(item);
      const { error } = isNew
        ? await supabase.from('agenda_kegiatan').insert([dbRow])
        : await supabase.from('agenda_kegiatan').upsert([dbRow], { onConflict: 'id' });

      if (!error) {
        const current = getLocalAgendas();
        const next = isNew
          ? [...current, item]
          : current.map((a) => (a.id === item.id ? item : a));
        writeLocal(AGENDA_KEY, next);
        return { ok: true, item, source: 'supabase', error: null };
      }
      return { ok: false, item: null, source: 'supabase', error: error.message };
    } catch (err) {
      return { ok: false, item: null, source: 'supabase', error: err.message };
    }
  }

  const current = getLocalAgendas();
  const next = isNew
    ? [...current, item]
    : current.map((a) => (a.id === item.id ? item : a));
  writeLocal(AGENDA_KEY, next);
  return { ok: true, item, source: 'local', error: null };
}

export async function deleteAgendaDb(id) {
  if (supabase) {
    try {
      const { error } = await supabase.from('agenda_kegiatan').delete().eq('id', id);
      if (error) {
        return { ok: false, source: 'supabase', error: error.message };
      }
    } catch (err) {
      return { ok: false, source: 'supabase', error: err.message };
    }
  }
  const current = getLocalAgendas().filter((a) => a.id !== id);
  writeLocal(AGENDA_KEY, current);
  return { ok: true, source: supabase ? 'supabase' : 'local', error: null };
}

/* ============================================================
 * 3. GALERI DOKUMENTASI
 * ============================================================ */

function mapGalleryFromDb(row) {
  return {
    id: row.id,
    judul: row.judul || '',
    kategori: row.kategori || 'Dokumentasi',
    tanggal: row.tanggal || '',
    foto: row.foto || '',
    keterangan: row.keterangan || '',
    urutan: Number(row.urutan) || 1,
  };
}

function mapGalleryToDb(item) {
  return {
    id: item.id,
    judul: item.judul,
    kategori: item.kategori,
    tanggal: item.tanggal,
    foto: item.foto,
    keterangan: item.keterangan,
    urutan: Number(item.urutan) || 1,
    updated_at: new Date().toISOString(),
  };
}

export function getLocalGallery() {
  return readLocal(GALERI_KEY, GALERI_DATA);
}

export async function fetchGalleryFromDb() {
  if (!supabase) {
    return { rows: getLocalGallery(), source: 'local', error: null };
  }
  try {
    const { data, error } = await supabase
      .from('galeri_kegiatan')
      .select('*')
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      return { rows: getLocalGallery(), source: 'local', error: error.message };
    }

    const mapped = (data || []).map(mapGalleryFromDb);
    if (mapped.length > 0) {
      writeLocal(GALERI_KEY, mapped);
    }
    return { rows: mapped, source: 'supabase', error: null };
  } catch (err) {
    return { rows: getLocalGallery(), source: 'local', error: err.message };
  }
}

export async function saveGalleryDb(payload) {
  const isNew = !payload.id;
  const item = {
    id: payload.id || makeId('gal'),
    judul: (payload.judul || '').trim(),
    kategori: (payload.kategori || 'Dokumentasi').trim(),
    tanggal: (payload.tanggal || '').trim(),
    foto: (payload.foto || '').trim(),
    keterangan: (payload.keterangan || '').trim(),
    urutan: Number(payload.urutan) || 1,
  };

  if (supabase) {
    try {
      const dbRow = mapGalleryToDb(item);
      const { error } = isNew
        ? await supabase.from('galeri_kegiatan').insert([dbRow])
        : await supabase.from('galeri_kegiatan').upsert([dbRow], { onConflict: 'id' });

      if (!error) {
        const current = getLocalGallery();
        const next = isNew
          ? [...current, item]
          : current.map((g) => (g.id === item.id ? item : g));
        writeLocal(GALERI_KEY, next);
        return { ok: true, item, source: 'supabase', error: null };
      }
      return { ok: false, item: null, source: 'supabase', error: error.message };
    } catch (err) {
      return { ok: false, item: null, source: 'supabase', error: err.message };
    }
  }

  const current = getLocalGallery();
  const next = isNew
    ? [...current, item]
    : current.map((g) => (g.id === item.id ? item : g));
  writeLocal(GALERI_KEY, next);
  return { ok: true, item, source: 'local', error: null };
}

export async function deleteGalleryDb(id) {
  if (supabase) {
    try {
      const { error } = await supabase.from('galeri_kegiatan').delete().eq('id', id);
      if (error) {
        return { ok: false, source: 'supabase', error: error.message };
      }
    } catch (err) {
      return { ok: false, source: 'supabase', error: err.message };
    }
  }
  const current = getLocalGallery().filter((g) => g.id !== id);
  writeLocal(GALERI_KEY, current);
  return { ok: true, source: supabase ? 'supabase' : 'local', error: null };
}

export async function uploadGalleryPhoto(file) {
  if (!file) return { ok: false, url: '', error: 'File tidak ditemukan' };
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `galeri/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  if (supabase) {
    try {
      const { error } = await supabase.storage
        .from(BUCKET_GALERI)
        .upload(path, file, { upsert: true, contentType: file.type });

      if (!error) {
        const { data } = supabase.storage.from(BUCKET_GALERI).getPublicUrl(path);
        if (data?.publicUrl) {
          return { ok: true, url: data.publicUrl, error: null };
        }
      }
    } catch {
      // Lanjut fallback DataURL
    }
  }

  // Fallback baca sebagai DataURL jika storage belum dikonfigurasi
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ ok: true, url: String(reader.result || ''), error: null });
    reader.onerror = () => resolve({ ok: false, url: '', error: 'Gagal membaca file gambar' });
    reader.readAsDataURL(file);
  });
}
