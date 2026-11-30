/**
 * regionFileService.js — Pengelolaan Berkas & Dokumen Wilayah (Supabase)
 * DPW IFPI Provinsi Riau
 *
 * Tabel: `region_files`
 * Storage bucket: `dokumen-wilayah`
 */

import { supabase } from '../lib/supabase';
import { REKAPITULASI_JF_RIAU } from '../data/regionsData';
import { formatUkuran } from './articleStorage';

const DOC_BUCKET = 'dokumen-wilayah';

export const FILE_CATEGORIES = [
  { value: 'sk', label: 'SK Kepengurusan' },
  { value: 'surat_edaran', label: 'Surat Edaran' },
  { value: 'peraturan', label: 'Peraturan / Kebijakan' },
  { value: 'lainnya', label: 'Dokumen Lainnya' },
];

export function categoryLabel(value) {
  return FILE_CATEGORIES.find((c) => c.value === value)?.label || value || 'Dokumen';
}

export { formatUkuran };

function mapFileRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    regionId: row.region_id || '',
    regionName: row.region_name || row.region_id || '',
    fileTitle: (row.file_title || '').trim(),
    docNumber: (row.doc_number || '').trim(),
    category: row.category || 'lainnya',
    fileName: (row.file_name || '').trim(),
    fileUrl: (row.file_url || '').trim(),
    fileSize: Number(row.file_size) || 0,
    fileType: (row.file_type || '').trim(),
    description: (row.description || '').trim(),
    uploadedBy: (row.uploaded_by || '').trim(),
    isPublic: row.is_public !== false,
    createdAt: row.created_at || '',
  };
}

export async function fetchRegionFiles(regionId = '', { publicOnly = false } = {}) {
  try {
    let query = supabase
      .from('region_files')
      .select('*')
      .order('created_at', { ascending: false });

    if (regionId) {
      query = query.eq('region_id', regionId);
    }
    if (publicOnly) {
      query = query.eq('is_public', true);
    }

    const { data, error } = await query;
    if (error) {
      return { rows: [], error: error.message };
    }
    return { rows: (data || []).map(mapFileRow).filter(Boolean), error: '' };
  } catch (err) {
    return { rows: [], error: err.message || 'Gagal memuat berkas wilayah.' };
  }
}

export async function uploadRegionDocument(file, regionId = 'umum') {
  if (!file) return { success: false, message: 'Pilih berkas terlebih dahulu.' };
  const maxBytes = 10 * 1024 * 1024; // 10 MB
  if (file.size > maxBytes) {
    return { success: false, message: 'Ukuran berkas maksimal 10 MB.' };
  }

  const safeName = (file.name || 'dokumen.pdf')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-');
  const path = `${regionId || 'umum'}/${Date.now()}-${safeName}`;

  try {
    const { error: upErr } = await supabase.storage
      .from(DOC_BUCKET)
      .upload(path, file, {
        upsert: true,
        contentType: file.type || 'application/octet-stream',
      });
    if (upErr) return { success: false, message: upErr.message };

    const { data } = supabase.storage.from(DOC_BUCKET).getPublicUrl(path);
    return {
      success: true,
      url: data.publicUrl,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || 'application/pdf',
    };
  } catch (err) {
    return { success: false, message: err.message || 'Gagal mengunggah berkas.' };
  }
}

export async function saveRegionFile(data) {
  if (!data.regionId) return { success: false, message: 'Wilayah wajib dipilih.' };
  if (!(data.fileTitle || '').trim()) return { success: false, message: 'Judul dokumen wajib diisi.' };
  if (!(data.fileUrl || '').trim()) return { success: false, message: 'Berkas atau URL dokumen wajib diisi.' };

  const regionName =
    REKAPITULASI_JF_RIAU.find((r) => r.id === data.regionId)?.name || data.regionId;

  const payload = {
    region_id: data.regionId,
    region_name: regionName,
    file_title: (data.fileTitle || '').trim(),
    doc_number: (data.docNumber || '').trim() || null,
    category: data.category || 'lainnya',
    file_name: (data.fileName || '').trim() || 'dokumen.pdf',
    file_url: (data.fileUrl || '').trim(),
    file_size: Number(data.fileSize) || 0,
    file_type: (data.fileType || '').trim() || 'application/pdf',
    description: (data.description || '').trim() || null,
    uploaded_by: (data.uploadedBy || '').trim() || 'Admin DPW Riau',
    is_public: data.isPublic !== false,
    updated_at: new Date().toISOString(),
  };

  try {
    if (data.id) {
      const { error } = await supabase
        .from('region_files')
        .update(payload)
        .eq('id', data.id);
      if (error) return { success: false, message: error.message };
      return { success: true, mode: 'update' };
    }

    const { error } = await supabase.from('region_files').insert([payload]);
    if (error) return { success: false, message: error.message };
    return { success: true, mode: 'insert' };
  } catch (err) {
    return { success: false, message: err.message || 'Gagal menyimpan berkas.' };
  }
}

export async function deleteRegionFile(id) {
  try {
    const { error } = await supabase.from('region_files').delete().eq('id', id);
    if (error) return { success: false, message: error.message };
    return { success: true };
  } catch (err) {
    return { success: false, message: err.message || 'Gagal menghapus berkas.' };
  }
}
