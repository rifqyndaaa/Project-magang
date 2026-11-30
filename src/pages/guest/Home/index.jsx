import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from "../../../components/Icon";
import BerandaArtikel from "../../../components/BerandaArtikel";
import HomeStruktur from './HomeStruktur';
import HomeSambutan from './HomeSambutan';
import { getPublishedArticles, fetchArticlesFromDb } from "../../../services/articleStorage";
import './Home.css';

/* ============================================================================
   VIDEO PROFIL PROVINSI RIAU
   ----------------------------------------------------------------------------
   Isi RIAU_VIDEO_ID dengan 11 karakter ID YouTube, contoh:
       https://www.youtube.com/watch?v=XXXXXXXXXXX
                                     ^^^^^^^^^^^ <- bagian ini saja
   Selama masih kosong, panel menampilkan sampul foto + tombol yang membuka
   pencarian kanal resmi di YouTube. Jadi halaman TIDAK PERNAH menampilkan
   kotak hitam "Video unavailable" seperti sebelumnya.
   ========================================================================== */
const RIAU_VIDEO_ID = 'zpgJUBtcej0';
const RIAU_VIDEO_CHANNEL_URL =
  'https://www.youtube.com/results?search_query=profil+provinsi+riau+diskominfotik';

const RIAU_VIDEO_POSTER = '/images/tugu-zapin-terbaru.jpg';

/* Ikon budaya yang dipakai khusus pada bagian "Mengenal Provinsi Riau". */
const RIAU_LANDMARK = {
  src: '/images/tugu-zapin-terbaru.jpg',
  eyebrow: 'Ikon Kota Pekanbaru',
  title: 'Tugu Zapin',
  caption:
    'Monumen seni tari Melayu di jantung Kota Pekanbaru. Zapin lahir dari tradisi Melayu pesisir, dan hingga kini menjadi penanda bahwa pengadaan di Riau bekerja di dalam ruang budaya yang hidup — bukan di ruang hampa.',
};

/* Foto latar hero — empat gambar berbeda diputar bergantian agar tidak monoton. */
const HERO_SLIDES = [
  {
    src: '/images/jembatan-siak.jpg',
    caption: 'Jembatan Siak IV, Pekanbaru',
  },
  {
    src: '/images/istana-siak.jpg',
    caption: 'Istana Siak Sri Indrapura',
  },
  {
    src: '/images/masjid-an-nur-web.jpg',
    caption: 'Masjid Raya An-Nur, Pekanbaru',
  },
  {
    src: '/images/pelayanan-publik-riau.jpg',
    caption: 'Pelayanan publik Pemerintah Provinsi Riau',
  },
];

/* Galeri ringkas — satu foto utama, dua pendamping. Foto utama memakai Tugu
   Zapin supaya bagian ini tidak lagi menampilkan tiga foto yang sama. */
const RIAU_GALLERY = [
  {
    src: '/images/tugu-zapin-terbaru.jpg',
    title: 'Tugu Zapin Pekanbaru',
    caption: 'Monumen seni budaya Melayu di jantung ibu kota provinsi.',
  },
  {
    src: '/images/jembatan-siak.jpg',
    title: 'Jembatan Tengku Agung Sultanah Latifah',
    caption: 'Ikon infrastruktur Pekanbaru di atas Sungai Siak.',
  },
  {
    src: '/images/istana-siak.jpg',
    title: 'Istana Siak Sri Indrapura',
    caption: 'Peninggalan Kesultanan Siak, jejak peradaban Melayu Riau.',
  },
];


const RIAU_FACTS = [
  { num: '10', label: 'Kabupaten' },
  { num: '2', label: 'Kota' },
  { num: '13', label: 'Wilayah Kerja' },
  { num: '192', label: 'JF Terdata' },
];

const VISI_MISI = {
  visi: 'Menjadi DPW IFPI Riau sebagai organisasi profesi yang solid, profesional, dan berintegritas dalam mengembangkan kompetensi, advokasi, dan perlindungan profesi.',
  misi: [
    { no: '01', text: 'Membangun solidaritas dan jejaring aktif antar anggota.' },
    { no: '02', text: 'Mendorong pengembangan kompetensi berkelanjutan di bidang pengadaan.' },
    { no: '03', text: 'Melaksanakan advokasi karir dan perlindungan kesejahteraan anggota.' },
    { no: '04', text: 'Meningkatkan kapasitas digital dan inovasi teknologi pengadaan.' },
    { no: '05', text: 'Memperkuat integritas dan penegakan kode etik profesi.' },
    { no: '06', text: 'Menjalin kolaborasi strategis dengan LKPP, perguruan tinggi, dan dunia usaha.' },
    { no: '07', text: 'Memberikan kontribusi nyata bagi pembangunan Provinsi Riau.' }
  ],
  slogan: 'Satu Profesi, Satu Integritas untuk Riau Berkualitas'
};

