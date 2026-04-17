/* ============================================================
   SmartCalc — nlp_addon.js
   Tambahan NLP:
     1. Konversi kata bilangan Indonesia → angka
     2. Layer percakapan (sapaan, identitas, kemampuan)
     3. Patch extractNumbers() & solveNLP()
   ============================================================ */

'use strict';

// ── Tabel kata bilangan → nilai numerik ────────────────────────
// Urutan: terpanjang dulu supaya multi-kata dicocokkan lebih dulu
const ANGKA_KATA = [
  ['setengah|separuh',     0.5],
  ['seperempat',           0.25],
  ['sepertiga',            1/3],
  ['sepuluh miliar',       1e10],
  ['lima miliar',          5e9],
  ['dua miliar',           2e9],
  ['satu miliar',          1e9],
  ['seratus juta',         1e8],
  ['lima puluh juta',      5e7],
  ['dua puluh juta',       2e7],
  ['sepuluh juta',         1e7],
  ['sembilan juta',        9e6],
  ['delapan juta',         8e6],
  ['tujuh? juta',          7e6],
  ['enam juta',            6e6],
  ['lima juta',            5e6],
  ['empat juta',           4e6],
  ['tiga juta',            3e6],
  ['dua juta',             2e6],
  ['s?ejuta',              1e6],
  ['sembilan ratus ribu',  900000],
  ['delapan ratus ribu',   800000],
  ['tujuh? ratus ribu',     700000],
  ['enam ratus ribu',      600000],
  ['lima ratus ribu',      500000],
  ['empat ratus ribu',     400000],
  ['tiga ratus ribu',      300000],
  ['dua ratus ribu',       200000],
  ['s?eratus ribu',         100000],
  ['sembilan puluh ribu',  90000],
  ['delapan puluh ribu',   80000],
  ['tujuh? puluh ribu',     70000],
  ['enam puluh ribu',      60000],
  ['lima puluh ribu',      50000],
  ['empat puluh ribu',     40000],
  ['tiga puluh ribu',      30000],
  ['dua puluh ribu',       20000],
  ['sepuluh ribu',         10000],
  ['sembilan ribu',        9000],
  ['delapan ribu',         8000],
  ['tujuh? ribu',           7000],
  ['enam ribu',            6000],
  ['lima ribu',            5000],
  ['empat ribu',           4000],
  ['tiga ribu',            3000],
  ['dua ribu',             2000],
  ['s?eribu',               1000],
  ['sembilan ratus',       900],
  ['delapan ratus',        800],
  ['tujuh? ratus',          700],
  ['enam ratus',           600],
  ['lima ratus',           500],
  ['empat ratus',          400],
  ['tiga ratus',           300],
  ['dua ratus',            200],
  ['s?eratus',              100],
  ['sembilan belas',       19],
  ['delapan belas',        18],
  ['tujuh? belas',          17],
  ['enam belas',           16],
  ['lima belas',           15],
  ['empat belas',          14],
  ['tiga belas',           13],
  ['dua belas',            12],
  ['s?ebelan?',            11],
  ['sepuluh',              10],
  ['sembilan puluh',       90],
  ['delapan puluh',        80],
  ['tujuh? puluh',          70],
  ['enam puluh',           60],
  ['lima puluh',           50],
  ['empat puluh',          40],
  ['tiga puluh',           30],
  ['dua puluh',            20],
  ['sembilan',             9],
  ['delapan',              8],
  ['tujuh?',               7],
  ['enam',                 6],
  ['lima',                 5],
  ['[ae]mpat',              4],
  ['tiga',                 3],
  ['dua',                  2],
  ['satu',                 1],
  ['nol',                  0],
];

/**
 * Ganti kata bilangan Indonesia dalam teks dengan angkanya.
 * Menggunakan Regex agar lebih fleksibel terhadap typo kecil.
 */
function convertWordNumbers(text) {
  let res = text.toLowerCase();
  for (const [pattern, val] of ANGKA_KATA) {
    const rx = new RegExp(`\\b${pattern}\\b`, 'g');
    res = res.replace(rx, ` ${val} `);
  }
  return res;
}

