-- ============================================================
-- SETUP TABEL KEGIATAN & AGENDA DPW IFPI PROVINSI RIAU
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Tabel Program Kerja
CREATE TABLE IF NOT EXISTS public.program_kerja (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  divisi TEXT NOT NULL DEFAULT '',
  divisi_kode TEXT NOT NULL DEFAULT 'div-1',
  ketua_divisi TEXT DEFAULT '',
  periode TEXT DEFAULT '2027–2032',
  status TEXT NOT NULL DEFAULT 'Aktif',
  deskripsi TEXT DEFAULT '',
  kegiatan JSONB NOT NULL DEFAULT '[]'::jsonb,
  kpi JSONB NOT NULL DEFAULT '[]'::jsonb,
  urutan INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tabel Agenda Terjadwal
CREATE TABLE IF NOT EXISTS public.agenda_kegiatan (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  tanggal TEXT NOT NULL DEFAULT '',
  hari TEXT DEFAULT '',
  waktu TEXT DEFAULT '',
  lokasi TEXT DEFAULT '',
  kategori TEXT NOT NULL DEFAULT 'Rapat Kerja',
  penyelenggara TEXT DEFAULT 'Sekretariat DPW IFPI Riau',
  status TEXT NOT NULL DEFAULT 'Akan Datang',
  deskripsi TEXT DEFAULT '',
  urutan INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tabel Galeri Dokumentasi
CREATE TABLE IF NOT EXISTS public.galeri_kegiatan (
  id TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  kategori TEXT NOT NULL DEFAULT 'Dokumentasi',
  tanggal TEXT DEFAULT '',
  foto TEXT NOT NULL DEFAULT '',
  keterangan TEXT DEFAULT '',
  urutan INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Aktifkan RLS dan izinkan akses untuk aplikasi klien
ALTER TABLE public.program_kerja ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda_kegiatan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.galeri_kegiatan ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all program_kerja" ON public.program_kerja;
CREATE POLICY "Allow all program_kerja"
  ON public.program_kerja FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all agenda_kegiatan" ON public.agenda_kegiatan;
CREATE POLICY "Allow all agenda_kegiatan"
  ON public.agenda_kegiatan FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all galeri_kegiatan" ON public.galeri_kegiatan;
CREATE POLICY "Allow all galeri_kegiatan"
  ON public.galeri_kegiatan FOR ALL
  USING (true)
  WITH CHECK (true);

-- Buat bucket Storage untuk foto galeri (opsional jika unggah foto dari admin)
INSERT INTO storage.buckets (id, name, public)
VALUES ('galeri-foto', 'galeri-foto', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read galeri-foto" ON storage.objects;
CREATE POLICY "Public read galeri-foto"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'galeri-foto');

DROP POLICY IF EXISTS "Allow upload galeri-foto" ON storage.objects;
CREATE POLICY "Allow upload galeri-foto"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'galeri-foto');

DROP POLICY IF EXISTS "Allow delete galeri-foto" ON storage.objects;
CREATE POLICY "Allow delete galeri-foto"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'galeri-foto');

-- ============================================================
-- DATA AWAL (SEED) SESUAI DATA RESMI DPW IFPI RIAU
-- ============================================================

INSERT INTO public.program_kerja (id, nama, divisi, divisi_kode, ketua_divisi, periode, status, deskripsi, urutan)
VALUES
  ('prog-div-1', 'Program Kerja Divisi Hukum & Perlindungan Profesi', 'Divisi I — Hukum', 'div-1', 'Jaime Agustian', '2027–2032', 'Aktif', 'Melakukan perlindungan hukum di wilayah kerja DPW yang bersinergi dengan Program DPN IFPI, konsultasi, telaah regulasi, penyusunan Legal Opinion, serta Legal Clinic.', 1),
  ('prog-div-2', 'Program Kerja Divisi Kesejahteraan Anggota', 'Divisi II — Kesejahteraan Anggota', 'div-2', 'Andy Fuad', '2027–2032', 'Aktif', 'Menjalankan program kemitraan benefit KTA, santunan dana sosial profesi, pemberian cenderamata purnabakti, serta family gathering mempererat solidaritas anggota.', 2),
  ('prog-div-3', 'Program Kerja Divisi Humas dan Kemitraan', 'Divisi III — Humas dan Kemitraan', 'div-3', 'Sawali', '2027–2032', 'Aktif', 'Menjalankan 4 Pilar Humas IFPI: Publikasi & Informasi, Hubungan Media & Pemangku Kepentingan, Komunikasi Internal & Hubungan Keanggotaan, serta Hubungan Masyarakat & Tanggung Jawab Sosial.', 3),
  ('prog-div-4', 'Program Kerja Divisi Pengembangan Profesi', 'Divisi IV — Pengembangan Profesi', 'div-4', 'Andrian Kurniawan', '2027–2032', 'Aktif', 'Memfasilitasi klinik konsultasi portofolio kenaikan jenjang jabatan, penyusunan Analisis Kebutuhan JFPPBJ, dan forum advokasi strategi karir ke tingkat DPW & DPN.', 4),
  ('prog-div-5', 'Program Kerja Divisi Diklat (Pendidikan & Pelatihan)', 'Divisi V — Diklat', 'div-5', 'Cihe Aprilia Bintang', '2027–2032', 'Aktif', 'Menjalankan 3 Pilar Diklat: Peningkatan Kompetensi Teknis PBJ, Pendidikan Webinar & Pengetahuan Berkelanjutan, serta Kemitraan Pendidikan Bersama LKPP/BPSDM.', 5)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.agenda_kegiatan (id, nama, tanggal, hari, waktu, lokasi, kategori, penyelenggara, status, deskripsi, urutan)
VALUES
  ('agenda-1', 'Rapat Kerja Wilayah (Rakerwil) I DPW IFPI Provinsi Riau', '24 April 2027', 'Sabtu', '08.30 – 16.30 WIB', 'Gedung Balai Serindit, Kompleks Kediaman Gubernur Riau, Jl. Diponegoro Pekanbaru', 'Rapat Kerja', 'Sekretariat DPW IFPI Riau', 'Akan Datang', 'Sidang pleno pembahasan rencana kerja lima tahun masa bakti 2027–2032, penetapan indikator kinerja organisasi, serta konsolidasi kepengurusan 10 kabupaten dan 2 kota di Riau.', 1),
  ('agenda-2', 'Sosialisasi & Workshop Mitigasi Risiko Hukum Pengadaan Kontrak Konstruksi', '15 Mei 2027', 'Kamis', '09.00 – 15.00 WIB', 'Aula Sasana Bhakti Praja, Menara Lancang Kuning Lt. 5, Kantor Gubernur Riau', 'Workshop', 'Divisi I — Hukum & Divisi V — Diklat', 'Akan Datang', 'Bedah kasus audit pengadaan dan tata cara pendampingan hukum bersama narasumber Kejaksaan Tinggi Riau dan Biro Pengadaan Barang/Jasa Setda Provinsi Riau.', 2),
  ('agenda-3', 'Forum Koordinasi Fungsional PBJ Bersama LKPP Regional Sumatera', '10 Juni 2027', 'Rabu', '09.00 – 12.30 WIB', 'Ballroom Hotel Pangeran Pekanbaru (Hybrid: Tatap Muka & Daring)', 'Forum Diskusi', 'Divisi III — Humas dan Kemitraan', 'Akan Datang', 'Penyelarasan kebijakan pemanfaatan e-katalog lokal, transaksi konsolidasi pengadaan, serta digitalisasi tata kelola tender di wilayah Provinsi Riau.', 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.galeri_kegiatan (id, judul, kategori, tanggal, foto, keterangan, urutan)
VALUES
  ('gal-1', 'Gedung Daerah & Pusat Koordinasi Pemerintahan Provinsi Riau', 'Fasilitas & Wilayah', '2027', '/images/pelayanan-publik-riau.jpg', 'Pusat pelayanan administrasi dan koordinasi pelaksanaan tata kelola pengadaan barang/jasa Pemerintah Provinsi Riau.', 1),
  ('gal-2', 'Landmark Sejarah Budaya Pemerintahan Riau — Istana Siak', 'Kemitraan Wilayah', '2027', '/images/istana-siak.jpg', 'Simbol kearifan lokal Melayu yang mendasari semangat kejujuran, amanah, dan integritas pengadaan di Bumi Lancang Kuning.', 2),
  ('gal-3', 'Pengukuhan dan Pelantikan Ketua DPW IFPI Daerah Istimewa Yogyakarta', 'Pelantikan Pengurus', '2026', '/images/pelantikan-ketua-dpw-ifpi-diy.jpg', 'Budi Sukiswo dikukuhkan sebagai Ketua DPW IFPI Daerah Istimewa Yogyakarta untuk periode 2026–2031 oleh DPN IFPI, sebagai bagian dari penguatan kepengurusan wilayah organisasi.', 3),
  ('gal-4', 'Pengukuhan dan Pelantikan Ketua DPW IFPI Jambi', 'Pelantikan Pengurus', '12-11-2026', '/images/pelantikan-ketua-dpw-ifpi-jambi.jpg', 'Selvi Yuliarni, SE, CPSp, CCMS. dikukuhkan sebagai Ketua DPW IFPI Jambi periode 2026–2031 oleh DPN IFPI dalam rangkaian kegiatan di Denpasar pada 12 November 2026.', 4),
  ('gal-5', 'Pengukuhan dan Pelantikan Ketua DPW IFPI Bali', 'Pelantikan Pengurus', '2026', '/images/pelantikan-ketua-dpw-ifpi-bali.jpg', 'I Gusti Ngurah Arya Astana dikukuhkan sebagai Ketua DPW IFPI Bali untuk periode 2026–2031 oleh DPN IFPI, menandai penguatan kepengurusan wilayah Bali.', 5),
  ('gal-6', 'Ucapan Selamat & Sukses atas Terpilihnya Ketua DPW IFPI DIY', 'Kepengurusan Wilayah', '25-09-2026', '/images/ucapan-sukses-ketua-dpw-ifpi-diy.jpg', 'Budi Sukiswo, S.T. terpilih sebagai Ketua DPW IFPI Daerah Istimewa Yogyakarta periode 2026–2031 melalui Musyawarah Wilayah Luar Biasa (Muswilub) pada 25 September 2026 di Yogyakarta.', 6)
ON CONFLICT (id) DO NOTHING;