const FAQ_ITEMS = [
  {
    q: 'Bagaimana cara menyampaikan pengaduan melalui portal ini?',
    a: 'Warga cukup membuka menu "Layanan", mengisi data diri nama dan nomor WhatsApp aktif, memilih kategori permasalahan serta Kabupaten/Kota, menuliskan lokasi spesifik dan kronologi kejadian, melampirkan foto jika ada, lalu menekan tombol "Kirim Pengaduan". Setelah itu, sistem akan menerbitkan nomor tiket resmi.'
  },
  {
    q: 'Apakah identitas dan nomor kontak saya aman dari publik?',
    a: 'Sangat aman. Sistem kami menerapkan prinsip perlindungan data pribadi pelapor. Nama lengkap dan nomor kontak Anda hanya dapat diakses oleh petugas verifikator resmi untuk keperluan konfirmasi data lapangan, dan tidak akan pernah ditampilkan pada halaman pelacakan status tiket yang dapat diakses publik.'
  },
  {
    q: 'Bagaimana cara melacak tindak lanjut atas laporan saya?',
    a: 'Gunakan nomor tiket yang Anda terima saat mendaftar (contoh: Riau-2026-000001) pada fitur "Lacak Status Laporan" di beranda atau menu pelacakan. Di halaman tersebut, Anda dapat memantau setiap perubahan status mulai dari Baru Masuk, Terverifikasi, Sedang Diproses, Tindak Lanjut, hingga Selesai beserta tanggapan resmi dari dinas terkait.'
  },
  {
    q: 'Berapa lama laporan saya akan ditanggapi oleh instansi terkait?',
    a: 'Standar waktu verifikasi awal oleh tim verifikator adalah maksimal 1x24 jam kerja. Setelah diverifikasi dan diteruskan ke dinas teknis, telaah dan jadwal tindakan lapangan disampaikan dalam 3 hingga 7 hari kerja tergantung tingkat kedaruratan dan jenis permasalahan.'
  },
  {
    q: 'Apa saja 3 kategori layanan resmi yang dapat diajukan melalui portal ini?',
    a: 'Portal ini melayani 3 kategori resmi: (1) Permasalahan dan Konsultasi Hukum oleh Biro Hukum Setda Prov. Riau (regulasi daerah, sengketa perdata/TUN, dan telaah kerja sama), (2) Konsultasi Terkait Pengaduan oleh Inspektorat Daerah & Diskominfotik (prosedur aduan, verifikasi berkas, dan pencegahan maladministrasi), serta (3) Permintaan Narasumber dan Undangan oleh Biro Administrasi Pimpinan (permohonan narasumber acara, workshop, pemateri ahli, dan undangan kedinasan).'
  },
  {
    q: 'Apakah pengajuan pengaduan ini dipungut biaya?',
    a: 'Tidak sama sekali. Seluruh proses penyampaian laporan, verifikasi, hingga tindak lanjut penanganan oleh Pemerintah Provinsi Riau dan DPW IFPI Riau adalah 100% bebas biaya (gratis). Waspadai oknum yang mengatasnamakan dinas dan meminta imbalan uang.'
  },
  {
    q: 'Apa yang harus dilakukan jika saya lupa mencatat nomor tiket?',
    a: 'Jika Anda lupa mencatat nomor tiket, Anda dapat menghubungi layanan bantuan Helpdesk Diskominfotik Provinsi Riau melalui telepon (0761) 31256 pada jam kerja dengan menyebutkan nama pelapor dan tanggal perkiraan pengiriman laporan untuk dibantu pencarian data.'
  }
];