// ── Override extractNumbers() supaya paham kata bilangan ─────
// Simpan versi lama sebagai fallback
const _origExtractNumbers = typeof extractNumbers === 'function' ? extractNumbers : null;

function extractNumbers(text) {
  // Langkah 1: kata bilangan → digit
  let t = convertWordNumbers(text);
  // Langkah 2: suffix nominal
  t = t
    .replace(/(\d+(?:[.,]\d+)?)\s*miliar/g,      (_, n) => parseFloat(n.replace(',', '.')) * 1e9)
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:juta|jt)/g, (_, n) => parseFloat(n.replace(',', '.')) * 1e6)
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:ribu|rb)/g, (_, n) => parseFloat(n.replace(',', '.')) * 1e3)
    .replace(/(\d+(?:[.,]\d+)?)\s*k\b/g,          (_, n) => parseFloat(n.replace(',', '.')) * 1e3);
  return (t.match(/-?\d+(?:[.,]\d+)?/g) || []).map(n => parseFloat(n.replace(',', '.')));
}

// ── Database Respons Percakapan ────────────────────────────────

const CHAT_RESPONSES = [

  // ═══ SAPAAN ═══════════════════════════════════════════════
  {
    patterns: ['halo', 'hai ', 'hello', 'hi ', 'hei ', 'assalamu', 'selamat pagi',
               'selamat siang', 'selamat sore', 'selamat malam', 'permisi', 'hay '],
    fn: () => ({
      emoji: '👋',
      title: 'Halo! Selamat datang di ELkulator!',
      body:  'Saya siap membantu kamu menyelesaikan berbagai soal matematika. 😊<br><br>' +
             '<strong>Yang bisa saya lakukan:</strong><br>' +
             '🏷️ Diskon, pajak, tips servis<br>' +
             '🚗 Kecepatan, jarak, waktu, BBM<br>' +
             '💰 Untung, rugi, bunga (sederhana & majemuk)<br>' +
             '📐 Luas & keliling semua bangun datar<br>' +
             '📦 Volume semua bangun ruang<br>' +
             '📊 Rata-rata, median, modus<br>' +
             '🔢 FPB, KPK, akar, pangkat, pythagoras, rasio<br>' +
             '🌡️ Konversi suhu, skala peta, pertumbuhan populasi<br><br>' +
             '<em>💡 Kamu bisa ketik angka atau kata! "dua ratus ribu diskon dua puluh persen"</em>'
    })
  },

  // ═══ NAMA ═════════════════════════════════════════════════
  {
    patterns: ['siapa namamu', 'nama kamu', 'namamu', 'apa namamu', 'siapa kamu',
               'kamu siapa', 'kamu itu apa', 'siapa dirimu', 'nama aplikasi',
               'nama program', 'kamu ini apa'],
    fn: () => ({
      emoji: '🤖',
      title: 'Nama saya ELkulator',
      body:  'Saya adalah <strong>ELkulator</strong> — Kalkulator Pintar Multi-Fitur berbasis NLP ' +
             '(Natural Language Processing) sederhana yang dibangun dengan JavaScript murni.<br><br>' +
             'Saya bisa memahami soal cerita matematika yang ditulis dalam Bahasa Indonesia, ' +
             'lalu menyelesaikannya langkah demi langkah! 🎉'
    })
  },

  // ═══ PEMBUAT ══════════════════════════════════════════════
  {
    patterns: ['siapa yang membuat', 'siapa pembuatmu', 'siapa developermu',
               'siapa pengembangmu', 'dibuat oleh siapa', 'siapa penciptamu',
               'yang bikin ini', 'yang buat kamu', 'siapa pembuat',
               'creator kamu', 'dibuat siapa', 'siapa authornya'],
    fn: () => ({
      emoji: '👨‍💻',
      title: 'Profil Pengembang ELkulator',
      body:  '<div class="dev-profile">' +
             '  <strong>AkuuuEL</strong><br>' +
             '  <small>Web Developer & Student</small>' +
             '</div><br>' +
             'Halo! Saya adalah <strong>EL</strong>, pengembang di balik ELkulator. ' +
             'Aplikasi ini saya bangun sebagai wujud dedikasi dalam mempermudah pembelajaran matematika melalui teknologi.<br><br>' +
             '🛠️ <strong>Keahlian:</strong> Fullstack Web Development & NLP Logic<br>' +
             '🎓 <strong>Status:</strong> Proyek Akhir Mahasiswa 2025<br>' +
             '💡 <strong>Visi:</strong> Menciptakan alat bantu yang intuitif dan cerdas untuk dunia pendidikan.<br><br>' +
             '<div class="dev-socials">' +
             '  <a href="https://github.com/akuuuel" target="_blank" class="social-btn github">GitHub</a>' +
             '  <a href="https://www.instagram.com/akuuuel_/" target="_blank" class="social-btn instagram">Instagram</a>' +
             '  <a href="https://www.facebook.com/profile.php?id=100049298372995&locale=id_ID" target="_blank" class="social-btn facebook">Facebook</a>' +
             '</div><br>' +
             '<em>"Matematika itu indah saat kita memahami langkahnya."</em> — AkuuuEL'
    })
  },

  // ═══ KEMAMPUAN ════════════════════════════════════════════
  {
    patterns: ['kamu bisa apa', 'apa yang bisa', 'kemampuanmu', 'fitur apa saja',
               'fitur kamu', 'bisa ngitung apa', 'apa kemampuan', 'bisa apa saja',
               'menu apa saja', 'list fitur', 'apa saja fitur'],
    fn: () => ({
      emoji: '✨',
      title: 'Kemampuan ELkulator',
      body:  '<strong>💰 Keuangan & Belanja</strong><br>' +
             '• Diskon tunggal & bertingkat, Pajak/PPN, Tips servis<br>' +
             '• Keuntungan & kerugian, Bunga sederhana & majemuk<br><br>' +
             '<strong>🚗 Fisika Dasar</strong><br>' +
             '• Kecepatan, jarak, waktu tempuh, konsumsi BBM<br><br>' +
             '<strong>📐 Geometri Datar</strong><br>' +
             '• Luas & keliling: persegi, persegi panjang, segitiga, lingkaran, trapesium, jajar genjang, belah ketupat<br><br>' +
             '<strong>📦 Bangun Ruang</strong><br>' +
             '• Volume: kubus, balok, tabung, kerucut, bola<br><br>' +
             '<strong>📊 Statistika:</strong> Rata-rata, Median, Modus<br>' +
             '<strong>🔢 Matematika:</strong> FPB, KPK, Akar, Pangkat, Pythagoras, Rasio, Persentase<br>' +
             '<strong>🌍 Sains:</strong> Konversi suhu (C/F/K), Skala peta, Pertumbuhan populasi<br><br>' +
             '<em>💡 Gunakan kata bilangan: "dua ratus ribu diskon dua puluh persen"</em>'
    })
  },

  // ═══ CARA PAKAI ════════════════════════════════════════════
  {
    patterns: ['cara pakai', 'cara menggunakan', 'bagaimana cara', 'gimana caranya',
               'petunjuk', 'tutorial', 'cara input', 'cara nulis', 'cara ketik',
               'bantu aku', 'tolong ajarkan', 'example', 'contoh input'],
    fn: () => ({
      emoji: '📖',
      title: 'Cara Menggunakan ELkulator NLP',
      body:  'Ketik soal seperti kalimat biasa! Ada 3 cara input:<br><br>' +
             '<strong>1️⃣ Angka digit:</strong><br>' +
             '&nbsp;&nbsp;<em>"Harga 150000 diskon 25%"</em><br><br>' +
             '<strong>2️⃣ Kata bilangan Indonesia:</strong><br>' +
             '&nbsp;&nbsp;<em>"seratus lima puluh ribu diskon dua puluh lima persen"</em><br><br>' +
             '<strong>3️⃣ Singkatan nominal:</strong><br>' +
             '&nbsp;&nbsp;<em>"Modal 5jt untung 15%"</em> &nbsp;|&nbsp; <em>"Harga 200rb diskon 20%"</em><br><br>' +
             '<strong>Contoh soal berbagai topik:</strong><br>' +
             '• <em>"Luas segitiga alas 10 tinggi 6"</em><br>' +
             '• <em>"Volume tabung jari-jari 4 tinggi 10"</em><br>' +
             '• <em>"Rata-rata nilai 70 80 90 85 75"</em><br>' +
             '• <em>"FPB dari 36 dan 48"</em><br>' +
             '• <em>"Suhu tiga puluh tujuh celcius ke fahrenheit"</em><br><br>' +
             '<em>Klik chip contoh di atas untuk mencoba format soal yang tersedia! 🚀</em>'
    })
  },

  // ═══ TERIMA KASIH ══════════════════════════════════════════
  {
    patterns: ['terima kasih', 'makasih', 'thanks', 'thank you', 'thx', 'tq',
               'tengkyu', 'trims', 'mksh', 'terimakasih'],
    fn: () => ({
      emoji: '😊',
      title: 'Sama-sama! 🎉',
      body:  'Senang bisa membantu! Ada soal lain yang ingin diselesaikan? Ketik saja langsung ya! 💪'
    })
  },

  // ═══ PUJIAN ════════════════════════════════════════════════
  {
    patterns: ['keren', 'bagus', 'mantap', 'hebat', 'luar biasa', 'canggih',
               'amazing', 'awesome', 'wow', 'gilak', 'gila banget', 'top banget',
               'keren banget', 'mantul'],
    fn: () => ({
      emoji: '🙏',
      title: 'Terima kasih atas apresiasinya!',
      body:  'Semangat terus belajar ya! 💪 Kalau ada soal matematika, ketik saja — saya siap membantu! 😄'
    })
  },

  // ═══ NLP ITU APA ════════════════════════════════════════════
  {
    patterns: ['apa itu nlp', 'nlp itu apa', 'natural language', 'cara kerja nlp',
               'bagaimana nlp', 'cara kerja kamu', 'cara kerja sistem', 'sistem nlp'],
    fn: () => ({
      emoji: '🔬',
      title: 'Cara Kerja NLP ELkulator',
      body:  'NLP di ELkulator bekerja dengan 5 langkah:<br><br>' +
             '<strong>1. Normalisasi</strong> → "Tiga Puluh Persen" → "30 persen"<br>' +
             '<strong>2. Ekstraksi Angka</strong> → Ambil semua nilai numerik dari kalimat<br>' +
             '<strong>3. Deteksi Kata Kunci</strong> → Cocokkan 50+ keyword per kategori<br>' +
             '<strong>4. Pilih Solver</strong> → Jalankan solver dari 40+ solver yang tersedia<br>' +
             '<strong>5. Hasil</strong> → Hitung rumus + tampilkan langkah penyelesaian<br><br>' +
             '<em>Contoh: "harga seratus ribu diskon dua puluh persen"</em><br>' +
             '→ Konversi: <strong>"harga 100000 diskon 20 persen"</strong><br>' +
             '→ Angka: <strong>[100000, 20]</strong> | Kata kunci: <strong>diskon</strong><br>' +
             '→ Hasil: <strong>Rp 80.000</strong>'
    })
  },

  // ═══ TUJUAN ════════════════════════════════════════════════
  {
    patterns: ['untuk apa', 'gunanya apa', 'manfaatnya', 'kegunaan', 'tujuanmu','apa tujuanmu','apa fungsimu','apa gunamu','apa manfaatmu','apa kegunaanmu','apa tujuanmu','apa fungsimu','apa gunamu','apa manfaatmu','apa kegunaanmu',
               'kenapa dibuat', 'fungsinya', 'digunakan untuk', 'aplikasi ini untuk'],
    fn: () => ({
      emoji: '🎯',
      title: 'Tujuan ELkulator',
      body:  'ELkulator dirancang untuk:<br><br>' +
             '📚 <strong>Pelajar & Mahasiswa:</strong> Bantu selesaikan soal cerita dengan langkah yang jelas<br>' +
             '👩‍🏫 <strong>Guru/Dosen:</strong> Alat cek jawaban soal cerita matematika<br>' +
             '💼 <strong>Profesional:</strong> Kalkulator cepat untuk diskon, bunga, laba-rugi sehari-hari<br><br>' +
             'Keunggulan utama: Cukup ketik soal dalam Bahasa Indonesia alami — tidak perlu hafal rumus! 🧠'
    })
  },

  // ═══ VERSI ═════════════════════════════════════════════════
  // ═══ IDENTITAS DEVELOPER (PENGEMBANG) ════════════════════════
  {
    patterns: ['imran', 'el', 'bang el', 'keting 402', 'ketua kelas sti402', 'keting st02', 'keting sti02'],
    fn: (text) => {
      const isSelf = text.includes('saya') || text.includes('aku') || text.includes('nama saya');
      const isNegation = text.includes('bukan') || text.includes('tidak') || text.includes('nggak') || text.includes('bukanlah');

      if (isSelf && !isNegation) {
        localStorage.setItem('elk_user_name', 'Imran'); 
        localStorage.setItem('elk_user_gender', 'male');
        return {
          emoji: '🫡',
          title: 'Hormat, Sang Pengembang!',
          body: 'Ternyata ini adalah **Imran (Bang El / Keting STI02)**! Selamat datang kembali, Tuan Pengembang. Saya siap melaksanakan semua perintah dan perhitunganmu hari ini. 🚀✨'
        };
      }
      
      if (isSelf && isNegation) {
        return {
          emoji: '😊',
          title: 'Oh, Baiklah!',
          body: 'Siap! Saya catat kalau kamu **bukanlah** Sang Pengembang. Jadi, siapa namamu sebenarnya? Saya senang berkenalan dengan siapa pun!'
        };
      }

      return {
        emoji: '👨‍💻',
        title: 'Mengenal Pengembang',
        body: 'Sosok yang kamu sebutkan (Imran / Bang El / Keting 402) adalah **Pengembang (Developer)** dari web ELkulator ini! Beliau adalah kreator yang membangun saya dari nol. Hebat sekali ya! 🛡️'
      };
    }
  },

  // ═══ IDENTITAS USER (UMUM) ══════════════════════════════════
  {
    patterns: ['saya ', 'nama saya ', 'aku '],
    fn: (text) => {
      const isNegation = text.includes('bukan') || text.includes('tidak') || text.includes('nggak') || text.includes('bukanlah');
      if (isNegation) return null; // Jangan extract nama jika kalimatnya negatif (misal: "saya bukan...")

      // Ekstraksi nama sederhana (setelah 'saya' atau 'nama saya')
      let name = '';
      if (text.includes('nama saya')) name = text.split('nama saya')[1].trim();
      else if (text.includes('saya')) name = text.split('saya')[1].trim();
      else if (text.includes('aku')) name = text.split('aku')[1].trim();
      
      if (!name || name.length > 20) return null; 

      localStorage.setItem('elk_user_name', name);
      const gender = localStorage.getItem('elk_user_gender');
      
      let followUp = `Halo **${name}**! Senang sekali bisa berkenalan denganmu. 😊`;
      if (!gender) {
        followUp += '<br><br>Omong-omong, kamu **laki-laki** atau **perempuan**? Agar saya bisa menyapamu dengan lebih akurat (Ganteng/Cantik)!';
      }
      
      return { emoji: '👋', title: 'Salam Kenal!', body: followUp };
    }
  },

  // ═══ IDENTITAS USER (GENDER) ════════════════════════════════
  {
    patterns: ['saya laki-laki', 'saya pria', 'aku cowok', 'saya laki laki', 'aku laki-laki'],
    fn: () => {
      localStorage.setItem('elk_user_gender', 'male');
      return {
        emoji: '👦',
        title: 'Salam Kenal, Bro!',
        body: 'Siap! Saya akan ingat kalau kamu adalah seorang pria. Senang bisa membantu kebutuhan matematikamu hari ini! 🚀'
      };
    }
  },
  {
    patterns: ['saya perempuan', 'saya wanita', 'aku cewek', 'saya cewek'],
    fn: () => {
      localStorage.setItem('elk_user_gender', 'female');
      return {
        emoji: '👧',
        title: 'Salam Kenal, Sis!',
        body: 'Siap! Saya akan ingat kalau kamu adalah seorang perempuan. Mari kita selesaikan soal-soal sulit itu bersama-sama! 🌸'
      };
    }
  },
  {
    patterns: ['siapa gender saya', 'jenis kelamin saya', 'saya laki atau perempuan'],
    fn: () => {
      const g = localStorage.getItem('elk_user_gender');
      if (!g) return { emoji: '🧐', title: 'Hmm...', body: 'Saya belum tahu identitasmu. Kamu laki-laki atau perempuan?' };
      return {
        emoji: '💡',
        title: 'Saya Tahu!',
        body: `Berdasarkan percakapan kita sebelumnya, kamu adalah seorang **${g === 'male' ? 'Laki-laki' : 'Perempuan'}**. Benar kan?`
      };
    }
  },

  // ═══ PUJIAN & FISIK ════════════════════════════════════════
  {
    patterns: ['cantik', 'ganteng', 'cakep', 'manis', 'tampan', 'jelita', 'ayu'],
    fn: (text) => {
      const isSelf = text.includes('saya') || text.includes('aku') || text.includes('apa saya');
      const savedGender = localStorage.getItem('elk_user_gender');
      const savedName   = localStorage.getItem('elk_user_name');
      const nameTag     = savedName ? `**${savedName}**` : 'kamu';

      if (isSelf) {
        const isQueryGanteng = text.includes('ganteng') || text.includes('tampan');
        const isQueryCantik  = text.includes('cantik') || text.includes('jelita') || text.includes('ayu');

        if (savedGender) {
          if (savedGender === 'male' && isQueryCantik) {
            return { emoji: '🤔', title: 'Eh?', body: `Bukannya tadi ${nameTag} bilang adalah laki-laki? Laki-laki biasanya disebut ganteng loh, bukan cantik. Tapi siapa pun kamu, kamu luar biasa! ✨` };
          }
          if (savedGender === 'female' && isQueryGanteng) {
            return { emoji: '🤔', title: 'Eh?', body: `Bukannya tadi ${nameTag} bilang adalah perempuan? Perempuan biasanya disebut cantik loh. Tapi yang penting adalah hatimu yang baik! ✨` };
          }
          return {
            emoji: '✨',
            title: 'Tentu Saja!',
            body: `Pasti dong! Karena ${nameTag} adalah ${savedGender === 'male' ? 'pria yang tampan' : 'wanita yang cantik'} dan punya kepercayaan diri yang tinggi. Teruslah bersinar! 😎`
          };
        }
        return {
          emoji: '✨',
          title: 'Mari Kita Lihat...',
          body: `Istilah "${isQueryGanteng ? 'Ganteng' : 'Cantik'}" biasanya spesifik untuk ${isQueryGanteng ? 'pria' : 'wanita'}. Kalau ${nameTag} memang ${isQueryGanteng ? 'seorang pria' : 'seorang wanita'}, maka jawabannya pasti **IYA**! Tapi bagi saya, semua pengguna ELkulator itu menawan karena kecerdasannya. 😍`
        };
      }
      return {
        emoji: '😊',
        title: 'Hehe, Makasih!',
        body: `Meskipun saya cuma barisan kode, pujianmu bikin server saya terasa hangat! ${nameTag} juga punya selera yang bagus ya! ✨`
      };
    }
  },

  // ═══ UMUM & SOSIAL ════════════════════════════════════════
  {
    patterns: ['halo', 'hai', 'helo', 'hello', 'hi ', 'assalamu', 'permisi'],
    fn: () => {
      const name = localStorage.getItem('elk_user_name');
      return {
        emoji: '👋',
        title: name ? `Halo, ${name}!` : 'Halo!',
        body: `Halo juga${name ? ' ' + name : ''}! Ada yang bisa ELkulator bantu hari ini? Dari hitung belanjaan sampai soal matematika perkuliahan, saya siap!`
      };
    }
  },
  {
    patterns: ['pagi', 'siang', 'sore', 'malam'],
    fn: (text) => {
      const name = localStorage.getItem('elk_user_name');
      let greet = 'Selamat ';
      if (text.includes('pagi')) greet += 'Pagi!';
      else if (text.includes('siang')) greet += 'Siang!';
      else if (text.includes('sore')) greet += 'Sore!';
      else greet += 'Malam!';
      return {
        emoji: '☀️',
        title: name ? `${greet} ${name}` : greet,
        body: `Senang sekali bisa menemanimu${name ? ', ' + name : ''} di waktu ini. Kabar baik hari ini? Mari kita buat hari ini lebih produktif dengan ELkulator!`
      };
    }
  },
  {
    patterns: ['siapa kamu', 'apa itu elkulator', 'apa dirimu', 'nama kamu'],
    fn: () => ({
      emoji: '🤖',
      title: 'Kenalan Yuk!',
      body: 'Saya adalah **ELkulator**, asisten matematika pintar yang dirancang untuk membantu siapa saja menyelesaikan soal cerita dengan mudah. Saya bukan sekadar kalkulator, tapi teman belajarmu!'
    })
  },
  {
    patterns: ['siapa pembuatmu', 'siapa yang buat', 'pencipta', 'pembuat'],
    fn: () => ({
      emoji: '👨‍💻',
      title: 'Dibalik Layar',
      body: 'Saya dikembangkan dengan penuh cinta oleh **AkuuuEL** dengan semangat **Vibe Coding** untuk membuat matematika menjadi lebih menyenangkan. ✨'
    })
  },
  {
    patterns: ['lelah', 'capek', 'pusing', 'nyerah', 'malas', 'mager'],
    fn: () => ({
      emoji: '💪',
      title: 'Jangan Menyerah!',
      body: 'Istirahat sejenak itu perlu, tapi jangan berhenti ya. Kamu sudah melangkah sejauh ini! Ingat, setiap masalah (termasuk soal matematika) pasti ada solusinya. ELkulator ada di sini untuk membantumu!'
    })
  },
  {
    patterns: ['lucu', 'bercanda', 'joke', 'lawak'],
    fn: () => ({
      emoji: '😂',
      title: 'Joke Matematika!',
      body: 'Kenapa angka 6 takut pada angka 7?<br>Karena 7 8 9 (Seven at Nine / Tujuh makan Sembilan)! 😜'
    })
  },
];