export default function Home() {
  const navigate = useNavigate();
  const [ticketInput, setTicketInput] = useState('');
  const [ticketError, setTicketError] = useState('');
  const [showTicketHelp, setShowTicketHelp] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [heroSlide, setHeroSlide] = useState(0);

  // Artikel & Informasi — tampil cepat dari cache lokal, lalu sinkron dari Supabase.
  const [articles, setArticles] = useState(() => getPublishedArticles());

  useEffect(() => {
    let active = true;
    fetchArticlesFromDb({ publishedOnly: true }).then(({ rows, source }) => {
      if (active && source === 'database' && Array.isArray(rows)) {
        setArticles(rows);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Pergantian latar hero. Dihentikan bila pengguna meminta gerak minimal.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, []);

  // Penanganan scroll otomatis saat membuka URL dengan anchor hash (#faq, #kontak, #panduan)
  useEffect(() => {
    if (window.location.hash) {
      const targetId = window.location.hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      }
    }
  }, []);

  const toggleAccordion = (index) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const cleanTicket = ticketInput.trim();
    if (!cleanTicket) {
      setTicketError('Silakan masukkan nomor tiket pengaduan.');
      return;
    }
    setTicketError('');
    navigate(`/track?ticket=${encodeURIComponent(cleanTicket)}`);
  };

  return (
    <div className="home-page">

      {/* ============================================================
          1. HERO SECTION — FULLSCREEN IDENTITAS RESMI IFPI RIAU
          ============================================================ */}
      <section className="home-hero" aria-labelledby="hero-heading">
        {/* Background Landmark Provinsi Riau — slideshow lambat */}
        <div className="home-hero__bg" aria-hidden="true">
          {HERO_SLIDES.map((slide, index) => (
            <div
              key={slide.src}
              className={`home-hero__slide${index === heroSlide ? ' is-active' : ''}`}
              style={{ backgroundImage: `url('${slide.src}')` }}
            />
          ))}
          <div className="home-hero__overlay" />
        </div>

        {/* Konten Hero */}
        <div className="home-hero__container">
          <div className="home-hero__eyebrow">
            <span className="home-hero__eyebrow-slash">// </span>
            IKATAN FUNGSIONAL PENGADAAN INDONESIA — DPW RIAU
          </div>

          <h1 id="hero-heading" className="home-hero__title">
            Dewan Pengurus Wilayah<br />
            Ikatan Fungsional Pengadaan Indonesia<br />
            Provinsi Riau
          </h1>

          <p className="home-hero__desc">
            Wadah resmi organisasi profesi pengadaan barang/jasa pemerintah di Provinsi Riau
            untuk konsultasi regulasi hukum, penanganan aduan, dan permohonan narasumber kedinasan.
          </p>

          <div className="home-hero__actions">
            <Link to="/report" className="home-hero__btn home-hero__btn--primary">
              Mulai Sampaikan Permohonan
              <Icon name="arrow-right" size={16} />
            </Link>
            <a href="#faq" className="home-hero__btn home-hero__btn--outline">
              Pusat Informasi &amp; FAQ
            </a>
          </div>

          {/* Akses Cepat */}
          <div className="home-hero__chips">
            <Link to="/report?category=pengaduan" className="home-hero__chip">
              <Icon name="message-circle" size={13} />
              Konsultasi Pengaduan
            </Link>
            <Link to="/report?category=hukum" className="home-hero__chip">
              <Icon name="shield" size={13} />
              Konsultasi Hukum
            </Link>
            <Link to="/report?category=narasumber" className="home-hero__chip">
              <Icon name="users" size={13} />
              Narasumber &amp; Undangan
            </Link>
            <a href="#kontak" className="home-hero__chip">
              <Icon name="phone" size={13} />
              Kontak Sekretariat
            </a>
          </div>
        </div>

        {/* Panel Info Kanan */}
        <div className="home-hero__panel">
          <div className="home-hero__panel-header">
            <div className="home-hero__panel-icon">
              <Icon name="shield" size={18} color="var(--ifpi-red)" />
            </div>
            <div>
              <h2 className="home-hero__panel-title">Sekretariat Layanan IFPI</h2>
              <span className="home-hero__panel-sub">Pengadaan Barang / Jasa Pemerintah</span>
            </div>
          </div>

          <div className="home-hero__panel-body">
            <div className="home-hero__panel-row">
              <span className="home-hero__panel-label">Pelayanan Petugas:</span>
              <span className="home-hero__panel-val">Senin – Jumat, 08.00 – 16.00 WIB</span>
            </div>
            <div className="home-hero__panel-row">
              <span className="home-hero__panel-label">Penerimaan Formulir:</span>
              <span className="home-hero__panel-val">
                <span className="home-hero__live-dot" aria-hidden="true" />
                Daring 24 Jam
              </span>
            </div>
          </div>

          <div className="home-hero__panel-actions">
            <Link to="/track" className="home-hero__panel-btn-secondary">
              Lacak Status Laporan
            </Link>
          </div>

          <div className="home-hero__panel-footer">
            <span>Provinsi Riau, Indonesia</span>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="home-hero__scroll-hint" aria-hidden="true">
          <span className="home-hero__scroll-line" />
        </div>
      </section>

      {/* ============================================================
          1a. UCAPAN SELAMAT PENGUKUHAN & PELANTIKAN KETUA DPW IFPI
          ============================================================ */}
      <section className="home-pelantikan" aria-labelledby="pelantikan-heading">
        <div className="home-container">
          <div className="home-pelantikan__grid">
            <div className="home-pelantikan__media">
              <img
                src="/images/ucapan-pelantikan-ketua.jpg"
                alt="Ucapan Selamat Atas Pengukuhan dan Pelantikan Feri Saputra, M.Si sebagai Ketua DPW IFPI Riau Periode 2027–2032"
                className="home-pelantikan__img"
                loading="lazy"
              />
            </div>

            <div className="home-pelantikan__body">
              <span className="home-section-eyebrow">Steering Committee DPW IFPI Riau</span>
              <h2 id="pelantikan-heading" className="home-section-title">
                Selamat Atas Pengukuhan dan Pelantikan Ketua DPW IFPI Riau
              </h2>
              <p className="home-pelantikan__role">
                <strong>Feri Saputra, M.Si</strong> &middot; Ketua DPW IFPI Provinsi Riau Periode 2027–2032
              </p>
              <p className="home-pelantikan__desc">
                Segenap keluarga besar dan Steering Committee DPW IFPI Provinsi Riau mengucapkan
                selamat dan sukses atas pengukuhan serta pelantikan Ketua DPW IFPI Riau masa bakti
                2027–2032. Semoga senantiasa amanah dalam memajukan kompetensi, integritas, dan
                solidaritas Pengelola Pengadaan Barang/Jasa di Bumi Lancang Kuning.
              </p>
              <div className="home-pelantikan__actions">
                <Link to="/struktur/ketua-1" className="home-pelantikan__btn home-pelantikan__btn--primary">
                  <span>Lihat Profil Ketua</span>
                  <Icon name="arrow-right" size={14} color="currentColor" />
                </Link>
                <Link to="/struktur" className="home-pelantikan__btn home-pelantikan__btn--ghost">
                  <span>Struktur Organisasi</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          1b. SAMBUTAN AUDIO — ucapan selamat datang dari pimpinan DPW
          Berkas audio: public/audio/sambutan-dpw-ifpi-riau.mp3
          ============================================================ */}
      <HomeSambutan />

      {/* ============================================================
          2. LACAK STATUS LAPORAN CEPAT
          ============================================================ */}
      <section className="home-track" aria-labelledby="track-heading">
        <div className="home-container">
          <div className="home-track__box">
            <div className="home-track__left">
              <Icon name="search" size={28} color="var(--ifpi-red)" />
              <div>
                <h2 id="track-heading" className="home-track__title">Sudah Menyampaikan Laporan?</h2>
                <p className="home-track__desc">
                  Gunakan nomor tiket resmi untuk mengetahui perkembangan dan tindak lanjut laporan Anda.
                </p>
              </div>
            </div>
            <form onSubmit={handleTrackSubmit} className="home-track__form">
              <input
                type="text"
                className="home-track__input"
                placeholder="Contoh: Riau-2026-000001"
                value={ticketInput}
                onChange={(e) => { setTicketInput(e.target.value); if (ticketError) setTicketError(''); }}
                aria-label="Nomor tiket pengaduan"
              />
              <button type="submit" className="home-track__btn">Lacak Tiket</button>
            </form>
          </div>
          {ticketError && <p className="home-track__error" role="alert">{ticketError}</p>}
          <div className="home-track__help-row">
            <button
              type="button"
              className="home-track__help-btn"
              onClick={() => setShowTicketHelp(p => !p)}
            >
              <Icon name="help-circle" size={14} />
              Cara menemukan nomor tiket?
            </button>
            <Link to="/track" className="home-track__full-link">
              Halaman Pelacakan Lengkap →
            </Link>
          </div>
          {showTicketHelp && (
            <div className="home-track__help-box" role="region" aria-live="polite">
              <p>
                <strong>Nomor tiket</strong> diterbitkan otomatis saat formulir laporan Anda berhasil dikirim
                (format: <code>Riau-2026-000001</code>). Nomor ini juga tercantum di halaman Tanda Terima dan dikonfirmasikan oleh sistem.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ============================================================
          3. PROFIL ORGANISASI & MENGENAL PROVINSI RIAU
          ============================================================ */}
      <section className="home-video" aria-labelledby="video-heading">
        <div className="home-container">
          <div className="home-section-intro home-section-intro--media">
            <div className="home-section-intro__text">
              <span className="home-section-eyebrow">Tentang Kami</span>
              <h2 id="video-heading" className="home-section-title">
                Mengenal Provinsi Riau &amp; Komitmen IFPI
              </h2>
              <p className="home-section-desc">
                Provinsi Riau terletak di pesisir timur Pulau Sumatra dengan ibu kota Pekanbaru.
                Wilayahnya membentang dari daratan rendah hingga kepulauan di Selat Malaka, dan
                dikenal sebagai Bumi Lancang Kuning — tanah Melayu dengan kekayaan budaya,
                sumber daya alam, serta semangat pembangunan yang kuat.
              </p>
              <p className="home-section-desc">
                Bagi IFPI, Riau bukan sekadar wilayah kerja. Provinsi ini menaungi 12
                kabupaten/kota yang masing-masing memiliki karakter pengadaan berbeda — dari
                daerah pesisir dengan proyek infrastruktur besar hingga kabupaten pedalaman
                dengan volume belanja yang lebih kecil. Perbedaan itu menuntut pendampingan
                yang tidak seragam, dan di situlah peran organisasi profesi menjadi penting.
              </p>
            </div>

            <figure className="home-landmark">
              <div className="home-landmark__frame">
                <img
                  className="home-landmark__img"
                  src={RIAU_LANDMARK.src}
                  alt={`${RIAU_LANDMARK.title}, ${RIAU_LANDMARK.eyebrow}`}
                  loading="lazy"
                />
              </div>
              <figcaption className="home-landmark__caption">
                <span className="home-landmark__eyebrow">{RIAU_LANDMARK.eyebrow}</span>
                <strong className="home-landmark__title">{RIAU_LANDMARK.title}</strong>
                <span className="home-landmark__text">{RIAU_LANDMARK.caption}</span>
              </figcaption>
            </figure>
          </div>

          <div className="home-video__wrapper">
            <div className="home-video__frame-wrap">
              {RIAU_VIDEO_ID ? (
                <iframe
                  className="home-video__iframe"
                  src={`https://www.youtube-nocookie.com/embed/${RIAU_VIDEO_ID}?rel=0&modestbranding=1`}
                  title="Profil Provinsi Riau"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  loading="lazy"
                />
              ) : (
                <div className="home-video__fallback">
                  <img
                    className="home-video__fallback-img"
                    src={RIAU_VIDEO_POSTER}
                    alt="Tugu Zapin, monumen seni budaya Melayu di Kota Pekanbaru"
                    loading="lazy"
                  />
                  <div className="home-video__fallback-scrim" aria-hidden="true" />
                  <div className="home-video__fallback-body">
                    <span className="home-video__fallback-eyebrow">Tayangan Profil Daerah</span>
                    <p className="home-video__fallback-text">
                      Saksikan dokumentasi resmi tentang Provinsi Riau melalui kanal YouTube
                      pemerintah daerah.
                    </p>
                    <a
                      className="home-video__fallback-btn"
                      href={RIAU_VIDEO_CHANNEL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Icon name="external-link" size={14} color="currentColor" />
                      <span>Buka di YouTube</span>
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="home-video__info">
              <div className="home-video__badge">
                <Icon name="map-pin" size={14} color="var(--ifpi-red)" />
                Provinsi Riau
              </div>
              <h3 className="home-video__info-title">
                Bumi Lancang Kuning — Pengadaan Bersih &amp; Berintegritas
              </h3>
              <p className="home-video__info-text">
                Secara geografis Riau berbatasan dengan Selat Malaka di timur, Sumatra Utara
                di utara, dan Sumatra Barat di barat. Posisi itu menjadikannya jalur
                perdagangan yang sudah ramai sejak masa Kesultanan Siak, dan kini menjadi
                salah satu penyumbang terbesar penerimaan negara dari sektor migas serta
                perkebunan kelapa sawit. Di Pekanbaru sendiri, Tugu Zapin berdiri sebagai
                penanda tradisi Melayu yang masih dirawat hingga hari ini.
              </p>
              <p className="home-video__info-text">
                Konsekuensinya, nilai belanja pemerintah di Riau tergolong besar — dan besar
                pula risikonya. DPW IFPI Riau hadir mendampingi aparatur pengadaan di 12
                kabupaten/kota agar setiap proses berjalan sesuai regulasi, terdokumentasi
                rapi, dan tidak membuka celah penyimpangan.
              </p>
              <ul className="home-video__facts">
                {RIAU_FACTS.map((fact) => (
                  <li key={fact.label}>
                    <span className="home-video__fact-num">{fact.num}</span>
                    <span className="home-video__fact-label">{fact.label}</span>
                  </li>
                ))}
              </ul>
              <a href="#faq" className="home-video__link">
                Pelajari Jawaban &amp; FAQ Layanan →
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          3.5. VISI, MISI & SLOGAN ORGANISASI (RESMI 2027–2032)
          ============================================================ */}
      <section className="home-vision" aria-labelledby="vision-heading">
        <div className="home-container">
          <div className="home-section-intro">
            <span className="home-section-eyebrow">Arah Strategis</span>
            <h2 id="vision-heading" className="home-section-title">
              Visi &amp; Misi DPW IFPI Riau 2027–2032
            </h2>
            <p className="home-section-desc">
              Komitmen kepengurusan dalam mengembangkan kompetensi profesi, advokasi, dan tata kelola pengadaan barang/jasa yang transparan dan akuntabel.
            </p>
          </div>

          <div className="home-vision__grid">
            {/* Kolom Kiri: Visi Organisasi */}
            <div className="home-vision__col home-vision__col--visi">
              <div className="home-vision__card">
                <div className="home-vision__card-header">
                  <span className="home-vision__tag">Visi Organisasi</span>
                  <span className="home-vision__subtag">Periode 2027–2032</span>
                </div>
                <blockquote className="home-vision__quote">
                  &ldquo;{VISI_MISI.visi}&rdquo;
                </blockquote>
                <div className="home-vision__badge-box">
                  <span className="home-vision__badge-label">Organisasi Profesi</span>
                  <span className="home-vision__badge-val">DPW IFPI Wilayah Riau</span>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: 7 Misi Organisasi */}
            <div className="home-vision__col home-vision__col--misi">
              <div className="home-vision__card">
                <div className="home-vision__card-header">
                  <span className="home-vision__tag">Misi Organisasi</span>
                  <span className="home-vision__subtag">7 Pilar Pengabdian</span>
                </div>
                <ol className="home-vision__list">
                  {VISI_MISI.misi.map((item) => (
                    <li key={item.no} className="home-vision__item">
                      <span className="home-vision__num">{item.no}</span>
                      <span className="home-vision__text">{item.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          {/* Slogan Resmi DPW IFPI Riau */}
          <div className="home-vision__slogan-bar">
            <span className="home-vision__slogan-eyebrow">Slogan Resmi</span>
            <p className="home-vision__slogan-text">&ldquo;{VISI_MISI.slogan}&rdquo;</p>
          </div>
        </div>
      </section>

      {/* ============================================================
          4. INFORMASI LAYANAN & KONSULTASI RESMI
          ============================================================ */}
      <section id="layanan" className="home-services" aria-labelledby="services-heading">
        <div className="home-container">
          <div className="home-section-intro">
            <span className="home-section-eyebrow">Layanan Kami</span>
            <h2 id="services-heading" className="home-section-title">
              Layanan Pengaduan &amp; Konsultasi Profesi
            </h2>
            <p className="home-section-desc">
              Pilih kategori laporan atau konsultasi resmi yang sesuai dengan kebutuhan permasalahan Anda.
            </p>
          </div>

          <div className="home-services__grid">
            {/* 01 */}
            <article className="home-service-card">
              <div className="home-service-card__num">01</div>
              <div className="home-service-card__icon-wrap">
                <Icon name="shield" size={28} color="var(--ifpi-red)" />
              </div>
              <h3 className="home-service-card__title">Permasalahan dan Konsultasi Hukum</h3>
              <p className="home-service-card__text">
                Konsultasi regulasi pengadaan, penelaahan produk hukum kontrak, bantuan penyelesaian sengketa,
                dan pendampingan kepatuhan hukum oleh Biro Hukum Setda Provinsi Riau.
              </p>
              <Link to="/report?category=hukum" className="home-service-card__link">
                Ajukan Layanan <Icon name="arrow-right" size={14} />
              </Link>
            </article>

            {/* 02 */}
            <article className="home-service-card">
              <div className="home-service-card__num">02</div>
              <div className="home-service-card__icon-wrap">
                <Icon name="message-circle" size={28} color="var(--ifpi-red)" />
              </div>
              <h3 className="home-service-card__title">Konsultasi Terkait Pengaduan</h3>
              <p className="home-service-card__text">
                Konsultasi prosedur tata cara pengaduan, konfirmasi progres laporan lapangan, pencegahan maladministrasi,
                dan verifikasi data oleh Inspektorat Daerah &amp; Diskominfotik Riau.
              </p>
              <Link to="/report?category=pengaduan" className="home-service-card__link">
                Ajukan Layanan <Icon name="arrow-right" size={14} />
              </Link>
            </article>

            {/* 03 */}
            <article className="home-service-card">
              <div className="home-service-card__num">03</div>
              <div className="home-service-card__icon-wrap">
                <Icon name="users" size={28} color="var(--ifpi-red)" />
              </div>
              <h3 className="home-service-card__title">Permintaan Narasumber dan Undangan</h3>
              <p className="home-service-card__text">
                Permohonan pimpinan atau pejabat fungsional ahli sebagai narasumber workshop, pemateri bimbingan teknis,
                fasilitator pelatihan, atau undangan resmi kedinasan.
              </p>
              <Link to="/report?category=narasumber" className="home-service-card__link">
                Ajukan Layanan <Icon name="arrow-right" size={14} />
              </Link>
            </article>
          </div>

          <div className="home-services__footer">
            <Link to="/layanan" className="home-services__all-link">
              Buka Halaman Rincian Layanan Lengkap →
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================
          4b. STRUKTUR PENGURUS INTI — bagan 1 ketua + 2 sejajar
          Ditempatkan tepat sebelum section "Potret Riau".
          ============================================================ */}
      <HomeStruktur />

      {/* ============================================================
          4b. POTRET RIAU — galeri foto sebagai jeda visual antar bagian
          ============================================================ */}
      <section className="home-gallery" aria-labelledby="gallery-heading">
        <div className="home-container">
          <div className="home-gallery__head">
            <div>
              <span className="home-section-eyebrow">Potret Riau</span>
              <h2 id="gallery-heading" className="home-section-title">
                Wilayah yang Kami Dampingi
              </h2>
            </div>
            <p className="home-gallery__lede">
              Pengadaan di Riau berlangsung di tengah lanskap yang luas — dari monumen
              budaya di pusat kota, sungai yang membelah Pekanbaru, hingga jejak
              kesultanan Melayu di pesisir.
            </p>
          </div>

          <div className="home-gallery__grid">
            {RIAU_GALLERY.map((item) => (
              <figure className="home-gallery__card" key={item.src}>
                <img
                  src={item.src}
                  alt={item.title}
                  className="home-gallery__img"
                  loading="lazy"
                />
                <figcaption className="home-gallery__caption">
                  <strong>{item.title}</strong>
                  <span>{item.caption}</span>
                </figcaption>
              </figure>
            ))}
          </div>

          <div style={{ marginTop: '2.25rem', textAlign: 'center' }}>
            <Link
              to="/wilayah#tabel-rekapitulasi"
              className="gov-btn-outline"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <span>Buka Tabel Rekapitulasi Sebaran 13 Wilayah</span>
              <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================
          4c. ARTIKEL & INFORMASI — pratinjau tautan pilihan
          Hanya tampil bila ada informasi yang sudah diterbitkan Admin.
          ============================================================ */}
      <BerandaArtikel articles={articles} />

      {/* ============================================================
          5. PANDUAN PENGGUNAAN LAYANAN & TIPS EFEKTIF
          ============================================================ */}
      <section id="panduan" className="home-steps" aria-labelledby="steps-heading">
        <div className="home-container">
          <div className="home-section-intro">
            <span className="home-section-eyebrow">Panduan Layanan</span>
            <h2 id="steps-heading" className="home-section-title">
              Tahapan Penyampaian Laporan &amp; Tips Efektif
            </h2>
            <p className="home-section-desc">
              Ikuti empat langkah praktis serta panduan pengisian laporan agar permohonan Anda dapat segera diproses dan diverifikasi.
            </p>
          </div>

          {/* 4 Langkah Alur */}
          <div className="home-steps__row">
            {[
              { num: '01', title: 'Pilih Kategori', desc: 'Pilih jenis permasalahan pengadaan yang sesuai dengan kebutuhan Anda.' },
              { num: '02', title: 'Isi Data Lengkap', desc: 'Tuliskan kronologi permasalahan, lokasi spesifik, dan lampirkan bukti foto jika ada.' },
              { num: '03', title: 'Terima Nomor Tiket', desc: 'Sistem otomatis menerbitkan nomor tiket resmi (contoh: Riau-2026-000001).' },
              { num: '04', title: 'Tindak Lanjut & Verifikasi', desc: 'Petugas dinas teknis meneliti berkas dan memproses tindak lanjut maksimal 1x24 jam kerja.' },
            ].map((step) => (
              <div key={step.num} className="home-step">
                <div className="home-step__num">{step.num}</div>
                <h3 className="home-step__title">{step.title}</h3>
                <p className="home-step__desc">{step.desc}</p>
              </div>
            ))}
          </div>

          {/* 3 Tips Melapor Efektif (Pindahan dari Informasi) */}
          <div className="home-tips-wrapper">
            <div className="home-tips-header">
              <Icon name="check-circle" size={20} color="var(--ifpi-red)" />
              <h3>Panduan Pengisian: Tips Agar Pengaduan Cepat Ditindaklanjuti</h3>
            </div>

            <div className="home-tips-grid">
              <div className="home-tip-card">
                <strong>1. Lokasi Spesifik</strong>
                <p>Cantumkan nama paket pekerjaan, dinas pemilik anggaran, atau lokasi fisik kejadian secara jelas (misal: "Proyek Ruang Kelas SDN 01 Pekanbaru").</p>
              </div>

              <div className="home-tip-card">
                <strong>2. Foto &amp; Dokumen Bukti Jelas</strong>
                <p>Lampirkan bukti foto kondisi lapangan atau dokumen pendukung dari sudut pandang yang terang dan dapat dipertanggungjawabkan.</p>
              </div>

              <div className="home-tip-card">
                <strong>3. Nomor Kontak Selalu Aktif</strong>
                <p>Pastikan nomor telepon WhatsApp aktif untuk mempermudah petugas verifikator mengonfirmasi klarifikasi data teknis lapangan.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          6. KOMITMEN INTEGRITAS PENGADAAN
          ============================================================ */}
      <section className="home-commitment" aria-labelledby="commitment-heading">
        <div className="home-commitment__bg" aria-hidden="true" />
        <div className="home-container">
          <div className="home-commitment__inner">
            <div className="home-commitment__icon">
              <Icon name="shield" size={40} color="#fff" />
            </div>
            <h2 id="commitment-heading" className="home-commitment__title">
              Komitmen Pengadaan Bersih, Kredibel &amp; Akuntabel
            </h2>
            <p className="home-commitment__text">
              DPW IFPI Riau berdedikasi membangun kompetensi pengelola pengadaan, menegakkan kepatuhan regulasi,
              serta memfasilitasi perlindungan hukum bagi aparatur pengadaan yang berintegritas.
            </p>
            <div className="home-commitment__actions">
              <Link to="/layanan" className="home-commitment__btn home-commitment__btn--outline">
                Lihat Rincian Layanan
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          7. PERTANYAAN YANG SERING DIAJUKAN (FAQ LENGKAP)
          ============================================================ */}
      <section id="faq" className="home-faq" aria-labelledby="faq-heading">
        <div className="home-container home-faq__container">
          <div className="home-section-intro">
            <span className="home-section-eyebrow">Tanya Jawab</span>
            <h2 id="faq-heading" className="home-section-title">
              Pertanyaan yang Sering Diajukan (FAQ)
            </h2>
            <p className="home-section-desc">
              Temukan jawaban atas pertanyaan seputar tata kelola layanan pengaduan, keamanan identitas pelapor, mekanisme tindak lanjut, dan komitmen IFPI.
            </p>
          </div>

          <div className="home-faq__list">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className={`home-faq__item ${isOpen ? 'is-open' : ''}`}
                >
                  <button
                    type="button"
                    className="home-faq__btn"
                    onClick={() => toggleAccordion(index)}
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <span className="home-faq__icon" aria-hidden="true">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="home-faq__content">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bantuan Tambahan */}
          <div className="home-faq__help-box">
            <h3 className="home-faq__help-title">Masih Memiliki Pertanyaan Lain?</h3>
            <p className="home-faq__help-text">
              Tim pengelola sekretariat dan verifikator pengaduan siap membantu Anda melalui kanal kontak resmi Pemerintah Provinsi Riau.
            </p>
            <div className="home-faq__help-actions">
              <a href="#kontak" className="gov-btn gov-btn-primary gov-btn-sm">
                <Icon name="phone" size={14} />
                Lihat Kontak Resmi
              </a>
              <Link to="/report" className="gov-btn gov-btn-outline-neutral gov-btn-sm">
                <Icon name="message-circle" size={14} />
                Sampaikan Aduan
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          8. INFORMASI KONTAK & SEKRETARIAT RESMI
          ============================================================ */}
      <section id="kontak" className="home-contact" aria-labelledby="contact-heading">
        <div className="home-container">
          <div className="home-section-intro">
            <span className="home-section-eyebrow">Hubungi Kami</span>
            <h2 id="contact-heading" className="home-section-title">
              Sekretariat &amp; Kanal Kontak Resmi IFPI
            </h2>
            <p className="home-section-desc">
              Hubungi sekretariat Ikatan Fungsional Pengadaan Indonesia untuk konsultasi pelayanan profesi, konfirmasi administrasi laporan, atau koordinasi narasumber pengadaan.
            </p>
          </div>

          <div className="home-contact__grid">
            {/* Kartu Sekretariat Utama */}
            <div className="home-contact__card home-contact__card--ifpi">
              <h3 className="home-contact__card-title">Sekretariat Pengurus IFPI Riau</h3>

              <div className="home-contact__list">
                <div className="home-contact__item">
                  <Icon name="map-pin" size={18} className="home-contact__item-icon" />
                  <div>
                    <span className="home-contact__item-label">Alamat Sekretariat:</span>
                    <span className="home-contact__item-val">
                      Gedung Menara Lancang Kuning Lt. 6<br />
                      Biro Pengadaan Barang/Jasa Setda Prov Riau<br />
                      Jl. Jend. Sudirman No. 460, Kel. Jadirejo, Kec. Sukajadi<br />
                      Kota Pekanbaru, Provinsi Riau
                    </span>
                  </div>
                </div>

                <div className="home-contact__item">
                  <Icon name="phone" size={18} className="home-contact__item-icon" />
                  <div>
                    <span className="home-contact__item-label">Telepon &amp; Contact Person:</span>
                    <span className="home-contact__item-val">
                      Contact Person (CP): 0811762451
                    </span>
                  </div>
                </div>

                <div className="home-contact__item">
                  <Icon name="mail" size={18} className="home-contact__item-icon" />
                  <div>
                    <span className="home-contact__item-label">Surat Elektronik (Email):</span>
                    <span className="home-contact__item-val">
                      pengaduan@riau.go.id / sekretariat@ifpi.or.id
                    </span>
                  </div>
                </div>

                <div className="home-contact__item">
                  <Icon name="clock" size={18} className="home-contact__item-icon" />
                  <div>
                    <span className="home-contact__item-label">Jam Pelayanan Verifikator:</span>
                    <span className="home-contact__item-val">
                      Senin – Kamis : 08:00 – 16:00 WIB<br />
                      Jumat : 08:00 – 16:30 WIB<br />
                      Sabtu, Minggu &amp; Libur Nasional : Formulir online tetap aktif 24 jam
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Kartu Kanal Koordinasi 3 OPD Pembina */}
            <div className="home-contact__card home-contact__card--opd">
              <h3 className="home-contact__card-title">Kanal Koordinasi 3 OPD Pembina Layanan</h3>

              <div className="home-contact__list">
                <div className="home-opd-item">
                  <strong>1. Biro Hukum Setda Provinsi Riau</strong>
                  <span className="role">Bidang Permasalahan &amp; Konsultasi Hukum</span>
                  <p>
                    Gedung Menara Lancang Kuning Lt. 5, Kantor Gubernur Riau, Jl. Jend. Sudirman Pekanbaru<br />
                    Layanan Konsultasi Regulasi: (0761) 31050 • birohukum@riau.go.id
                  </p>
                </div>

                <div className="home-opd-item">
                  <strong>2. Inspektorat Daerah &amp; Diskominfotik Prov. Riau</strong>
                  <span className="role">Bidang Konsultasi Terkait Pengaduan</span>
                  <p>
                    Sekretariat Pengawasan &amp; Verifikasi Aduan Pelayanan Publik Riau<br />
                    Helpdesk Pengaduan: (0761) 31256 • pengaduan@riau.go.id
                  </p>
                </div>

                <div className="home-opd-item">
                  <strong>3. Biro Administrasi Pimpinan / Protokol Prov. Riau</strong>
                  <span className="role">Bidang Permintaan Narasumber &amp; Undangan</span>
                  <p>
                    Bagian Komunikasi dan Protokol Pimpinan Pemprov Riau<br />
                    Koordinasi Agenda Resmi: (0761) 31258 • adpim@riau.go.id
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}