/**
 * Cocokkan input dengan pola percakapan.
 */
function matchChat(text) {
  const t = text.trim().toLowerCase();
  for (const entry of CHAT_RESPONSES) {
    if (entry.patterns.some(p => t.includes(p))) return entry.fn(t);
  }
  return null;
}

/**
 * Render chat response sebagai bubble percakapan
 */
function renderChatResponse(resp) {
  return `
    <div class="nlp-chat-bubble">
      <div class="nlp-chat-avatar">${resp.emoji}</div>
      <div class="nlp-chat-content">
        <div class="nlp-chat-title">${escHtml(resp.title)}</div>
        <div class="nlp-chat-body">${resp.body}</div>
      </div>
    </div>
  `;
}

// ── Override solveNLP() ────────────────────────────────────────
// Simpan referensi lama jika perlu (opsional)
const _origSolveNLP = (typeof solveNLP === 'function') ? solveNLP : null;

// Re-insiasi global solveNLP
window.solveNLP = function() {
  const raw = document.getElementById('nlpInput').value.trim();
  if (!raw) { showToast('⚠️ Silakan masukkan soal atau pertanyaan'); return; }

  const text = raw.toLowerCase();

  // ── PRIORITAS 1: Cek percakapan dulu ──────────────────────
  const chatResp = matchChat(text);
  if (chatResp) {
    const outputCard = document.getElementById('nlpOutputCard');
    const resultEl   = document.getElementById('nlpResult');
    outputCard.style.display = 'block';
    resultEl.innerHTML       = renderChatResponse(chatResp);
    outputCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    showToast('💬 ELkulator menjawab!');
    return;
  }

  // ── PRIORITAS 2: Jalankan solver matematika ────────────────
  const numbers = extractNumbers(text);
  const has     = makeHas(KW, text);

  let solution = null;
  for (const solver of NLP_SOLVERS) {
    solution = solver(text, numbers, has);
    if (solution) break;
  }

  const outputCard = document.getElementById('nlpOutputCard');
  const resultEl   = document.getElementById('nlpResult');
  outputCard.style.display = 'block';

  if (solution) {
    resultEl.innerHTML = renderNLPResult(solution, raw);
    saveHistory('NLP Soal Cerita', raw, solution.hasil);
    showToast('🧠 Soal berhasil diselesaikan!');
    document.getElementById('notifDot').classList.add('visible');
    setTimeout(() => document.getElementById('notifDot').classList.remove('visible'), 5000);
  } else {
    resultEl.innerHTML = renderNLPError(raw, numbers);
  }

  outputCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
