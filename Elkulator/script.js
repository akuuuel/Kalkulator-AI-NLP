/* ============================================================
   SmartCalc — script.js
   Kalkulator Pintar Multi-Fitur
   Modul: NLP (30+ jenis soal), Umum, Diskon, Jarak,
          Konversi, Keuangan, Riwayat
   ============================================================ */

'use strict';

// ============================================================
// GLOBAL STATE
// ============================================================

const STORAGE_KEYS = {
  history:    'smartcalc_history',
  totalCount: 'smartcalc_total_count',
  theme:      'smartcalc_theme'
};

const calcState = {
  current:    '0',
  expression: '',
  operator:   null,
  prev:       null,
  fresh:      false
};

// ============================================================
// INISIALISASI AWAL
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initSidebar();
  initDistanceForm();
  renderHistory();
  updateTotalCount();
  
  // Set initial mode class
  const initialSection = 'nlp'; // Default active section
  document.body.classList.toggle('mode-nlp', initialSection === 'nlp');
});

// ============================================================
// NAVIGASI & SIDEBAR
// ============================================================

const ICON_THEME_DARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
const ICON_THEME_LIGHT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;

function initTheme() {
  const toggleBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const storedTheme = localStorage.getItem(STORAGE_KEYS.theme) || 'dark';

  if (storedTheme === 'light') {
    document.body.classList.add('light-mode');
    themeIcon.innerHTML = ICON_THEME_LIGHT;
  } else {
    themeIcon.innerHTML = ICON_THEME_DARK;
  }

  toggleBtn.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light-mode');
    const newTheme = isLight ? 'light' : 'dark';
    themeIcon.innerHTML = isLight ? ICON_THEME_LIGHT : ICON_THEME_DARK;
    localStorage.setItem(STORAGE_KEYS.theme, newTheme);
    showToast(`🎭 Mode ${isLight ? 'Terang' : 'Gelap'} Aktif`);
  });
}

function initSidebar() {
  const sidebar   = document.getElementById('sidebar');
  const overlay   = document.getElementById('overlay');
  const hamburger = document.getElementById('hamburger');
  const closeBtn  = document.getElementById('sidebarClose');

  hamburger.addEventListener('click', () => {
    sidebar.classList.add('open');
    overlay.classList.add('visible');
  });

  const closeSidebar = () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('visible');
  };

  closeBtn.addEventListener('click', closeSidebar);
  overlay.addEventListener('click', closeSidebar);

  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(item.dataset.section);
      if (window.innerWidth <= 768) closeSidebar();
    });
  });
}

function navigateTo(sectionId) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('section-' + sectionId);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navItem = document.getElementById('nav-' + sectionId);
  if (navItem) navItem.classList.add('active');

  // Toggle mode-nlp class for conditional navigation visibility
  document.body.classList.toggle('mode-nlp', sectionId === 'nlp');

  window.scrollTo({ top: 0, behavior: 'smooth' });
  updateHeaderTitle(sectionId);
  if (sectionId === 'history') renderHistory();
}

const PAGE_META = {
  nlp:      { title: '', subtitle: '' },
  general:  { title: '', subtitle: '' },
  discount: { title: '', subtitle: '' },
  distance: { title: '', subtitle: '' },
  convert:  { title: '', subtitle: '' },
  finance:  { title: '', subtitle: '' },
  history:  { title: '', subtitle: '' }
};

function updateHeaderTitle(sectionId) {
  const meta = PAGE_META[sectionId] || { title: 'SmartCalc', subtitle: '' };
  document.getElementById('pageTitle').textContent    = meta.title;
  document.getElementById('pageSubtitle').textContent = meta.subtitle;
}

// ============================================================
// MODUL 1: KALKULATOR UMUM
// ============================================================

function calcNum(digit) {
  if (calcState.fresh) {
    calcState.current = digit;
    calcState.fresh = false;
  } else {
    calcState.current = calcState.current === '0' ? digit : calcState.current + digit;
  }
  updateCalcDisplay();
}

function calcDot() {
  if (calcState.fresh) {
    calcState.current = '0.';
    calcState.fresh = false;
    updateCalcDisplay();
    return;
  }
  if (!calcState.current.includes('.')) {
    calcState.current += '.';
    updateCalcDisplay();
  }
}

function calcOp(op) {
  const curr = parseFloat(calcState.current);
  if (calcState.operator && !calcState.fresh) {
    const result = performCalc(calcState.prev, curr, calcState.operator);
    calcState.current = formatNum(result);
    calcState.prev = result;
  } else {
    calcState.prev = curr;
  }
  calcState.operator = op;
  calcState.expression = calcState.current + ' ' + opSymbol(op);
  calcState.fresh = true;
  updateCalcDisplay();
}

function calcEquals() {
  if (calcState.operator === null || calcState.prev === null) return;
  const curr    = parseFloat(calcState.current);
  const result  = performCalc(calcState.prev, curr, calcState.operator);
  const exprStr = `${calcState.prev} ${opSymbol(calcState.operator)} ${curr} =`;
  calcState.expression = exprStr;
  calcState.current    = formatNum(result);
  calcState.operator   = null;
  calcState.prev       = null;
  calcState.fresh      = true;
  updateCalcDisplay();
  saveHistory('Kalkulator', exprStr, formatNum(result));
  showToast('✅ Hasil: ' + formatNum(result));
}

function performCalc(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b !== 0 ? a / b : NaN;
    default:  return b;
  }
}

function calcPercent() {
  const val = parseFloat(calcState.current);
  calcState.current = formatNum(val / 100);
  updateCalcDisplay();
}

function calcSqrt() {
  const val = parseFloat(calcState.current);
  if (val < 0) { calcState.current = 'Error'; updateCalcDisplay(); return; }
  calcState.expression = '√(' + val + ')';
  calcState.current    = formatNum(Math.sqrt(val));
  calcState.fresh      = true;
  updateCalcDisplay();
  saveHistory('Kalkulator', '√(' + val + ')', calcState.current);
}

function calcPower() {
  const val = parseFloat(calcState.current);
  calcState.expression = val + '²';
  calcState.current    = formatNum(val * val);
  calcState.fresh      = true;
  updateCalcDisplay();
  saveHistory('Kalkulator', val + '²', calcState.current);
}

function calcPlusMinus() {
  calcState.current = formatNum(-parseFloat(calcState.current));
  updateCalcDisplay();
}

function calcDelete() {
  if (calcState.fresh || calcState.current.length <= 1) {
    calcState.current = '0';
  } else {
    calcState.current = calcState.current.slice(0, -1);
  }
  updateCalcDisplay();
}

function calcClear() {
  calcState.current    = '0';
  calcState.expression = '';
  calcState.operator   = null;
  calcState.prev       = null;
  calcState.fresh      = false;
  updateCalcDisplay();
}

function updateCalcDisplay() {
  document.getElementById('calcExpression').textContent = calcState.expression || '\u00A0';
  document.getElementById('calcResult').textContent     = calcState.current;
}

function opSymbol(op) {
  return { '+': '+', '-': '−', '*': '×', '/': '÷' }[op] || op;
}

// ============================================================
// MODUL 2: KALKULATOR DISKON
// ============================================================

function calcDiscount() {
  const harga  = parseFloat(document.getElementById('discHarga').value);
  const persen = parseFloat(document.getElementById('discPersen').value);

  if (isNaN(harga) || isNaN(persen) || harga <= 0) {
    document.getElementById('discPlaceholder').style.display = 'flex';
    document.getElementById('discRows').style.display        = 'none';
    return;
  }
  if (persen < 0 || persen > 100) { showToast('⚠️ Persentase diskon harus antara 0–100'); return; }

  const potongan   = harga * (persen / 100);
  const hargaAkhir = harga - potongan;

  document.getElementById('discPlaceholder').style.display  = 'none';
  document.getElementById('discRows').style.display         = 'flex';
  document.getElementById('discHargaAwal').textContent      = formatRupiah(harga);
  document.getElementById('discPotongan').textContent       = '- ' + formatRupiah(potongan);
  document.getElementById('discHargaAkhir').textContent     = formatRupiah(hargaAkhir);
  document.getElementById('discSaving').textContent         = `🎉 Hemat ${formatRupiah(potongan)} (${persen}%)`;

  saveHistory('Diskon', `Diskon ${persen}% dari ${formatRupiah(harga)}`, formatRupiah(hargaAkhir));
  showToast('✅ Harga akhir: ' + formatRupiah(hargaAkhir));
}

// ============================================================
// MODUL 3: KALKULATOR JARAK
// ============================================================

const DIST_CONFIG = {
  kecepatan: {
    fields: [
      { id: 'distJarak', label: 'Jarak (km)', placeholder: 'Contoh: 120' },
      { id: 'distWaktu', label: 'Waktu (jam)', placeholder: 'Contoh: 2' }
    ],
    formula: 'Kecepatan = Jarak ÷ Waktu',
    resultLabel: 'Kecepatan',
    unit: 'km/jam',
    calc: (a, b) => a / b
  },
  jarak: {
    fields: [
      { id: 'distKec',   label: 'Kecepatan (km/jam)', placeholder: 'Contoh: 60' },
      { id: 'distWaktu', label: 'Waktu (jam)',         placeholder: 'Contoh: 3' }
    ],
    formula: 'Jarak = Kecepatan × Waktu',
    resultLabel: 'Jarak',
    unit: 'km',
    calc: (a, b) => a * b
  },
  waktu: {
    fields: [
      { id: 'distJarak', label: 'Jarak (km)',          placeholder: 'Contoh: 180' },
      { id: 'distKec',   label: 'Kecepatan (km/jam)',  placeholder: 'Contoh: 60' }
    ],
    formula: 'Waktu = Jarak ÷ Kecepatan',
    resultLabel: 'Waktu',
    unit: 'jam',
    calc: (a, b) => a / b
  }
};

function initDistanceForm() { updateDistForm(); }

function updateDistForm() {
  const type   = document.getElementById('distType').value;
  const config = DIST_CONFIG[type];
  document.getElementById('distFields').innerHTML = config.fields.map(f => `
    <div class="form-group">
      <label for="${f.id}">${f.label}</label>
      <input type="number" id="${f.id}" class="form-input"
        placeholder="${f.placeholder}" min="0" oninput="calcDistance()" />
    </div>
  `).join('');
  document.getElementById('distPlaceholder').style.display = 'flex';
  document.getElementById('distRows').style.display        = 'none';
}

function calcDistance() {
  const type   = document.getElementById('distType').value;
  const config = DIST_CONFIG[type];
  const vals   = config.fields.map(f => {
    const el = document.getElementById(f.id);
    return el ? parseFloat(el.value) : NaN;
  });

  if (vals.some(v => isNaN(v) || v <= 0)) {
    document.getElementById('distPlaceholder').style.display = 'flex';
    document.getElementById('distRows').style.display        = 'none';
    return;
  }

  const result = config.calc(vals[0], vals[1]);
  if (!isFinite(result)) { showToast('⚠️ Tidak bisa membagi dengan nol'); return; }

  document.getElementById('distPlaceholder').style.display = 'none';
  document.getElementById('distRows').style.display        = 'flex';
  document.getElementById('distFormula').textContent       = '📐 ' + config.formula;
  document.getElementById('distResultLabel').textContent   = config.resultLabel;
  document.getElementById('distResultVal').textContent     = formatNum(result) + ' ' + config.unit;

  saveHistory('Jarak', `${config.formula} (${vals.join(', ')})`, formatNum(result) + ' ' + config.unit);
  showToast('✅ ' + config.resultLabel + ': ' + formatNum(result) + ' ' + config.unit);
}

// ============================================================
// MODUL 4: KONVERSI SATUAN
// ============================================================

const CONV_CONFIG = {
  cm_m:  { label: 'Nilai (cm)',    toUnit: 'meter',       formula: '÷ 100',               fn: v => v / 100 },
  m_km:  { label: 'Nilai (meter)', toUnit: 'kilometer',   formula: '÷ 1000',              fn: v => v / 1000 },
  km_m:  { label: 'Nilai (km)',    toUnit: 'meter',       formula: '× 1000',              fn: v => v * 1000 },
  m_cm:  { label: 'Nilai (meter)', toUnit: 'centimeter',  formula: '× 100',               fn: v => v * 100 },
  g_kg:  { label: 'Nilai (gram)',  toUnit: 'kilogram',    formula: '÷ 1000',              fn: v => v / 1000 },
  kg_g:  { label: 'Nilai (kg)',    toUnit: 'gram',        formula: '× 1000',              fn: v => v * 1000 },
  c_f:   { label: 'Suhu (°C)',     toUnit: '°Fahrenheit', formula: '(°C × 9/5) + 32',    fn: v => (v * 9 / 5) + 32 },
  f_c:   { label: 'Suhu (°F)',     toUnit: '°Celcius',    formula: '(°F − 32) × 5/9',    fn: v => (v - 32) * 5 / 9 }
};

function calcConvert() {
  const type  = document.getElementById('convType').value;
  const val   = parseFloat(document.getElementById('convValue').value);
  const cfg   = CONV_CONFIG[type];

  document.getElementById('convLabel').textContent = cfg.label;

  if (isNaN(val)) {
    document.getElementById('convPlaceholder').style.display = 'flex';
    document.getElementById('convResult').style.display      = 'none';
    return;
  }

  const converted = cfg.fn(val);
  const typeText  = document.getElementById('convType').options[document.getElementById('convType').selectedIndex].text;

  document.getElementById('convPlaceholder').style.display = 'none';
  document.getElementById('convResult').style.display      = 'block';
  document.getElementById('convBig').textContent           = formatNum(converted) + ' ' + cfg.toUnit;
  document.getElementById('convFormula').textContent       = `${val} ${typeText.split('→')[0].trim()} ${cfg.formula} = ${formatNum(converted)} ${cfg.toUnit}`;

  saveHistory('Konversi', `${val} → ${cfg.toUnit}`, formatNum(converted) + ' ' + cfg.toUnit);
}

// ============================================================
// MODUL 5: KALKULATOR KEUANGAN
// ============================================================

function switchTab(tabId) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
  document.getElementById('tab-' + tabId).classList.add('active');
}

function calcProfit() {
  const modal  = parseFloat(document.getElementById('profitModal').value);
  const persen = parseFloat(document.getElementById('profitPersen').value);

  if (isNaN(modal) || isNaN(persen) || modal <= 0 || persen < 0) {
    document.getElementById('profitPlaceholder').style.display = 'flex';
    document.getElementById('profitRows').style.display        = 'none';
    return;
  }

  const laba  = modal * (persen / 100);
  const total = modal + laba;

  document.getElementById('profitPlaceholder').style.display = 'none';
  document.getElementById('profitRows').style.display        = 'flex';
  document.getElementById('profitModalOut').textContent      = formatRupiah(modal);
  document.getElementById('profitLabaOut').textContent       = formatRupiah(laba);
  document.getElementById('profitTotalOut').textContent      = formatRupiah(total);

  saveHistory('Keuntungan', `Modal ${formatRupiah(modal)}, Untung ${persen}%`, formatRupiah(laba));
  showToast('✅ Keuntungan: ' + formatRupiah(laba));
}

function calcInterest() {
  const modal  = parseFloat(document.getElementById('intModal').value);
  const persen = parseFloat(document.getElementById('intPersen').value);
  const tahun  = parseFloat(document.getElementById('intTahun').value);

  if (isNaN(modal) || isNaN(persen) || isNaN(tahun) || modal <= 0 || persen < 0 || tahun <= 0) {
    document.getElementById('intPlaceholder').style.display = 'flex';
    document.getElementById('intRows').style.display        = 'none';
    return;
  }

  const bunga = modal * (persen / 100) * tahun;
  const total = modal + bunga;

  document.getElementById('intPlaceholder').style.display = 'none';
  document.getElementById('intRows').style.display        = 'flex';
  document.getElementById('intModalOut').textContent      = formatRupiah(modal);
  document.getElementById('intBungaOut').textContent      = formatRupiah(bunga);
  document.getElementById('intTotalOut').textContent      = formatRupiah(total);

  saveHistory('Bunga', `Pinjaman ${formatRupiah(modal)}, Bunga ${persen}%/tahun, ${tahun} tahun`, formatRupiah(total));
  showToast('✅ Total bayar: ' + formatRupiah(total));
}

// ============================================================
// MODUL 6: NLP SOAL CERITA — ENGINE DIPERLUAS
// Mendukung 40+ jenis soal cerita matematika dalam Bahasa Indonesia
// ============================================================

// ── Helpers NLP ──────────────────────────────────────────────

/**
 * Isi textarea NLP dengan contoh soal (dari chip)
 */
function fillExample(text) {
  document.getElementById('nlpInput').value = text;
  document.getElementById('nlpInput').focus();
}

/** Hapus input dan output NLP */
function clearNLP() {
  document.getElementById('nlpInput').value = '';
  document.getElementById('nlpOutputCard').style.display = 'none';
  document.getElementById('nlpResult').innerHTML = '';
}

/**
 * Ekstraksi angka cerdas dari teks.
 * Mendukung: angka biasa, desimal (koma/titik), rb/ribu/k, jt/juta, miliar.
 * Contoh: "5rb" → 5000 | "2,5 juta" → 2500000 | "100k" → 100000
 * @param {string} text - Teks sudah lowercase
 * @returns {number[]}
 */
function extractNumbers(text) {
  // Pra-proses: ganti suffix nominal ke angka penuh
  let t = text
    .replace(/(\d+(?:[.,]\d+)?)\s*miliar/g,      (_, n) => parseFloat(n.replace(',', '.')) * 1e9)
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:juta|jt)/g, (_, n) => parseFloat(n.replace(',', '.')) * 1e6)
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:ribu|rb)/g, (_, n) => parseFloat(n.replace(',', '.')) * 1e3)
    .replace(/(\d+(?:[.,]\d+)?)\s*k\b/g,         (_, n) => parseFloat(n.replace(',', '.')) * 1e3);

  return (t.match(/\d+(?:[.,]\d+)?/g) || []).map(n => parseFloat(n.replace(',', '.')));
}

/**
 * Buat fungsi has() — cek apakah teks mengandung kata kunci kategori tertentu
 * @param {Object} kw  - Keyword Map
 * @param {string} txt - Teks lowercase
 */
function makeHas(kw, txt) {
  return cat => (kw[cat] || []).some(k => txt.includes(k));
}

// ── KEYWORD MAP LENGKAP ────────────────────────────────────────

const KW = {
  // Harga & Belanja
  diskon:       ['diskon', 'potongan', 'poton', 'sale', 'promo', 'off', 'korting', 'hemat'],
  harga:        ['harga', 'biaya', 'bayar', 'rupiah', 'rp', 'beli', 'jual'],
  pajak:        ['pajak', 'ppn', 'tax', 'cukai'],
  harga_balik:  ['harga asli', 'harga asal', 'harga sebelum', 'sebelum diskon'],

  // Jarak-Kecepatan-Waktu
  jarak:     ['jarak', 'kilometer', 'km', 'jauh', 'menempuh', 'sepanjang'],
  kecepatan: ['kecepatan', 'laju', 'km/jam', 'kph', 'km per jam', 'cepat'],
  waktu:     ['waktu', 'jam', 'menit', 'detik', 'selama', 'durasi', 'lama', 'ditempuh',
              'berapa lama', 'berapa waktu', 'memerlukan waktu', 'butuh waktu'],

  // Keuangan
  modal:          ['modal', 'investasi', 'pokok', 'uang awal', 'dana awal'],
  untung:         ['untung', 'laba', 'keuntungan', 'profit', 'gain'],
  rugi:           ['rugi', 'kerugian', 'loss'],
  bunga:          ['bunga', 'suku bunga', 'bunga bank', 'interest'],
  pinjam:         ['pinjam', 'utang', 'kredit', 'pinjaman'],
  tahun:          ['tahun', 'year', 'tahunan', 'per tahun'],
  bunga_majemuk:  ['bunga majemuk', 'compound', 'berbunga majemuk'],

  // Geometri — Luas
  luas:         ['luas', 'area', 'luasnya', 'hitung luas'],
  persegi:      ['persegi', 'bujur sangkar', 'kotak'],
  persegipj:    ['persegi panjang', 'persegipanjang', 'panjang lebar'],
  segitiga:     ['segitiga', 'segi tiga', 'triangle'],
  lingkaran:    ['lingkaran', 'bulat', 'circle', 'radius', 'jari-jari', 'diameter'],
  trapesium:    ['trapesium', 'trapezoid'],
  jajar:        ['jajar genjang', 'jajargenjang', 'parallelogram'],
  belahketupat: ['belah ketupat', 'belahketupat', 'rhombus', 'wajik'],

  // Keliling
  keliling: ['keliling', 'perimeter', 'mengelilingi', 'pagar', 'kll'],

  // Volume
  volume:  ['volume', 'isi', 'kapasitas', 'vol'],
  kubus:   ['kubus', 'cube'],
  balok:   ['balok', 'kotak 3d'],
  tabung:  ['tabung', 'silinder', 'cylinder'],
  kerucut: ['kerucut', 'cone'],
  bola3d:  ['bola', 'sphere'],
  prisma:  ['prisma'],

  // Statistika
  ratarata: ['rata-rata', 'rata rata', 'average', 'mean', 'rerata'],
  median:   ['median', 'nilai tengah', 'tengah-tengah'],
  modus:    ['modus', 'mode', 'paling sering'],

  // Persentase umum
  persen: ['persen', '%', 'percent', 'persentase'],

  // Pythagoras
  pythagoras: ['pythagoras', 'hipotenusa', 'sisi miring', 'pitagoras', 'teorema'],
  siku:       ['siku-siku', 'siku2', 'tegak lurus'],

  // BBM
  bbm: ['bbm', 'bensin', 'solar', 'bahan bakar', 'fuel', 'konsumsi bbm', 'km/liter', 'km per liter'],

  // Rasio
  rasio: ['rasio', 'perbandingan', 'berbanding', 'ratio'],

  // Suhu
  suhu:    ['suhu', 'temperatur', 'derajat'],
  celcius: ['celcius', 'celsius', '°c'],
  fahr:    ['fahrenheit', '°f'],
  kelvin:  ['kelvin'],

  // Skala Peta
  skala: ['skala', 'peta', 'denah', 'scale'],

  // FPB & KPK
  fpb: ['fpb', 'gcd', 'faktor persekutuan terbesar', 'pembagi terbesar'],
  kpk: ['kpk', 'lcm', 'kelipatan persekutuan terkecil'],

  // Akar & Pangkat
  akar:    ['akar', 'akar kuadrat', 'sqrt', '√'],
  pangkat: ['pangkat', 'kuadrat', 'kubik', 'eksponen'],

  // Operasi Dasar
  tambah: ['tambah', 'plus', 'ditambah', 'jumlah', 'total', 'gabung'],
  kurang: ['kurang', 'dikurang', 'selisih', 'sisa', 'berkurang', 'susut'],
  kali:   ['kali', 'dikali', 'perkalian', 'hasil kali'],
  bagi:   ['bagi', 'dibagi', 'pembagian', 'hasil bagi'],

  // Populasi / Pertumbuhan
  populasi: ['populasi', 'penduduk', 'pertumbuhan', 'pertambahan jumlah'],

  // Diskon Bertingkat
  diskon2: ['diskon bertingkat', 'double diskon', 'diskon dua kali'],

  // Tips / Uang Servise
  tips: ['tips', 'tip', 'servis', 'service charge'],

  // Pengetahuan Perguruan Tinggi / Lanjut
  kuadrat: ['persamaan kuadrat', 'akar-akar', 'diskriminan', 'x^2', 'x kuadarat'],
  trig:    ['sin', 'cos', 'tan', 'sinus', 'cosinus', 'tangen', 'derajat'],
  kalkulus: ['turunan', 'derivatif', 'diferensial'],
  reverse: ['berapa kali berapa', 'kali berapa jadi', 'dikali berapa supaya'],

  // Listrik
  listrik: ['watt', 'kwh', 'daya', 'listrik', 'pemakaian', 'energi', 'tarif'],
  // Kesehatan
  bmi:     ['bmi', 'berat badan', 'tubuh ideal', 'body mass index'],
  // Cicilan
  cicilan: ['angsuran', 'cicil', 'tenor', 'per bulan', 'pinjaman'],
  // Waktu & Usia
  usia:    ['umur', 'usia', 'lahir tahun', 'sampai jam', 'durasi'],
};

// ── Utility Math ──────────────────────────────────────────────

function gcd(a, b) { return b === 0 ? Math.abs(a) : gcd(b, a % b); }
function lcm(a, b) { return (Math.abs(a) / gcd(a, b)) * Math.abs(b); }

/**
 * Deteksi nada bahasa (Tone) dari input.
 */
function detectTone(text) {
  const casualWords  = ['aku', 'kamu', 'gue', 'lu', 'mager', 'dong', 'sih', 'kok', 'deh', 'aja', 'banget', 'keren', 'tuju', 'gimana', 'hitungin'];
  const englishWords = ['distance', 'speed', 'time', 'how', 'calculate', 'area', 'volume', 'profit', 'loss', 'discount'];
  const lowText = text.toLowerCase();
  if (englishWords.some(w => lowText.includes(w))) return 'english';
  if (casualWords.some(w => lowText.includes(w))) return 'casual';
  return 'formal';
}

/**
 * Mencari angka dalam 'nums' yang paling dekat dengan salah satu kata kunci 'keywords' dalam 'text'.
 * Ini untuk mencegah variabel tertukar (misal Jarak dianggap Kecepatan).
 */
function getVar(text, keywords, nums) {
  if (nums.length === 0) return 0;
  if (nums.length === 1) return nums[0];
  const lowText = text.toLowerCase();

  // Ganti kata kunci ke posisi index terdekat
  let kwPos = -1;
  for (const kw of keywords) {
    const p = lowText.indexOf(kw);
    if (p !== -1 && (kwPos === -1 || p < kwPos)) kwPos = p;
  }
  if (kwPos === -1) return nums[0];

  let bestNum = nums[0];
  let minDiff = Infinity;
  nums.forEach(n => {
    const s = n.toString();
    let p = lowText.indexOf(s);
    while (p !== -1) {
      const diff = Math.abs(p - kwPos);
      if (diff < minDiff) { minDiff = diff; bestNum = n; }
      p = lowText.indexOf(s, p + 1);
    }
  });
  return bestNum;
}

/** Helper buat objek solusi standar */
function makeSol(jenis, emoji, diketahui, rumus, langkah, label, hasil, narasi, penjabaran) {
  return { jenis, emoji, diketahui, rumus, langkah, label, hasil, narasi, penjabaran };
}

// ── PIPELINE SOLVER ────────────────────────────────────────────
// Urutan deteksi penting — dari yang paling spesifik ke yang umum

const NLP_SOLVERS = [
  // Matematika Dasar Khusus
  solveAkar,
  solvePangkat,
  solveFPB,
  solveKPK,
  // Lanjut / Perguruan Tinggi
  solveQuadratic,
  solveTrig,
  solveDerivatif,
  solveReverseMath,
  // Keuangan & Belanja
  solveDiskonBertingkat,
  solveDiskon,
  solvePajak,
  solveHargaReverse,
  solveKeuntungan,
  solveKerugian,
  solveBungaMajemuk,
  solveBungaSederhana,
  solveTips,
  // Fisika & Utilitas
  solveKecepatan,
  solveJarakNLP,
  solveWaktuNLP,
  solveListrik,
  solveBMI,
  solveUmur,
  solveDurasiWaktu,
  // Keuangan
  solveCicilan,
  // BBM
  solveBBM,
  // Statistika
  solveRataRata,
  solveMedian,
  solveModus,
  // Geometri — Luas
  solveLuasPersegi,
  solveLuasPersegipj,
  solveLuasSegitiga,
  solveLuasLingkaran,
  solveLuasTrapesium,
  solveLuasJajar,
  solveLuasBelah,
  // Geometri — Keliling
  solveKelilingPersegi,
  solveKelilingPersegipj,
  solveKelilingLingkaran,
  solveKelilingSegitiga,
  // Volume
  solveVolumeKubus,
  solveVolumeBalok,
  solveVolumeTabung,
  solveVolumeKerucut,
  solveVolumeBola,
  // Lainnya
  solvePythagoras,
  solveRasio,
  solveSuhu,
  solveSkala,
  solvePopulasi,
  solvePersen,
  // Aritmatika Dasar (paling bawah — fallback)
  solveAritmatikaCampuran,
  solveTambah,
  solveKurang,
  solveKali,
  solveBagi,
];

// ── FUNGSI UTAMA NLP ───────────────────────────────────────────

/**
 * Orkestrasi penyelesaian soal cerita:
 * 1. Normalisasi & ekstraksi angka
 * 2. Build has() dari keyword map
 * 3. Iterate solver pipeline → ambil hasil pertama yang valid
 * 4. Render output atau pesan error
 */
function solveNLP() {
  const raw = document.getElementById('nlpInput').value.trim();
  if (!raw) { showToast('⚠️ Silakan masukkan soal cerita terlebih dahulu'); return; }

  const text    = raw.toLowerCase();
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

// ============================================================
// SOLVER INDIVIDU
// Konvensi: setiap fungsi menerima (text, nums, has)
//           dan mengembalikan objek solusi atau null
// ============================================================

// ─── MATEMATIKA DASAR KHUSUS ──────────────────────────────────

/** Akar Kuadrat: "akar kuadrat 144" */
function solveAkar(text, nums, has) {
  if (!has('akar') || nums.length < 1) return null;
  const n = nums[0];
  if (n < 0) return null;
  const h = Math.sqrt(n);
  const tone = detectTone(text);
  const narasi = {
    formal: `Akar kuadrat dari ${n} adalah mencari bilangan yang jika dikalikan dengan dirinya sendiri akan menghasilkan ${n}.`,
    casual: `Nyari akar kuadrat itu sebenernya nyari angka yang kalau dikali angka itu sendiri hasilnya jadi ${n}.`,
    english: `The square root of ${n} is a number that, when multiplied by itself, equals ${n}.`
  }[tone];

  return makeSol('Akar Kuadrat', '√',
    [`Bilangan = ${n}`],
    'Hasil = √n',
    [`√${n} = ${formatNum(h)}`],
    `√${n}`, formatNum(h), narasi);
}

/** Pangkat: "7 pangkat 3" / "5 kuadrat" / "3 kubik" */
function solvePangkat(text, nums, has) {
  if (!has('pangkat') || nums.length < 1) return null;
  let n   = nums[0];
  let exp = text.includes('kubik') || text.includes('³') ? 3
            : (text.includes('kuadrat') || text.includes('²')) ? 2
            : nums.length >= 2 ? nums[1] : 2;
  const h  = Math.pow(n, exp);
  const tone = detectTone(text);
  const nsr = tone === 'casual' ? `Angka ${n} tinggal dikaliin sama dirinya sendiri sebanyak ${exp} kali.` : `Perpangkatan adalah operasi perkalian berulang. ${n} dipangkatkan ${exp} berarti ${n} dikalikan sebanyak ${exp} kali.`;
  return makeSol(`Perpangkatan (Pangkat ${exp})`, '🔢',
    [`Bilangan (n) = ${n}`, `Pangkat = ${exp}`],
    `Hasil = n ^ ${exp}`,
    [`${n} ^ ${exp} = ${formatNum(h)}`],
    'Hasil Pangkat', formatNum(h), nsr);
}

/** FPB: "FPB dari 36 dan 48" */
function solveFPB(text, nums, has) {
  if (!has('fpb') || nums.length < 2) return null;
  const a = Math.round(nums[0]), b = Math.round(nums[1]);
  const h = gcd(a, b);
  const steps = [];
  let x = a, y = b;
  while (y) {
    steps.push(`FPB(${x}, ${y}) → ${x} mod ${y} = ${x % y}`);
    [x, y] = [y, x % y];
  }
  steps.push(`FPB = ${h}`);
  const nsr = `FPB (Faktor Persekutuan Terbesar) adalah angka terbesar yang bisa membagi habis kedua bilangan tersebut. Kita mencarinya menggunakan Algoritma Euclidean.`;
  return makeSol('FPB (Faktor Persekutuan Terbesar)', '🔵',
    [`Bilangan A = ${a}`, `Bilangan B = ${b}`],
    'Algoritma Euclidean: FPB(a,b) = FPB(b, a mod b)',
    steps, `FPB(${a}, ${b})`, String(h), nsr);
}

/** KPK: "KPK dari 4 dan 6" */
function solveKPK(text, nums, has) {
  if (!has('kpk') || nums.length < 2) return null;
  const a = Math.round(nums[0]), b = Math.round(nums[1]);
  const f = gcd(a, b);
  const h = lcm(a, b);
  const narasi = `KPK adalah kelipatan terkecil yang sama dari kedua bilangan ${a} dan ${b}.`;
  return makeSol('KPK — Kelipatan Persekutuan Terkecil', '🟢',
    [`Bilangan A = ${a}`, `Bilangan B = ${b}`],
    'KPK(a,b) = (a × b) ÷ FPB(a,b)',
    [
      `FPB(${a}, ${b}) = ${f}`,
      `KPK = (${a} × ${b}) ÷ ${f} = ${a*b} ÷ ${f} = ${formatNum(h)}`
    ],
    `KPK(${a}, ${b})`, formatNum(h), narasi);
}

// ─── KEUANGAN & BELANJA ───────────────────────────────────────

/** Diskon bertingkat: "diskon 20% lalu diskon lagi 10%" */
function solveDiskonBertingkat(text, nums, has) {
  if (!has('diskon2') || nums.length < 3) return null;
  const harga = nums[0], d1 = nums[1], d2 = nums[2];
  const setelah1 = harga * (1 - d1/100);
  const setelah2 = setelah1 * (1 - d2/100);
  const total    = harga - setelah2;
  const nsr = `Diskon bertingkat bukan dijumlahkan (misal 20%+10% ≠ 30%), tapi dihitung berurutan. Harga didiskon ${d1}% dulu, baru hasilnya didiskon lagi ${d2}%.`;
  return makeSol('Diskon Bertingkat', '🏷️🏷️',
    [`Harga asal = ${formatRupiah(harga)}`, `Diskon 1 = ${d1}%`, `Diskon 2 = ${d2}%`],
    'Harga Akhir = Harga × (1−d₁/100) × (1−d₂/100)',
    [
      `Setelah diskon 1: ${formatRupiah(harga)} × ${1-d1/100} = ${formatRupiah(setelah1)}`,
      `Setelah diskon 2: ${formatRupiah(setelah1)} × ${1-d2/100} = ${formatRupiah(setelah2)}`,
      `Total hemat = ${formatRupiah(total)}`
    ],
    'Harga Akhir', formatRupiah(setelah2), nsr);
}

/** Diskon: "harga 100000 diskon 15%" */
function solveDiskon(text, nums, has) {
  if (!has('diskon') || nums.length < 2) return null;

  const price  = getVar(text, KW.harga, nums);
  const pct = getVar(text, KW.diskon, nums.filter(n => n !== price));
  if (!price || !pct) return null;
  
  const disc    = price * (pct / 100);
  const final  = price - disc;
  const tone   = detectTone(text);

  const narasi = {
    formal: `Untuk menghitung diskon, kita mengalikan harga awal (${formatRupiah(price)}) dengan persentase diskon (${pct}%). Hasil potongan tersebut kemudian dikurangi dari harga awal.`,
    casual: `Caranya, kita cari tahu dulu potongan harganya berapa (${formatRupiah(price)} dikali ${pct}%). Terus, harga aslinya tinggal dipotong sama hasil tadi deh. Jadi lebih murah!`,
    english: `To calculate the discount, we find the discount amount by multiplying the original price (${formatRupiah(price)}) by the percentage (${pct}%). Then subtract it from the total.`
  }[tone];
  
  const penjabaran = `Jadi, untuk mendapatkan potongan sebesar <strong>${formatRupiah(disc)}</strong> dari harga awal <strong>${formatRupiah(price)}</strong>, Anda mendapatkan diskon sebesar ${pct}%. Sehingga, jumlah yang perlu dibayarkan adalah <strong>${formatRupiah(final)}</strong>.`;

  return makeSol('Kalkulator Diskon', '🏷️',
    [`Harga Awal = ${formatRupiah(price)}`, `Diskon = ${pct}%`],
    'Diskon = Harga × (Persen ÷ 100)',
    [`Potongan = ${formatRupiah(price)} × ${pct}% = ${formatRupiah(disc)}`, `Total = ${formatRupiah(price)} − ${formatRupiah(disc)} = ${formatRupiah(final)}`],
    'Harga Akhir', formatRupiah(final), narasi, penjabaran);
}

/** Pajak / PPN: "beli laptop 5000000 pajak 11%" */
function solvePajak(text, nums, has) {
  if (!has('pajak') || nums.length < 2) return null;
  const harga = getVar(text, KW.harga, nums);
  const ppn   = getVar(text, KW.pajak, nums.filter(n => n !== harga));
  if (!harga || !ppn) return null;

  const tax   = harga * (ppn / 100);
  const total = harga + tax;
  const tone  = detectTone(text);

  const narasi = {
    formal: `Perhitungan pajak dilakukan dengan menambahkan nilai pajak (Hasil kali harga dengan persentase pajak ${ppn}%) ke harga dasar barang.`,
    casual: `Harga barangnya ditambahin sama pajaknya nih. Pajaknya diitung dari ${ppn}% dikali harga aslinya (${formatRupiah(harga)}). Jadi totalnya segini ya!`,
    english: `Tax is calculated by adding the tax amount (${ppn}% of the price) to the base price (${formatRupiah(harga)}).`
  }[tone];

  return makeSol('Pajak / PPN', '🧾',
    [`Harga = ${formatRupiah(harga)}`, `PPN = ${ppn}%`],
    'Total = Harga + (Harga × PPN/100)',
    [
      `Nilai Pajak = ${formatRupiah(harga)} × ${ppn}/100 = ${formatRupiah(tax)}`,
      `Total = ${formatRupiah(harga)} + ${formatRupiah(tax)} = ${formatRupiah(total)}`
    ],
    'Total Harga + Pajak', formatRupiah(total), narasi);
}

/** Cari harga sebelum diskon: "harga setelah diskon 80000 diskon 20%" */
function solveHargaReverse(text, nums, has) {
  if (!has('harga_balik') || nums.length < 2) return null;
  const akhir = getVar(text, KW.harga, nums);
  const persen = getVar(text, KW.diskon, nums.filter(n => n !== akhir));
  if (persen <= 0 || persen >= 100) return null;
  const awal = akhir / (1 - persen/100);
  const tone = detectTone(text);
  
  const narasi = {
    formal: `Untuk menemukan harga awal sebelum diskon, kita membagi harga akhir (${formatRupiah(akhir)}) dengan faktor (1 - diskon%). Ini memberikan nilai asli barang tersebut.`,
    casual: `Kita itung mundur ya. Harga ${formatRupiah(akhir)} itu kan udah kepotong ${persen}%. Jadi kita bagi aja sama sisa persentasenya buat tau harga aslinya.`,
    english: `To find the original price before the discount, we divide the final price (${formatRupiah(akhir)}) by the percentage factor (1 - discount).`
  }[tone];

  return makeSol('Harga Asal Sebelum Diskon', '🔍',
    [`Harga setelah diskon = ${formatRupiah(akhir)}`, `Diskon = ${persen}%`],
    'Harga Awal = Harga Akhir ÷ (1 − Diskon/100)',
    [
      `Faktor = 1 − ${persen}/100 = ${formatNum(1-persen/100)}`,
      `Harga Awal = ${formatRupiah(akhir)} ÷ ${formatNum(1-persen/100)} = ${formatRupiah(awal)}`
    ],
    'Harga Asal', formatRupiah(awal), narasi);
}

/** Keuntungan: "modal 2000000 untung 15%" */
function solveKeuntungan(text, nums, has) {
  if ((!has('untung')) || !has('modal') || nums.length < 2) return null;
  const modal = getVar(text, KW.modal, nums);
  const pct = getVar(text, KW.untung, nums.filter(n => n !== modal));
  const laba  = modal * (pct / 100);
  const total = modal + laba;
  const tone  = detectTone(text);

  const narasi = {
    english: `Profit is calculated by multiplying the capital (${formatRupiah(modal)}) by the profit percentage (${persen}%).`
  }[tone];

  return makeSol('Keuntungan Usaha', '💹',
    [`Modal = ${formatRupiah(modal)}`, `% Untung = ${persen}%`],
    'Keuntungan = Modal × Persen/100',
    [
      `Keuntungan = ${formatRupiah(modal)} × ${persen}/100 = ${formatRupiah(laba)}`,
      `Total Pendapatan = ${formatRupiah(modal)} + ${formatRupiah(laba)} = ${formatRupiah(total)}`
    ],
    'Keuntungan', formatRupiah(laba), narasi);
}

/** Kerugian: "modal 500000 rugi 8%" */
function solveKerugian(text, nums, has) {
  if (!has('rugi') || nums.length < 2) return null;
  const modal = getVar(text, KW.modal, nums);
  const persen = getVar(text, KW.rugi, nums.filter(n => n !== modal));
  const rugi  = modal * (persen / 100);
  const sisa  = modal - rugi;
  const tone  = detectTone(text);

  const narasi = {
    formal: `Kerugian dihitung dengan mengalikan modal awal (${formatRupiah(modal)}) dengan persentase kerugian (${persen}%).`,
    casual: `Sayang banget nih, ada rugi ${persen}% dari modalmu yang ${formatRupiah(modal)}. Jadi nilai ruginya segini.`,
    english: `Loss is calculated by multiplying the initial capital (${formatRupiah(modal)}) by the loss percentage (${persen}%).`
  }[tone];

  return makeSol('Kerugian Usaha', '📉',
    [`Modal = ${formatRupiah(modal)}`, `% Rugi = ${persen}%`],
    'Kerugian = Modal × Persen/100',
    [
      `Kerugian = ${formatRupiah(modal)} × ${persen}/100 = ${formatRupiah(rugi)}`,
      `Sisa Modal = ${formatRupiah(modal)} − ${formatRupiah(rugi)} = ${formatRupiah(sisa)}`
    ],
    'Kerugian', formatRupiah(rugi), narasi);
}

/** Bunga Majemuk: "bunga majemuk 1000000 8% 3 tahun" */
function solveBungaMajemuk(text, nums, has) {
  if (!has('bunga_majemuk') || nums.length < 3) return null;
  const P = nums[0], r = nums[1]/100, t = nums[2];
  const A  = P * Math.pow(1 + r, t);
  const bT = A - P;
  const tone = detectTone(text);

  const narasi = {
    formal: `Bunga majemuk dihitung dengan pertumbuhan eksponensial, di mana bunga periode berikutnya dihitung dari modal yang sudah ditambah bunga sebelumnya.`,
    casual: `Ini sistem bunga berbunga! Jadi duitmu tumbuh lebih cepet karena tiap tahun bunganya diitung dari total saldo terakhir.`,
    english: `Compound interest is calculated on the principal and also on the accumulated interest of previous periods.`
  }[tone];

  return makeSol('Bunga Majemuk (Compound Interest)', '📈',
    [`Modal (P) = ${formatRupiah(P)}`, `Suku bunga (r) = ${nums[1]}%/tahun`, `Waktu (t) = ${t} tahun`],
    'A = P × (1 + r)^t',
    [
      `A = ${formatRupiah(P)} × (1 + ${nums[1]}/100)^${t}`,
      `A = ${formatRupiah(P)} × ${formatNum(Math.pow(1 + r, t))}`,
      `A = ${formatRupiah(A)}`,
      `Total Bunga = ${formatRupiah(A)} − ${formatRupiah(P)} = ${formatRupiah(bT)}`
    ],
    'Nilai Akhir', formatRupiah(A), narasi);
}

/** Bunga Sederhana: "pinjaman 5jt bunga 8% 2 tahun" */
function solveBungaSederhana(text, nums, has) {
  if (!has('bunga') || nums.length < 2) return null;
  const modal  = getVar(text, KW.modal, nums);
  const persen = getVar(text, KW.bunga, nums.filter(n => n !== modal));
  const tahun  = nums[2] || 1;
  const bunga  = modal * (persen / 100) * tahun;
  const total  = modal + bunga;
  const tone   = detectTone(text);

  const narasi = {
    formal: `Bunga sederhana dihitung secara tetap berdasarkan modal awal (${formatRupiah(modal)}) dikali suku bunga (${persen}%) dan durasi waktu (${tahun} tahun).`,
    casual: `Pekitungan bunganya simpel aja, modalmu dikali persenan bunga terus dikali berapa lama minjemnya. Gapake ribet!`,
    english: `Simple interest is calculated as the principal multiplied by the interest rate and the time duration.`
  }[tone];

  return makeSol('Bunga Pinjaman Sederhana', '🏦',
    [`Modal/Pokok = ${formatRupiah(modal)}`, `Suku Bunga = ${persen}%/tahun`, `Waktu = ${tahun} tahun`],
    'Bunga = P × r × t',
    [
      `Bunga = ${formatRupiah(modal)} × ${persen}% × ${tahun} = ${formatRupiah(bunga)}`,
      `Total Bayar = ${formatRupiah(modal)} + ${formatRupiah(bunga)} = ${formatRupiah(total)}`
    ],
    'Total Bunga', formatRupiah(bunga), narasi);
}

/** Tips / Servis: "harga makan 200000 tips 15%" */
function solveTips(text, nums, has) {
  if (!has('tips') || nums.length < 2) return null;
  const harga  = getVar(text, KW.harga, nums);
  const persen = getVar(text, KW.tips, nums.filter(n => n !== harga));
  const tipVal = harga * (persen / 100);
  const total  = harga + tipVal;
  const tone   = detectTone(text);

  const narasi = {
    formal: `Uang tips atau servis dihitung dari persentase (${persen}%) nilai tagihan utama (${formatRupiah(harga)}).`,
    casual: `Tipsnya diitung dari ${persen}% total makanmu. Jadi tip yang perlu dikasih itu ${formatRupiah(tipVal)}. Totalnya jadi segini!`,
    english: `Service tips are calculated as a percentage (${persen}%) of the original bill amount.`
  }[tone];

  return makeSol('Tips / Uang Servis', '🍽️',
    [`Tagihan = ${formatRupiah(harga)}`, `Tips = ${persen}%`],
    'Total = Tagihan + (Tagihan × Tips/100)',
    [
      `Tips = ${formatRupiah(harga)} × ${persen}/100 = ${formatRupiah(tipVal)}`,
      `Total = ${formatRupiah(harga)} + ${formatRupiah(tipVal)} = ${formatRupiah(total)}`
    ],
    'Total Termasuk Tips', formatRupiah(total), narasi);
}

// ─── FISIKA / KINEMATIKA ──────────────────────────────────────

/** Kecepatan: "jarak 240 km ditempuh 3 jam" */
function solveKecepatan(text, nums, has) {
  const cariKec  = has('kecepatan') || text.includes('berapa cepat') || text.includes('kecepatannya') || text.includes('kecepetan');
  const adaJarak = has('jarak') || text.indexOf('km') !== -1;
  const adaWaktu = has('waktu') || text.includes('jam') || text.includes('menit');
  if (!(cariKec && adaWaktu) && !(adaJarak && adaWaktu && !cariKec)) return null;
  if (nums.length < 2) return null;

  const jarak = getVar(text, KW.jarak, nums);
  const waktu = getVar(text, KW.waktu, nums.filter(n => n !== jarak));
  if (!jarak || !waktu) return null;

  const kec  = jarak / waktu;
  const unitJ = text.includes('meter') && !text.includes('kilometer') ? 'm' : 'km';
  const unitW = text.includes('menit') ? 'menit' : 'jam';
  const tone  = detectTone(text);

  const narasi = {
    formal: `Untuk menentukan kecepatan rata-rata, kita membagi total jarak tempuh (${jarak} ${unitJ}) dengan durasi waktu (${waktu} ${unitW}). Hasilnya adalah laju per satuan waktu.`,
    casual: `Jadi gini, buat nyari tahu seberapa cepet kamu lari/kendara, kita bagi aja jaraknya (${jarak} ${unitJ}) sama waktunya (${waktu} ${unitW}). Nih hasilnya!`,
    english: `To find the average speed, we divide the total distance (${jarak} ${unitJ}) by the time spent (${waktu} ${unitW}).`
  }[tone];

  return makeSol('Kecepatan Rata-rata', '🚗',
    [`Jarak = ${jarak} ${unitJ}`, `Waktu = ${waktu} ${unitW}`],
    'v = s ÷ t',
    [`v = ${jarak} ÷ ${waktu} = ${formatNum(kec)} ${unitJ}/${unitW}`],
    'Kecepatan', `${formatNum(kec)} ${unitJ}/${unitW}`, narasi);
}

/** Jarak: "kecepatan 80 km/jam selama 3 jam berapa jaraknya" */
function solveJarakNLP(text, nums, has) {
  const minta = text.includes('berapa jarak') || text.includes('jaraknya') || 
                text.includes('jarak yang ditempuh') || text.includes('seberapa jauh');
  if (!minta || nums.length < 2) return null;

  const kec   = getVar(text, KW.kecepatan, nums);
  const waktu = getVar(text, KW.waktu, nums.filter(n => n !== kec));
  if (!kec || !waktu) return null;

  const jarak = kec * waktu;
  const unitW = text.includes('menit') ? 'menit' : 'jam';
  const tone  = detectTone(text);

  const narasi = {
    formal: `Jarak tempuh dihitung dengan mengalikan kecepatan (${kec} km/${unitW}) dengan lamanya waktu perjalanan (${waktu} ${unitW}).`,
    casual: `Gampang kok, tinggal kaliin aja kecepetan kamu (${kec} km/${unitW}) sama berapa lama kamu jalan (${waktu} ${unitW}). Hasilnya segini jauh nih!`,
    english: `To calculate distance, we multiply the speed (${kec} km/${unitW}) by the time duration (${waktu} ${unitW}).`
  }[tone];

  return makeSol('Jarak Tempuh', '📏',
    [`Kecepatan = ${kec} km/${unitW}`, `Waktu = ${waktu} ${unitW}`],
    's = v × t',
    [`s = ${kec} × ${waktu} = ${formatNum(jarak)} km`],
    'Jarak', `${formatNum(jarak)} km`, narasi);
}

/** Waktu: "jarak 180 km kecepatan 60 berapa lama" */
function solveWaktuNLP(text, nums, has) {
  const minta = text.includes('berapa lama') || text.includes('berapa waktu') ||
                text.includes('waktu yang dibutuhkan') || text.includes('lama perjalanan') || 
                text.includes('berapa jam') || text.includes('berap lama');
  if (!minta || nums.length < 2) return null;

  const jarak = getVar(text, KW.jarak, nums);
  const kec   = getVar(text, KW.kecepatan, nums.filter(n => n !== jarak));
  if (!jarak || !kec) return null;

  const waktu = jarak / kec;
  const jam   = Math.floor(waktu);
  const menit = Math.round((waktu - jam) * 60);
  const detail = jam > 0 && menit > 0 ? `${jam} jam ${menit} menit`
               : jam > 0              ? `${jam} jam`
               : `${menit} menit`;
  const tone   = detectTone(text);

  const narasi = {
    formal: `Untuk mencari waktu tempuh, kita membagi jarak (${jarak} km) dengan kecepatan (${kec} km/jam). Hasilnya menunjukkan berapa lama perjalanan tersebut.`,
    casual: `Nah, buat cari tahu berapa lama sampainya, kita bagi aja jarak yang mau ditempuh (${jarak} km) sama kecepetanmu (${kec} km/jam). Ternyata butuh waktu segini!`,
    english: `To find the time required, we divide the distance (${jarak} km) by the speed (${kec} km/jam).`
  }[tone];

  return makeSol('Waktu Tempuh', '⏱️',
    [`Jarak = ${jarak} km`, `Kecepatan = ${kec} km/jam`],
    't = s ÷ v',
    [`t = ${jarak} ÷ ${kec} = ${formatNum(waktu)} jam`, `≈ ${detail}`],
    'Waktu Tempuh', detail, narasi);
}

// ─── BBM ──────────────────────────────────────────────────────

/**
 * Konsumsi BBM:
 * "jarak 300 km bbm 10 km/liter" → berapa liter?
 * "bensin 5 liter km/liter 15" → berapa km?
 */
function solveBBM(text, nums, has) {
  if (!has('bbm') || nums.length < 2) return null;
  const tone = detectTone(text);
  const cariLiter = text.includes('berapa liter') || text.includes('kebutuhan bensin') ||
                    text.includes('butuh bensin') || text.includes('perlu bensin');
  
  if (cariLiter || (text.includes('jarak') && (text.includes('km') && text.includes('liter')))) {
    const jarak = getVar(text, KW.jarak, nums);
    const kmPerL = nums.find(n => n !== jarak) || nums[1];
    const liter = jarak / kmPerL;
    const hargaBensin = nums[2];
    const langkah = [`Liter = ${jarak} ÷ ${kmPerL} = ${formatNum(liter)} liter`];
    if (hargaBensin) langkah.push(`Biaya = ${formatNum(liter)} × ${formatRupiah(hargaBensin)} = ${formatRupiah(liter * hargaBensin)}`);
    
    const narasi = {
      formal: `Untuk mengetahui konsumsi BBM, kita membagi jarak tempuh (${jarak} km) dengan rasio konsumsi kendaraan (${kmPerL} km/liter).`,
      casual: `Buat tau butuh bensin berapa, bagi aja jaraknya (${jarak} km) sama seberapa irit motormu (${kmPerL} km/liter).`,
      english: `To find fuel consumption, divide the distance (${jarak} km) by the fuel efficiency rate.`
    }[tone];

    return makeSol('Kebutuhan BBM', '⛽',
      [`Jarak = ${jarak} km`, `Konsumsi = ${kmPerL} km/liter`],
      'Liter = Jarak ÷ km/Liter',
      langkah, 'BBM Dibutuhkan', `${formatNum(liter)} liter`, narasi);
  }
  const liter = nums[0], kmPerL = nums[1];
  const jarak = liter * kmPerL;
  return makeSol('Jarak dari BBM', '⛽',
    [`BBM = ${liter} liter`, `Konsumsi = ${kmPerL} km/liter`],
    'Jarak = Liter × km/Liter',
    [`Jarak = ${liter} × ${kmPerL} = ${formatNum(jarak)} km`],
    'Total Jarak', `${formatNum(jarak)} km`, `Jarak dihitung dari jumlah liter dikali efisiensi km/liter.`);
}

// ─── STATISTIKA ───────────────────────────────────────────────

/** Rata-rata: "rata-rata nilai 70 80 90 85 75" */
function solveRataRata(text, nums, has) {
  if (!has('ratarata') || nums.length < 2) return null;
  const jumlah = nums.reduce((a, b) => a + b, 0);
  const rata   = jumlah / nums.length;
  const tone   = detectTone(text);
  const nsr    = tone === 'casual' ? `Rata-ratanya dapet dari jumlahin semua angkanya dulu (${formatNum(jumlah)}), terus dibagi sama banyak datanya (${nums.length}).` : `Nilai rata-rata (mean) dihitung dengan menjumlahkan seluruh data (${formatNum(jumlah)}) lalu membaginya dengan jumlah sampel (${nums.length}).`;
  return makeSol('Rata-rata (Mean)', '📊', [`Data: ${nums.join(', ')}`, `Banyak data (n) = ${nums.length}`], 'Mean = Σ data ÷ n',
    [
      `Jumlah = ${nums.join(' + ')} = ${formatNum(jumlah)}`,
      `Rata-rata = ${formatNum(jumlah)} ÷ ${nums.length} = ${formatNum(rata)}`
    ],
    'Rata-rata', formatNum(rata), nsr);
}

function solveMedian(text, nums, has) {
  if (!has('median') || nums.length < 2) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid    = Math.floor(sorted.length / 2);
  const med    = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const narasi = `Median adalah nilai tengah setelah data diurutkan dari yang terkecil (${sorted.join(', ')}).`;
  return makeSol('Median (Nilai Tengah)', '📊', [`Data: ${nums.join(', ')}`], 'Median = nilai tengah data terurut',
    [`Data terurut: ${sorted.join(', ')}`, `Median = ${formatNum(med)}`],
    'Median', formatNum(med), narasi);
}

function solveModus(text, nums, has) {
  if (!has('modus') || nums.length < 2) return null;
  const counts = {};
  nums.forEach(n => counts[n] = (counts[n] || 0) + 1);
  const max = Math.max(...Object.values(counts));
  const modes = Object.keys(counts).filter(k => counts[k] === max).map(Number);
  const narasi = `Modus adalah nilai yang paling sering muncul dalam kumpulan data.`;
  return makeSol('Modus', '📊', [`Data: ${nums.join(', ')}`], 'Modus = nilai frekuensi tertinggi',
    [`Frekuensi tertinggi = ${max}`, `Angka: ${modes.join(', ')}`],
    'Modus', modes.join(', '), narasi);
}

// ─── GEOMETRI — LUAS ──────────────────────────────────────────

function solveLuasPersegi(text, nums, has) {
  if (!has('luas') || !has('persegi') || has('persegipj') || nums.length < 1) return null;
  const s = nums[0], L = s * s;
  const tone = detectTone(text);
  const nsr = tone === 'casual' ? `Persegi itu sisinya sama semua, jadi tinggal kaliin aja sisinya (${s}) sama sisi lagi!` : `Luas persegi dihitung dengan mengalikan sisi (${s}) dengan dirinya sendiri.`;
  return makeSol('Luas Persegi', '🟦',
    [`Sisi (s) = ${s}`], 'L = s²',
    [`L = ${s}² = ${s} × ${s} = ${formatNum(L)}`], 'Luas Persegi', `${formatNum(L)} satuan²`, nsr);
}

function solveLuasPersegipj(text, nums, has) {
  if (!has('luas') || !has('persegipj') || nums.length < 2) return null;
  const p = getVar(text, ['panjang'], nums);
  const l = getVar(text, ['lebar'], nums.filter(n => n !== p));
  const L = p * l;
  const tone = detectTone(text);
  const nsr = tone === 'casual' ? `Kalo persegi panjang, tinggal kita kaliin panjangnya (${p}) sama lebarnya (${l}).` : `Luas didapat dari hasil perkalian panjang (${p}) dan lebar (${l}).`;
  return makeSol('Luas Persegi Panjang', '▬',
    [`Panjang (p) = ${p}`, `Lebar (l) = ${l}`], 'L = p × l',
    [`L = ${p} × ${l} = ${formatNum(L)}`], 'Luas', `${formatNum(L)} satuan²`, nsr);
}

function solveLuasSegitiga(text, nums, has) {
  if (!has('luas') || !has('segitiga') || nums.length < 2) return null;
  const a = getVar(text, ['alas'], nums);
  const t = getVar(text, ['tinggi'], nums.filter(n => n !== a));
  const L = 0.5 * a * t;
  const narasi = `Luas segitiga dihitung dengan mengambil setengah dari perkalian alas (${a}) dan tingginya (${t}).`;
  return makeSol('Luas Segitiga', '🔺',
    [`Alas (a) = ${a}`, `Tinggi (t) = ${t}`], 'L = ½ × a × t',
    [`L = ½ × ${a} × ${t} = ${formatNum(L)}`], 'Luas Segitiga', `${formatNum(L)} satuan²`, narasi);
}

function solveLuasLingkaran(text, nums, has) {
  if (!has('luas') || !has('lingkaran') || nums.length < 1) return null;
  let r = nums[0];
  if (text.includes('diameter') || text.includes('garis tengah')) r = nums[0] / 2;
  const L = Math.PI * r * r;
  const tone = detectTone(text);
  const nsr = tone === 'casual' ? `Buat lingkaran, luasnya itu pi dikali jari-jari (${formatNum(r)}) kuadrat. Jari-jarinya itu setengah dari diameternya kalo tadi kamu input diameter.` : `Luas lingkaran dihitung dengan π × r². Nilai r (jari-jari) adalah ${formatNum(r)}.`;
  return makeSol('Luas Lingkaran', '🟡',
    [`Jari-jari (r) = ${formatNum(r)}`], 'L = π × r²',
    [
      `L = π × ${formatNum(r)}²`,
      `L = 3,14159 × ${formatNum(r*r)}`,
      `L = ${formatNum(L)}`
    ],
    'Luas Lingkaran', `${formatNum(L)} satuan²`, nsr);
}

function solveLuasTrapesium(text, nums, has) {
  if (!has('luas') || !has('trapesium') || nums.length < 3) return null;
  const a = nums[0], b = nums[1], t = nums[2];
  const L = 0.5 * (a + b) * t;
  const nsr = `Luas trapesium didapat dari setengah dikali jumlah sisi sejajar (${a}+${b}) dikali tinggi (${t}).`;
  return makeSol('Luas Trapesium', '🔷',
    [`Sisi sejajar a = ${a}`, `Sisi sejajar b = ${b}`, `Tinggi (t) = ${t}`],
    'L = ½ × (a+b) × t',
    [`L = ½ × (${a}+${b}) × ${t} = ½ × ${a+b} × ${t} = ${formatNum(L)}`],
    'Luas Trapesium', `${formatNum(L)} satuan²`, nsr);
}

function solveLuasJajar(text, nums, has) {
  if (!has('luas') || !has('jajar') || nums.length < 2) return null;
  const a = nums[0], t = nums[1], L = a * t;
  const nsr = `Luas jajar genjang mirip dengan persegi panjang, yaitu alas (${a}) dikali tinggi (${t}).`;
  return makeSol('Luas Jajar Genjang', '◆',
    [`Alas (a) = ${a}`, `Tinggi (t) = ${t}`], 'L = a × t',
    [`L = ${a} × ${t} = ${formatNum(L)}`], 'Luas', `${formatNum(L)} satuan²`, nsr);
}

function solveLuasBelah(text, nums, has) {
  if (!has('luas') || !has('belahketupat') || nums.length < 2) return null;
  const d1 = nums[0], d2 = nums[1], L = 0.5 * d1 * d2;
  const nsr = `Luas belah ketupat dihitung dari setengah kali perkalian kedua diagonalnya (${d1} dan ${d2}).`;
  return makeSol('Luas Belah Ketupat', '💠',
    [`Diagonal 1 (d₁) = ${d1}`, `Diagonal 2 (d₂) = ${d2}`], 'L = ½ × d₁ × d₂',
    [`L = ½ × ${d1} × ${d2} = ${formatNum(L)}`], 'Luas', `${formatNum(L)} satuan²`, nsr);
}

// ─── GEOMETRI — KELILING ───────────────────────────────────────

function solveKelilingPersegi(text, nums, has) {
  if (!has('keliling') || !has('persegi') || has('persegipj') || nums.length < 1) return null;
  const s = nums[0], K = 4 * s;
  const nsr = `Keliling persegi adalah empat kali panjang sisinya (${s}).`;
  return makeSol('Keliling Persegi', '🟦',
    [`Sisi (s) = ${s}`], 'K = 4 × s',
    [`K = 4 × ${s} = ${formatNum(K)}`], 'Keliling', `${formatNum(K)} satuan`, nsr);
}

function solveKelilingPersegipj(text, nums, has) {
  if (!has('keliling') || !has('persegipj') || nums.length < 2) return null;
  const p = getVar(text, ['panjang'], nums);
  const l = getVar(text, ['lebar'], nums.filter(n => n !== p));
  const K = 2 * (p + l);
  const tone = detectTone(text);
  const nsr = tone === 'casual' ? `Kelilingnya itu tinggal tambahin semua sisinya. Jadi (2 x lebar) + (2 x panjang).` : `Keliling persegi panjang dihitung dengan menjumlahkan semua sisinya atau 2 × (p + l).`;
  return makeSol('Keliling Persegi Panjang', '▬',
    [`Panjang (p) = ${p}`, `Lebar (l) = ${l}`], 'K = 2 × (p + l)',
    [`K = 2 × (${p} + ${l}) = 2 × ${p + l} = ${formatNum(K)}`], 'Keliling', `${formatNum(K)} satuan`, nsr);
}

function solveKelilingLingkaran(text, nums, has) {
  if (!has('keliling') || !has('lingkaran') || nums.length < 1) return null;
  let r = nums[0];
  if (text.includes('diameter')) r = nums[0] / 2;
  const K = 2 * Math.PI * r;
  const nsr = `Keliling lingkaran dihitung dengan 2 × π × r atau π × d.`;
  return makeSol('Keliling Lingkaran', '🟡',
    [`Jari-jari (r) = ${formatNum(r)}`], 'K = 2πr',
    [
      `K = 2 × π × ${formatNum(r)}`,
      `K = 2 × 3,14159 × ${formatNum(r)}`,
      `K = ${formatNum(K)}`
    ],
    'Keliling', `${formatNum(K)} satuan`, nsr);
}

function solveKelilingSegitiga(text, nums, has) {
  if (!has('keliling') || !has('segitiga') || nums.length < 2) return null;
  const tone = detectTone(text);
  let K;
  const label = [];
  if (nums.length >= 3) {
    K = nums[0] + nums[1] + nums[2];
    label.push(`Sisi a = ${nums[0]}`, `Sisi b = ${nums[1]}`, `Sisi c = ${nums[2]}`);
  } else {
    K = nums[0] + nums[0] + nums[1]; // segitiga sama kaki
    label.push(`Sisi sama = ${nums[0]}`, `Alas = ${nums[1]}`);
  }
  const step = nums.length >= 3
    ? `K = ${nums[0]} + ${nums[1]} + ${nums[2]} = ${formatNum(K)}`
    : `K = ${nums[0]} + ${nums[0]} + ${nums[1]} = ${formatNum(K)}`;
  
  const nsr = tone === 'casual' ? `Tinggal jumlahin semua sisi segitiganya aja. Karena kamu kasih ${nums.length} angka, aku asumsikan itu sisi-sisinya.` : `Keliling segitiga dihitung dengan menjumlahkan panjang ketiga sisinya.`;
  return makeSol('Keliling Segitiga', '🔺', label, 'K = a + b + c', [step], 'Keliling', `${formatNum(K)} satuan`, nsr);
}

// ─── VOLUME BANGUN RUANG ──────────────────────────────────────

function solveVolumeKubus(text, nums, has) {
  if (!has('volume') || !has('kubus') || nums.length < 1) return null;
  const s = nums[0], V = s * s * s;
  return makeSol('Volume Kubus', '🧊',
    [`Sisi (s) = ${s}`], 'V = s³',
    [`V = ${s}³ = ${formatNum(V)}`], 'Volume', `${formatNum(V)} satuan³`, `Volume kubus didapat dari pangkat tiga sisinya (${s}).`);
}

function solveVolumeBalok(text, nums, has) {
  if (!has('volume') || !has('balok') || nums.length < 3) return null;
  const p = getVar(text, ['panjang'], nums);
  const l = getVar(text, ['lebar'], nums.filter(n => n !== p));
  const t = getVar(text, ['tinggi'], nums.filter(n => n !== p && n !== l));
  const V = p * l * t;
  const tone = detectTone(text);
  const nsr = tone === 'casual' ? `Volume balok itu isi ruangannya, tinggal kaliin panjang (${p}), lebar (${l}), sama tingginya (${t}) aja.` : `Volume balok dihitung dengan P × L × T (${p} × ${l} × ${t}).`;
  return makeSol('Volume Balok', '📦',
    [`P = ${p}`, `L = ${l}`, `T = ${t}`], 'V = p × l × t',
    [`V = ${p} × ${l} × ${t} = ${formatNum(V)}`], 'Volume', `${formatNum(V)} satuan³`, nsr);
}

function solveVolumeTabung(text, nums, has) {
  if (!has('volume') || !has('tabung') || nums.length < 2) return null;
  let r = nums[0], t = nums[1];
  if (text.includes('diameter')) r = nums[0] / 2;
  const V = Math.PI * r * r * t;
  const tone = detectTone(text);
  const nsr = tone === 'casual' ? `Kalo tabung, kita itung dulu luas alasnya (pi x r kuadrat) terus dikali tingginya (${t}).` : `Volume tabung didapat dari luas alas (π × r²) dikalikan dengan tinggi tabung (${t}).`;
  const penjabaran = `Jadi, untuk wadah berbentuk tabung dengan jari-jari ${formatNum(r)} dan tinggi ${t}, kapasitas ruang di dalamnya (volume) adalah sebesar <strong>${formatNum(V)}</strong> satuan kubik.`;
  return makeSol('Volume Tabung', '🥫',
    [`Jari-jari (r) = ${formatNum(r)}`, `Tinggi (t) = ${t}`], 'V = π × r² × t',
    [
      `V = π × ${formatNum(r)}² × ${t}`,
      `V = 3,14159 × ${formatNum(r*r)} × ${t}`,
      `V = ${formatNum(V)}`
    ],
    'Volume', `${formatNum(V)} satuan³`, nsr, penjabaran);
}

function solveVolumeKerucut(text, nums, has) {
  if (!has('volume') || !has('kerucut') || nums.length < 2) return null;
  let r = nums[0], t = nums[1];
  if (text.includes('diameter')) r = nums[0] / 2;
  const V = (1/3) * Math.PI * r * r * t;
  const nsr = `Volume kerucut adalah sepertiga dari volume tabung dengan jari-jari dan tinggi yang sama.`;
  return makeSol('Volume Kerucut', '🍦',
    [`Jari-jari (r) = ${formatNum(r)}`, `Tinggi (t) = ${t}`], 'V = ⅓ × π × r² × t',
    [`V = ⅓ × π × ${formatNum(r)}² × ${t} = ${formatNum(V)}`],
    'Volume', `${formatNum(V)} satuan³`, nsr);
}

function solveVolumeBola(text, nums, has) {
  if (!has('volume') || !has('bola3d') || nums.length < 1) return null;
  let r = nums[0];
  if (text.includes('diameter')) r = nums[0] / 2;
  const V = (4/3) * Math.PI * r * r * r;
  const nsr = `Untuk bola, volumenya adalah 4/3 dikali pi dikali jari-jari pangkat tiga (${formatNum(r)}³).`;
  return makeSol('Volume Bola', '⚽',
    [`Jari-jari (r) = ${formatNum(r)}`], 'V = 4/3 × π × r³',
    [
      `V = 4/3 × π × ${formatNum(r)}³`,
      `V = 4/3 × 3,14159 × ${formatNum(r*r*r)}`,
      `V = ${formatNum(V)}`
    ],
    'Volume', `${formatNum(V)} satuan³`, nsr);
}

// ─── PYTHAGORAS ────────────────────────────────────────────────

/** Teorema Pythagoras: "segitiga siku-siku sisi 3 dan 4 hipotenusa berapa" */
function solvePythagoras(text, nums, has) {
  if ((!has('pythagoras') && !has('siku')) || nums.length < 2) return null;
  const a = nums[0], b = nums[1];
  const tone = detectTone(text);

  // Cari sisi (bukan miring) — diketahui hipotenusa dan satu sisi
  if (text.includes('sisi') && (text.includes('lain') || text.includes('tegak lurus'))) {
    const c = Math.max(a, b), s = Math.min(a, b);
    if (c <= s) return null;
    const sisi = Math.sqrt(c*c - s*s);
    const nsr = tone === 'casual' ? `Kalo cari salah satu sisi tegak, kita kurangi kuadrat sisi miring (${c}²) sama kuadrat sisi yang tau (${s}²). Tinggal diakarin deh.` : `Berdasarkan Teorema Pythagoras, sisi tegak didapat dari akar selisih kuadrat hipotenusa (${c}) dan sisi lainnya (${s}).`;
    return makeSol('Pythagoras — Cari Sisi', '📐',
      [`Hipotenusa (c) = ${c}`, `Sisi diketahui = ${s}`],
      'a² = c² − b²  →  a = √(c²−b²)',
      [`a² = ${c}² − ${s}² = ${c*c} − ${s*s} = ${c*c-s*s}`, `a = √${c*c-s*s} = ${formatNum(sisi)}`],
      'Sisi Tegak', formatNum(sisi), nsr);
  }
  // Default: cari hipotenusa
  const c = Math.sqrt(a*a + b*b);
  const nsr = tone === 'casual' ? `Kalo cari sisi miring, kita tambah aja kuadrat kedua sisinya (${a}² + ${b}²), terus hasilnya kita akar.` : `Sisi miring (hipotenusa) didapat dari akar penjumlahan kuadrat kedua sisi tegaknya (${a}² + ${b}²).`;
  return makeSol('Teorema Pythagoras — Cari Hipotenusa', '📐',
    [`Sisi a = ${a}`, `Sisi b = ${b}`],
    'c² = a² + b²  →  c = √(a²+b²)',
    [`c² = ${a}² + ${b}² = ${a*a} + ${b*b} = ${a*a+b*b}`, `c = √${a*a+b*b} = ${formatNum(c)}`],
    'Hipotenusa (c)', formatNum(c), nsr);
}

// ─── RASIO ────────────────────────────────────────────────────

/** Bagi dengan rasio: "bagi 300000 dengan rasio 2 dan 3" */
function solveRasio(text, nums, has) {
  if (!has('rasio') || nums.length < 3) return null;
  const total  = nums[0];
  const parts  = nums.slice(1);
  const sum    = parts.reduce((a, b) => a + b, 0);
  const shares = parts.map(p => (p / sum) * total);
  return makeSol('Pembagian Rasio', '⚖️',
    [`Total = ${formatNum(total)}`, `Rasio = ${parts.join(' : ')}`],
    'Bagian_i = (Ratio_i / Σ Ratio) × Total',
    [
      `Jumlah rasio = ${parts.join(' + ')} = ${sum}`,
      ...parts.map((p, i) => `Bagian ${i+1} = (${p}/${sum}) × ${formatNum(total)} = ${formatNum(shares[i])}`)
    ],
    'Hasil Pembagian',
    shares.map((s, i) => `Bag.${i+1}: ${formatNum(s)}`).join(' | '));
}

// ─── KONVERSI SUHU (via NLP) ──────────────────────────────────

/** Konversi suhu: "37 celcius ke fahrenheit" */
function solveSuhu(text, nums, has) {
  if (!has('suhu') || nums.length < 1) return null;
  const val  = nums[0];
  const tone = detectTone(text);

  // Celcius → Fahrenheit & Kelvin
  if (has('celcius') && (has('fahr') || text.includes('ke f') || text.includes('menjadi f'))) {
    const F = (val * 9/5) + 32;
    const K = val + 273.15;
    const nsr = tone === 'casual' ? `Deri Celcius ke Fahrenheit itu dikali 1,8 terus tambah 32. Kalo ke Kelvin tinggal tambah 273,15 aja.` : `Konversi dari Celcius ke Fahrenheit menggunakan rumus (°C × 9/5) + 32, sedangkan ke Kelvin cukup ditambah 273,15.`;
    return makeSol('Konversi Suhu: °C → °F & K', '🌡️',
      [`Suhu = ${val}°C`], '°F = (°C × 9/5) + 32',
      [
        `°F = (${val} × 9/5) + 32 = ${formatNum(F)}°F`,
        `K   = ${val} + 273,15 = ${formatNum(K)} K`
      ],
      `${val}°C =`, `${formatNum(F)}°F  /  ${formatNum(K)} K`, nsr);
  }
  // Fahrenheit → Celcius & Kelvin
  if (has('fahr') && (has('celcius') || text.includes('ke c'))) {
    const C = (val - 32) * 5/9;
    const K = C + 273.15;
    const nsr = `Konversi Fahrenheit ke Celcius dilakukan dengan mengurangi 32 lalu dikali 5/9.`;
    return makeSol('Konversi Suhu: °F → °C & K', '🌡️',
      [`Suhu = ${val}°F`], '°C = (°F − 32) × 5/9',
      [`°C = (${val} − 32) × 5/9 = ${formatNum(C)}°C`, `K  = ${formatNum(C)} + 273,15 = ${formatNum(K)} K`],
      `${val}°F =`, `${formatNum(C)}°C  /  ${formatNum(K)} K`, nsr);
  }
  // Kelvin → Celcius & Fahrenheit
  if (has('kelvin') && nums.length >= 1) {
    const C = val - 273.15;
    const F = C * 9/5 + 32;
    const nsr = `Suhu Kelvin adalah satuan internasional untuk suhu mutlak.`;
    return makeSol('Konversi Suhu: K → °C & °F', '🌡️',
      [`Suhu = ${val} K`], '°C = K − 273,15',
      [`°C = ${val} − 273,15 = ${formatNum(C)}°C`, `°F = ${formatNum(C)} × 9/5 + 32 = ${formatNum(F)}°F`],
      `${val} K =`, `${formatNum(C)}°C  /  ${formatNum(F)}°F`, nsr);
  }
  return null;
}

// ─── SKALA PETA ───────────────────────────────────────────────

/**
 * Skala peta:
 * "skala 1:500000 jarak peta 4 cm sebenarnya berapa"
 * "skala 1:200000 jarak sebenarnya 8 km berapa di peta"
 */
function solveSkala(text, nums, has) {
  if (!has('skala') || nums.length < 2) return null;
  const skalaAngka = nums[0]; // penyebut skala
  const jarak      = nums[1];
  const cariSeb    = text.includes('sebenarnya') || text.includes('asli');
  const tone = detectTone(text);

  if (cariSeb) {
    const jarakSeb = jarak * skalaAngka;
    const km       = jarakSeb / 100000;
    const nsr = tone === 'casual' ? `Kalo skalanya 1:${skalaAngka}, berarti tiap 1 cm di peta itu aslinya ${skalaAngka} cm. Tinggal kaliin aja sama jarak petamu (${jarak} cm).` : `Jarak sebenarnya dihitung dengan mengalikan jarak pada peta (${jarak} cm) dengan angka skala (${skalaAngka}).`;
    return makeSol('Skala Peta — Cari Jarak Sebenarnya', '🗺️',
      [`Skala = 1 : ${formatNum(skalaAngka)}`, `Jarak di peta = ${jarak} cm`],
      'Jarak Sebenarnya = Jarak Peta × Penyebut Skala',
      [`Jarak = ${jarak} × ${formatNum(skalaAngka)} = ${formatNum(jarakSeb)} cm`, `= ${formatNum(km)} km`],
      'Jarak Sebenarnya', `${formatNum(jarakSeb)} cm  (= ${formatNum(km)} km)`, nsr);
  }
  const jarakPeta = jarak / skalaAngka;
  return makeSol('Skala Peta — Cari Jarak di Peta', '🗺️',
    [`Skala = 1 : ${formatNum(skalaAngka)}`, `Jarak sebenarnya = ${jarak} cm`],
    'Jarak Peta = Jarak Sebenarnya ÷ Penyebut Skala',
    [`Jarak Peta = ${jarak} ÷ ${formatNum(skalaAngka)} = ${formatNum(jarakPeta)} cm`],
    'Jarak di Peta', `${formatNum(jarakPeta)} cm`, `Jarak di peta didapat dari pembagian jarak sebenarnya dengan angka skala.`);
}

// ─── POPULASI / PERTUMBUHAN ───────────────────────────────────

/** Pertumbuhan populasi: "penduduk 1000000 pertumbuhan 2% berapa setelah 5 tahun" */
function solvePopulasi(text, nums, has) {
  if (!has('populasi') || nums.length < 3) return null;
  const P0 = nums[0], r = nums[1]/100, t = nums[2];
  const Pt = P0 * Math.pow(1 + r, t);
  const nsr = `Pertumbuhan penduduk dihitung menggunakan model eksponensial di mana pertumbuhan periode berikutnya dihitung dari total populasi terakhir.`;
  return makeSol('Pertumbuhan Populasi', '👥',
    [`Populasi Awal = ${formatNum(P0)}`, `Laju Pertumbuhan = ${nums[1]}%`, `Waktu = ${t} periode`],
    'Pt = P0 × (1 + r)^t',
    [`Pt = ${formatNum(P0)} × (1 + ${r})^${t} = ${formatNum(Pt)}`],
    'Estimasi Populasi', formatNum(Math.round(Pt)), nsr);
}

// ─── PERSENTASE UMUM ──────────────────────────────────────────

/** Persentase: "30% dari 500000" atau "berapa persen 150 dari 600" */
function solvePersen(text, nums, has) {
  if (!has('persen') || nums.length < 2) return null;
  const isCurrency = has('harga') || text.includes('rp') || text.includes('rupiah') || nums[0] > 10000;
  const fmt = v => isCurrency ? formatRupiah(v) : formatNum(v);
  const tone = detectTone(text);

  // "berapa persen X dari Y" → hitung %
  if (text.includes('berapa persen') || text.includes('persentase dari')) {
    const x  = nums[0], y = nums[1];
    const p  = (x / y) * 100;
    const nsr = tone === 'casual' ? `Kalo mau tau ${fmt(x)} itu berapa persen dari ${fmt(y)}, ya tinggal kita bagi aja terus kali 100%.` : `Untuk menghitung persentase, bagi nilai bagian (${fmt(x)}) dengan nilai total (${fmt(y)}) kemudian kalikan dengan 100%.`;
    return makeSol('Menghitung Persentase', '📐',
      [`Nilai = ${fmt(x)}`, `Total = ${fmt(y)}`],
      'Persen = (Nilai / Total) × 100%',
      [`Persen = (${x} / ${y}) × 100 = ${formatNum(p)}%`],
      'Persentase', `${formatNum(p)}%`, nsr);
  }
  // "X% dari Y" → hitung nilai
  const persen = nums[0], nilai = nums[1];
  const hasil  = nilai * (persen / 100);
  const nsr = tone === 'casual' ? `Nah, ${persen}% dari ${fmt(nilai)} itu tinggal dikaliin aja, ${persen}/100 kali nilainya.` : `Nilai hasil dihitung dengan mengalikan persentase (${persen}%) dengan nilai total (${fmt(nilai)}).`;
  return makeSol('Perhitungan Persentase', '📐',
    [`Persentase = ${persen}%`, `Nilai total = ${fmt(nilai)}`],
    'Hasil = Nilai × Persen / 100',
    [`Hasil = ${fmt(nilai)} × ${persen} / 100 = ${fmt(hasil)}`],
    `${persen}% dari ${fmt(nilai)}`, fmt(hasil), nsr);
}

// ─── LANJUT / PERGURUAN TINGGI ────────────────────────────────

/** 
 * Reverse Math: "berapa kali berapa dapat 50" atau "berapa tambah berapa dapat 20"
 */
function solveReverseMath(text, nums, has) {
  if (!has('reverse') || nums.length < 1) return null;
  const target = nums[0];
  const isTambah = text.includes('tambah') || text.includes('jumlah');
  const tone = detectTone(text);
  
  const results = [];
  let jenis = 'Logika Terbalik (Perkalian)';
  let emoji = '🔄';
  let rumus = 'x × y = Target';
  let pjb = '';

  if (isTambah) {
    jenis = 'Logika Terbalik (Penjumlahan)';
    emoji = '➕';
    rumus = 'x + y = Target';
    // Berikan beberapa contoh pasangan penjumlahan
    results.push(`0 + ${target} = ${target}`);
    if (target >= 2) results.push(`1 + ${target - 1} = ${target}`);
    if (target % 2 === 0) results.push(`${target / 2} + ${target / 2} = ${target}`);
    else results.push(`${Math.floor(target/2)} + ${Math.ceil(target/2)} = ${target}`);
    
    pjb = `Untuk pertanyaan "berapa tambah berapa dapat ${target}", ada banyak kemungkinan. Beberapa contohnya adalah angka-angka di atas yang jika dijumlahkan akan menghasilkan tepat <strong>${target}</strong>.`;
  } else {
    // Default: Perkalian (Faktorisasi)
    if (target < 0) return null;
    const absTarget = Math.abs(target);
    for (let i = 1; i <= Math.sqrt(absTarget); i++) {
      if (absTarget % i === 0) {
        const pair = absTarget / i;
        results.push(`${i} × ${pair} = ${target}`);
      }
    }
    
    if (results.length === 0) return null;

    pjb = `Pertanyaan "berapa kali berapa dapat ${target}" berarti kita mencari semua pasangan faktor dari ${target}. Berikut adalah daftar angka bulat yang jika dikalikan akan menghasilkan <strong>${target}</strong>.`;
  }
  
  const nsr = tone === 'casual' ? `Nih list angka yang kalau di-${isTambah ? 'tambah' : 'kali'} hasilnya jadi ${target}. Pilih aja yang kamu butuh!` : `Berikut adalah daftar kombinasi angka yang memenuhi kriteria perhitungan Anda.`;

  return makeSol(jenis, emoji,
    [`Target Angka = ${target}`],
    rumus,
    results, // Tampilkan daftar di langkah pengerjaan
    'Daftar Kombinasi', results[results.length - 1].split('=')[0].trim(), // Ambil contoh terakhir sebagai hasil label
    nsr,
    pjb);
}

/** 
 * Persamaan Kuadrat: "akar-akar dari x^2 + 5x + 6" 
 */
function solveQuadratic(text, nums, has) {
  if (!has('kuadrat') || nums.length < 1) return null;
  
  let a = 1, b = 0, c = 0;
  if (nums.length >= 3) {
    a = nums[0]; b = nums[1]; c = nums[2];
  } else if (nums.length === 2) {
    a = nums[0]; b = nums[1]; c = 0;
  }
  
  const D = (b * b) - (4 * a * c);
  let x1, x2, msg;
  
  if (D > 0) {
    x1 = (-b + Math.sqrt(D)) / (2 * a);
    x2 = (-b - Math.sqrt(D)) / (2 * a);
    msg = `x₁ = ${formatNum(x1)}, x₂ = ${formatNum(x2)}`;
  } else if (D === 0) {
    x1 = -b / (2 * a);
    msg = `x₁ = x₂ = ${formatNum(x1)} (Akar Kembar)`;
  } else {
    msg = "Akar Imajinatif (D < 0)";
  }

  const pjb = `Persamaan kuadrat dengan koefisien a=${a}, b=${b}, dan c=${c} diselesaikan menggunakan rumus ABC. Determinan (D) adalah ${D}. Karena D ${D >= 0 ? '≥ 0' : '< 0'}, maka akar-akarnya adalah <strong>${msg}</strong>.`;

  return makeSol('Persamaan Kuadrat', '📐',
    [`a = ${a}`, `b = ${b}`, `c = ${c}`],
    'x = (-b ± √D) / 2a',
    [`D = ${b}² - 4(${a})(${c}) = ${D}`, `x = ${msg}`],
    'Himpunan Penyelesaian', msg,
    `Gunakan rumus ABC untuk mencari nilai x yang memenuhi persamaan ${a}x² + ${b}x + ${c} = 0.`,
    pjb);
}

/** 
 * Trigonometri Dasar: "sin 30 derajat"
 */
function solveTrig(text, nums, has) {
  if (!has('trig') || nums.length < 1) return null;
  const val = nums[0];
  const rad = val * (Math.PI / 180);
  let res, tipe;

  if (text.includes('sin')) { res = Math.sin(rad); tipe = 'Sinus'; }
  else if (text.includes('cos')) { res = Math.cos(rad); tipe = 'Cosinus'; }
  else if (text.includes('tan')) { res = Math.tan(rad); tipe = 'Tangen'; }
  else return null;

  return makeSol('Trigonometri', '📐',
    [`Sudut = ${val}°`],
    `Hasil = ${tipe}(${val}°)`,
    [`Konversi ke Radian = ${val} × (π/180)`, `Hasil = ${formatNum(res)}`],
    `Nilai ${tipe}`, formatNum(res),
    `Menghitung nilai trigonometri untuk sudut ${val} derajat.`,
    `Jadi, nilai <strong>${tipe}</strong> dari sudut <strong>${val}°</strong> adalah <strong>${formatNum(res)}</strong>.`);
}

/** 
 * Turunan Dasar (Power Rule): "turunan dari 3x pangkat 2"
 */
function solveDerivatif(text, nums, has) {
  if (!has('kalkulus') || nums.length < 2) return null;
  const c = nums[0];
  const p = nums[1];
  
  const newC = c * p;
  const newP = p - 1;
  const hasilStr = `${newC}x${newP !== 0 ? (newP !== 1 ? `^${newP}` : '') : ''}`;

  return makeSol('Kalkulus (Turunan)', '📈',
    [`Fungsi = ${c}x^${p}`],
    'd/dx (axⁿ) = n·axⁿ⁻¹',
    [`Turunan = ${p} · ${c}x^(${p}-1)`, `Hasil = ${hasilStr}`],
    'Hasil Turunan', hasilStr,
    `Menggunakan aturan pangkat (Power Rule) dalam kalkulus untuk mencari turunan pertama.`,
    `Turunan dari fungsi <strong>${c}x^${p}</strong> terhadap x adalah <strong>${hasilStr}</strong>. Kita mengalikan koefisien dengan pangkat lama, lalu mengurangi pangkatnya dengan 1.`);
}

/**
 * Listrik: "daya 45 watt nyala 10 jam"
 */
function solveListrik(text, nums, has) {
  if (!has('listrik') || nums.length < 1) return null;
  const watt = getVar(text, ['watt', 'daya'], nums);
  const jam  = getVar(text, ['jam', 'selama'], nums.filter(n => n !== watt));
  const tarif = nums.find(n => n > 100 && n !== watt && n !== jam) || 0; // Deteksi tarif jika ada angka besar lain

  if (!watt || !jam) return null;
  
  const kwh = (watt * jam) / 1000;
  const biaya = kwh * tarif;
  
  const pjb = `Pemakaian listrik dihitung dengan mengalikan daya (<strong>${watt} Watt</strong>) dengan durasi penggunaan (<strong>${jam} Jam</strong>), lalu dibagi 1.000 untuk mengubahnya menjadi kilo-Watt-hour (kWh). Hasilnya adalah <strong>${formatNum(kwh)} kWh</strong>.${tarif > 0 ? ` Dengan tarif Rp${formatNum(tarif)}/kWh, total biayanya adalah <strong>${formatRupiah(biaya)}</strong>.` : ''}`;

  return makeSol('Pemakaian Listrik', '⚡',
    [`Daya = ${watt} W`, `Durasi = ${jam} Jam`],
    'kWh = (Watt × Jam) / 1000',
    [`Energy = (${watt} × ${jam}) / 1000 = ${formatNum(kwh)} kWh`],
    'Konsumsi Energi', `${formatNum(kwh)} kWh`,
    `Menghitung penggunaan energi listrik dalam satuan kWh.`,
    pjb);
}

/**
 * BMI: "berat 70kg tinggi 175cm"
 */
function solveBMI(text, nums, has) {
  if (!has('bmi') || nums.length < 2) return null;
  let bb = getVar(text, ['berat', 'kg'], nums);
  let tb = getVar(text, ['tinggi', 'cm', 'm'], nums.filter(n => n !== bb));
  
  if (tb > 3) tb /= 100; // Konversi cm ke m jika user input cm (misal 175)
  
  const bmi = bb / (tb * tb);
  let status = '';
  if (bmi < 18.5) status = 'Kekurangan Berat Badan';
  else if (bmi < 25) status = 'Normal (Ideal)';
  else if (bmi < 30) status = 'Kelebihan Berat Badan';
  else status = 'Obesitas';

  const pjb = `Dengan berat badan <strong>${bb} kg</strong> dan tinggi <strong>${formatNum(tb)} m</strong>, skor BMI Anda adalah <strong>${formatNum(bmi)}</strong>. Berdasarkan kategori kesehatan, hasil ini termasuk dalam golongan <strong>${status}</strong>.`;

  return makeSol('Kesehatan (BMI)', '⚖️',
    [`Berat = ${bb} kg`, `Tinggi = ${formatNum(tb)} m`],
    'BMI = Berat / Tinggi²',
    [`BMI = ${bb} / ${formatNum(tb)}² = ${formatNum(bmi)}`],
    'Status BMI', status,
    `Body Mass Index (BMI) digunakan untuk menentukan apakah berat badan seseorang ideal atau tidak terhadap tingginya.`,
    pjb);
}

/**
 * Cicilan: "pinjaman 12jt bunga 10% cicil 12 bulan"
 */
function solveCicilan(text, nums, has) {
  if (!has('cicilan') || nums.length < 2) return null;
  const modal = nums.find(n => n >= 1000); // Anggap angka ribuan ke atas adalah modal
  const bunga = nums.find(n => n < 100);    // Anggap angka kecil adalah bunga %
  const tenor = nums.find(n => n > 2 && n <= 120 && n !== bunga) || 12;

  if (!modal) return null;

  const totalBunga = modal * (bunga / 100);
  const totalBayar = modal + totalBunga;
  const perBulan   = totalBayar / tenor;

  const pjb = `Pinjaman pokok sebesar <strong>${formatRupiah(modal)}</strong> dengan bunga total <strong>${bunga}%</strong> (${formatRupiah(totalBunga)}) berarti total yang harus dibayar adalah <strong>${formatRupiah(totalBayar)}</strong>. Jika dicicil selama <strong>${tenor} bulan</strong>, maka angsuran per bulannya adalah <strong>${formatRupiah(perBulan)}</strong>.`;

  return makeSol('Kalkulator Cicilan', '💳',
    [`Pinjaman = ${formatRupiah(modal)}`, `Bunga = ${bunga}%`, `Tenor = ${tenor} bln`],
    'Angsuran = (Pokok + Bunga) / Tenor',
    [`Total = ${formatRupiah(modal)} + ${formatRupiah(totalBunga)} = ${formatRupiah(totalBayar)}`, `Cicilan = ${formatRupiah(totalBayar)} / ${tenor} = ${formatRupiah(perBulan)}`],
    'Cicilan Per Bulan', formatRupiah(perBulan),
    `Menghitung angsuran bulanan menggunakan metode bunga flat (tetap).`,
    pjb);
}

/**
 * Umur: "lahir tahun 1995"
 */
function solveUmur(text, nums, has) {
  if (!text.includes('lahir') && !text.includes('tahun')) return null;
  const thnLahir = nums.find(n => n > 1900 && n < 2026);
  if (!thnLahir) return null;

  const thnSkrg = new Date().getFullYear();
  const umur = thnSkrg - thnLahir;

  return makeSol('Penghitung Usia', '🎂',
    [`Tahun Lahir = ${thnLahir}`, `Tahun Sekarang = ${thnSkrg}`],
    'Usia = Tahun Sekarang - Tahun Lahir',
    [`${thnSkrg} - ${thnLahir} = ${umur}`],
    'Usia Saat Ini', `${umur} Tahun`,
    `Menghitung usia seseorang berdasarkan selisih tahun kelahiran dengan tahun saat ini.`,
    `Berdasarkan tahun kelahiran <strong>${thnLahir}</strong>, pada tahun ${thnSkrg} ini usia Anda adalah <strong>${umur} tahun</strong>.`);
}

/**
 * Durasi Waktu: "jam 08:00 sampai 11:30"
 */
function solveDurasiWaktu(text, nums, has) {
  const timeRegex = /(\d{1,2})[:.](\d{2})/g;
  const matches = [...text.matchAll(timeRegex)];
  
  if (matches.length < 2) return null;

  const m1 = matches[0];
  const m2 = matches[1];
  
  const min1 = parseInt(m1[1]) * 60 + parseInt(m1[2]);
  const min2 = parseInt(m2[1]) * 60 + parseInt(m2[2]);
  
  let diff = min2 - min1;
  if (diff < 0) diff += 1440; // Jika lewat tengah malam

  const h = Math.floor(diff / 60);
  const m = diff % 60;
  const hasilStr = `${h > 0 ? h + ' jam ' : ''}${m > 0 ? m + ' menit' : ''}` || '0 menit';

  return makeSol('Durasi Waktu', '⏱️',
    [`Waktu Mulai = ${m1[0]}`, `Waktu Selesai = ${m2[0]}`],
    'Durasi = Selisih Menit Total',
    [`Mulai = ${min1} mnt`, `Selesai = ${min2} mnt`, `Selisih = ${diff} mnt`],
    'Durasi Total', hasilStr,
    `Menghitung selisih waktu antara dua titik waktu yang berbeda.`,
    `Selisih waktu dari pukul <strong>${m1[0]}</strong> hingga <strong>${m2[0]}</strong> adalah <strong>${hasilStr}</strong>.`);
}

/** 
 * Aritmatika Campuran (KABATAKU): 
 * "13 dikurang sepuluh ditambah 25 bagi tiga"
 */
function solveAritmatikaCampuran(text, nums, has) {
  if (nums.length < 2) return null;
  const t = convertWordNumbers(text);
  
  // Mapping operator
  const opMap = [
    { type: 'op', val: '+', patterns: [/tambah|ditambah|plus|jumlah|ditanbah/g] },
    { type: 'op', val: '-', patterns: [/kurang|dikurang|minus|selisih/g] },
    { type: 'op', val: '*', patterns: [/kali|dikali|perkalian/g] },
    { type: 'op', val: '/', patterns: [/bagi|dibagi|pembagian/g] }
  ];

  // Tokenizing: mencari angka dan operator sesuai urutan kemunculan
  const tokens = [];
  let lastIdx = 0;

  // Regex untuk angka (terutama yang sudah dikonversi nlp_addon)
  const numRegex = /\d+(?:[.,]\d+)?/g;
  let m;
  while ((m = numRegex.exec(t)) !== null) {
    // Cari operator di antara angka sebelumnya dan angka ini
    const intermediate = t.substring(lastIdx, m.index);
    for (const op of opMap) {
      if (op.patterns.some(p => p.test(intermediate))) {
        tokens.push(op.val);
        break;
      }
    }
    tokens.push(parseFloat(m[0].replace(',', '.')));
    lastIdx = m.index + m[0].length;
  }

  // Cek operator sisa setelah angka terakhir (biasanya tidak ada, tapi jaga-jaga)
  const remaining = t.substring(lastIdx);
  for (const op of opMap) {
    if (op.patterns.some(p => p.test(remaining))) {
      // Jika ada operator di akhir tanpa angka, abaikan atau return null
    }
  }

  // Jika tidak ada operator yang ditemukan, ini bukan aritmatika campuran
  if (!tokens.some(tk => typeof tk === 'string')) return null;

  // Evaluasi dengan Hirarki (PEMDAS/BODMAS)
  // Step 1: Kali & Bagi
  const stack1 = [];
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk === '*' || tk === '/') {
      const prev = stack1.pop();
      const next = tokens[++i];
      const res  = tk === '*' ? prev * next : prev / next;
      stack1.push(res);
    } else {
      stack1.push(tk);
    }
  }

  // Step 2: Tambah & Kurang
  let finalRes = stack1[0];
  for (let i = 1; i < stack1.length; i += 2) {
    const op = stack1[i];
    const val = stack1[i+1];
    if (op === '+') finalRes += val;
    if (op === '-') finalRes -= val;
  }

  const tone = detectTone(text);
  const nsr = tone === 'casual' ? `Kalo ada banyak itungan gini, aku prioritasin perkalian atau pembagian dulu ya. Jadi urutannya: ${tokens.join(' ')} = ${formatNum(finalRes)}.` : `Perhitungan dilakukan sesuai urutan operasi matematika (BODMAS), di mana perkalian/pembagian diselesaikan sebelum penjumlahan/pengurangan.`;

  const penjabaran = `Jadi, berdasarkan soal yang kamu masukkan, kita melakukan beberapa langkah perhitungan sekaligus. Setelah mengutamakan operasi yang lebih tinggi tingkatannya sembari mengikuti urutan dari kiri ke kanan, hasil akhir yang kita dapatkan adalah <strong>${formatNum(finalRes)}</strong>.`;

  return makeSol('Aritmatika Campuran', '🔢', 
    [`Ekspresi: ${tokens.join(' ')}`], 
    'Hirarki Operasi (KABATAKU)',
    [`Hasil Akhir = ${formatNum(finalRes)}`], 
    'Hasil Akhir', formatNum(finalRes), nsr, penjabaran);
}

function convertWordNumbers(text) {
  // Fungsi pembantu jika dipanggil di luar nlp_addon (di script.js)
  // Sebenarnya nlp_addon sudah meng-override, tapi jaga-jaga
  if (typeof window.convertWordNumbers === 'function') return window.convertWordNumbers(text);
  return text; 
}

// ─── ARITMATIKA DASAR (fallback) ─────────────────────────────

function solveTambah(text, nums, has) {
  if (!has('tambah') || nums.length < 2) return null;
  const h = nums.reduce((a, b) => a + b, 0);
  const pjb = `Berdasarkan angka-angka yang kamu masukkan (${nums.join(', ')}), kita menjumlahkan semuanya untuk mendapatkan total sebesar <strong>${formatNum(h)}</strong>.`;
  return makeSol('Penjumlahan', '➕', [`Angka: ${nums.join(', ')}`], 'Hasil = Σ angka',
    [nums.join(' + ') + ' = ' + formatNum(h)], 'Jumlah', formatNum(h), `Kita menjumlahkan semua angka yang ada di pertanyaanmu.`, pjb);
}

function solveKurang(text, nums, has) {
  if (!has('kurang') || nums.length < 2) return null;
  const h = nums.slice(1).reduce((a, b) => a - b, nums[0]);
  const pjb = `Selisih atau hasil pengurangan antara <strong>${nums[0]}</strong> dengan angka-angka lainnya adalah <strong>${formatNum(h)}</strong>.`;
  return makeSol('Pengurangan', '➖', [`Angka: ${nums.join(', ')}`], 'Hasil = a − b − ...',
    [nums.join(' − ') + ' = ' + formatNum(h)], 'Selisih', formatNum(h), `Kita kurangi angka pertama dengan angka-angka berikutnya.`, pjb);
}

function solveKali(text, nums, has) {
  if (!has('kali') || nums.length < 2) return null;
  const h = nums.reduce((a, b) => a * b, 1);
  const pjb = `Hasil perkalian total dari seluruh angka yang kamu berikan (${nums.join(' × ')}) adalah <strong>${formatNum(h)}</strong>.`;
  return makeSol('Perkalian', '✖️', [`Angka: ${nums.join(', ')}`], 'Hasil = a × b × ...',
    [nums.join(' × ') + ' = ' + formatNum(h)], 'Hasil Kali', formatNum(h), `Kita mengalikan semua angka yang kamu masukkan.`, pjb);
}

function solveBagi(text, nums, has) {
  if (!has('bagi') || nums.length < 2 || nums[1] === 0) return null;
  const h    = nums[0] / nums[1];
  const sisa = nums[0] % nums[1];
  const tone = detectTone(text);
  const nsr  = tone === 'casual' ? `Tinggal dibagi aja angka pertama sama yang kedua. Kalo ada sisa, bakal keliatan di bawah!` : `Hasil didapat dari pembagian angka pertama dengan angka kedua.`;
  const pjb = `Setelah kita membagi <strong>${nums[0]}</strong> dengan <strong>${nums[1]}</strong>, hasil yang didapat adalah <strong>${formatNum(h)}</strong>${sisa !== 0 ? ` dengan sisa pembagian sebesar ${Math.round(sisa)}` : ' tanpa ada sisa'}.`;
  return makeSol('Pembagian', '➗', [`Angka: ${nums.join(', ')}`], 'Hasil = a ÷ b',
    [
      `${nums[0]} ÷ ${nums[1]} = ${formatNum(h)}`,
      sisa !== 0 ? `Sisa (mod) = ${Math.round(sisa)}` : 'Habis dibagi (sisa = 0)'
    ],
    'Hasil Bagi', formatNum(h), nsr, pjb);
}

// ============================================================
// RENDER OUTPUT NLP
// ============================================================

function renderNLPResult(sol, rawInput) {
  const diketahuiHTML = sol.diketahui.map(d => `<div>✔ ${escHtml(d)}</div>`).join('');
  const langkahHTML   = sol.langkah.map((l, i) => `<div><strong>Langkah ${i + 1}:</strong> ${escHtml(l)}</div>`).join('');

  const penjabaranHTML = sol.penjabaran ? `
    <div class="nlp-step-box nlp-conclusion-box">
      <div class="nlp-step-title">📝 Penjabaran Jawaban (Kesimpulan)</div>
      <div class="nlp-step-content" style="color:var(--text);font-weight:500;line-height:1.6">${sol.penjabaran}</div>
    </div>
  ` : '';

  return `
    <div class="nlp-jenis-row">
      <span style="font-size:1.4rem">${sol.emoji}</span>
      <span class="nlp-type-badge">${escHtml(sol.jenis)}</span>
    </div>
    <div class="nlp-step-box">
      <div class="nlp-step-title">📝 Soal Yang Diinput</div>
      <div class="nlp-step-content" style="font-style:italic;color:var(--text)">"${escHtml(rawInput)}"</div>
    </div>
    <div class="nlp-step-box">
      <div class="nlp-step-title">📌 Diketahui</div>
      <div class="nlp-step-content" style="display:flex;flex-direction:column;gap:4px;font-family:monospace">${diketahuiHTML}</div>
    </div>
    <div class="nlp-step-box">
      <div class="nlp-step-title">📐 Rumus Yang Digunakan</div>
      <div class="nlp-step-content" style="font-family:monospace;font-size:1rem;color:var(--primary-light)">${escHtml(sol.rumus)}</div>
    </div>
    <div class="nlp-step-box shadow-highlight">
      <div class="nlp-step-title">💡 Pelajari Alur Logikanya (Alur Cerita)</div>
      <div class="nlp-step-content narasi-text">${sol.narasi || 'Penjelasan logika sedang disiapkan...'}</div>
    </div>
    <div class="nlp-step-box">
      <div class="nlp-step-title">🔢 Langkah Penyelesaian</div>
      <div class="nlp-step-content" style="display:flex;flex-direction:column;gap:6px;font-family:monospace">${langkahHTML}</div>
    </div>
    <div class="nlp-final-result">
      <div class="nlp-final-label">${escHtml(sol.label)}</div>
      <div class="nlp-final-value">${escHtml(sol.hasil)}</div>
    </div>
    ${penjabaranHTML}
  `;
}

function renderNLPError(raw, numbers) {
  const numInfo = numbers.length > 0
    ? `<br><small>Angka terdeteksi: <strong>${numbers.join(', ')}</strong> — namun konteks soal belum dikenali.</small>`
    : '<br><small>Tidak ada angka yang terdeteksi dalam kalimat.</small>';

  return `
    <div class="nlp-error-box">
      ❌ <strong>Soal tidak dikenali.</strong><br>
      Sistem belum dapat mengenali pola dari:<br>
      <em style="color:var(--text-2)">"${escHtml(raw)}"</em>
      ${numInfo}
    </div>
    <div class="nlp-step-box" style="margin-top:12px;">
      <div class="nlp-step-title">💡 Contoh 40+ Format Soal Yang Didukung</div>
      <div class="nlp-step-content" style="display:grid;grid-template-columns:1fr 1fr;gap:5px 18px;font-size:0.8rem;">
        <div>🏷️ <em>"Harga 150000 diskon 25%"</em></div>
        <div>🏷️🏷️ <em>"Harga 200000 diskon bertingkat 20% lalu 10%"</em></div>
        <div>🧾 <em>"Harga 100000 pajak ppn 11%"</em></div>
        <div>🔍 <em>"Harga asli, setelah diskon 80000 diskon 20%"</em></div>
        <div>🚗 <em>"Jarak 240 km ditempuh selama 3 jam"</em></div>
        <div>⏱️ <em>"Berapa lama jarak 180 km kecepatan 60"</em></div>
        <div>📏 <em>"Berapa jarak kecepatan 80 km/jam 3 jam"</em></div>
        <div>⛽ <em>"Jarak 300 km bbm 10 km per liter berapa liter"</em></div>
        <div>💹 <em>"Modal 2000000 untung 15 persen"</em></div>
        <div>📉 <em>"Modal 500000 rugi 8 persen"</em></div>
        <div>🏦 <em>"Pinjaman 5jt bunga 8% selama 2 tahun"</em></div>
        <div>📈 <em>"Bunga majemuk modal 1000000 8% 3 tahun"</em></div>
        <div>🍽️ <em>"Tagihan makan 200000 tips 15%"</em></div>
        <div>📊 <em>"Rata-rata nilai 70 80 90 85 75"</em></div>
        <div>🎯 <em>"Median dari 3 7 5 9 1"</em></div>
        <div>🏆 <em>"Modus dari 2 3 3 5 3 4"</em></div>
        <div>🟦 <em>"Luas persegi sisi 12"</em></div>
        <div>▬ <em>"Luas persegi panjang 8 dan 5"</em></div>
        <div>🔺 <em>"Luas segitiga alas 10 tinggi 6"</em></div>
        <div>🟡 <em>"Luas lingkaran jari-jari 7"</em></div>
        <div>🔷 <em>"Luas trapesium 6 10 tinggi 4"</em></div>
        <div>◆ <em>"Luas jajar genjang alas 8 tinggi 5"</em></div>
        <div>🟦 <em>"Keliling persegi sisi 9"</em></div>
        <div>▬ <em>"Keliling persegi panjang 12 dan 7"</em></div>
        <div>🟡 <em>"Keliling lingkaran jari-jari 5"</em></div>
        <div>🔺 <em>"Keliling segitiga 5 7 9"</em></div>
        <div>🧊 <em>"Volume kubus rusuk 6"</em></div>
        <div>📦 <em>"Volume balok 5 4 3"</em></div>
        <div>🥫 <em>"Volume tabung jari-jari 4 tinggi 10"</em></div>
        <div>🍦 <em>"Volume kerucut jari-jari 3 tinggi 9"</em></div>
        <div>⚽ <em>"Volume bola jari-jari 6"</em></div>
        <div>📐 <em>"Pythagoras siku-siku sisi 3 dan 4"</em></div>
        <div>⚖️ <em>"Bagi 120000 rasio 2 dan 3"</em></div>
        <div>🌡️ <em>"Suhu 37 celcius ke fahrenheit"</em></div>
        <div>🌡️ <em>"100 fahrenheit ke celcius"</em></div>
        <div>🗺️ <em>"Skala 500000 jarak peta 4 cm sebenarnya"</em></div>
        <div>👥 <em>"Populasi 500000 pertumbuhan 2% 10 tahun"</em></div>
        <div>🔵 <em>"FPB dari 36 dan 48"</em></div>
        <div>🟢 <em>"KPK dari 4 dan 6"</em></div>
        <div>√  <em>"Akar kuadrat 144"</em></div>
        <div>🔢 <em>"12 pangkat 3"</em></div>
        <div>📐 <em>"30 persen dari 500000"</em></div>
        <div>➕ <em>"Jumlah total 250 175 320"</em></div>
        <div>➖ <em>"Selisih 1000 dan 375"</em></div>
        <div>✖️ <em>"Hasil kali 125 dan 8"</em></div>
        <div>➗ <em>"Bagi 144 dengan 12"</em></div>
      </div>
    </div>
  `;
}

// ============================================================
// MODUL 7: RIWAYAT PERHITUNGAN
// ============================================================

function saveHistory(category, expression, result) {
  const history = loadHistory();
  history.unshift({
    id:        Date.now(),
    category,
    expression,
    result,
    timestamp: new Date().toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  });
  if (history.length > 100) history.pop();
  localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  updateTotalCount(true);
}

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.history)) || []; }
  catch { return []; }
}

function renderHistory() {
  const history = loadHistory();
  const listEl  = document.getElementById('historyList');
  document.getElementById('histTotal').textContent = history.length;

  if (history.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <span>📭</span>
        <p>Belum ada riwayat perhitungan.</p>
        <small>Lakukan perhitungan untuk melihat riwayat di sini.</small>
      </div>`;
    return;
  }

  listEl.innerHTML = history.map(entry => `
    <div class="history-item" id="hist-${entry.id}">
      <div class="hist-content">
        <span class="hist-badge">${escHtml(entry.category)}</span>
        <div class="hist-text">${escHtml(entry.expression)}</div>
        <div class="hist-time">🕐 ${escHtml(entry.timestamp)}</div>
      </div>
      <div class="hist-result">${escHtml(entry.result)}</div>
    </div>
  `).join('');
}

function clearHistory() {
  if (!confirm('Yakin ingin menghapus semua riwayat perhitungan?')) return;
  localStorage.removeItem(STORAGE_KEYS.history);
  localStorage.removeItem(STORAGE_KEYS.totalCount);
  renderHistory();
  updateTotalCount();
  showToast('🗑️ Semua riwayat telah dihapus');
}

function updateTotalCount(increment = false) {
  let count = parseInt(localStorage.getItem(STORAGE_KEYS.totalCount) || '0');
  if (increment) {
    count++;
    localStorage.setItem(STORAGE_KEYS.totalCount, count.toString());
  }
  document.getElementById('totalCalcCount').textContent = count;
}

// ============================================================
// UTILITAS UMUM
// ============================================================

/** Format angka dengan ribuan dan maks 6 desimal */
function formatNum(num) {
  if (!isFinite(num)) return 'Error';
  const str  = parseFloat(num.toFixed(6)).toString();
  const [i, d] = str.split('.');
  const formatted = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return d ? formatted + ',' + d : formatted;
}

/** Format angka ke Rupiah Indonesia */
function formatRupiah(num) {
  if (!isFinite(num)) return 'Error';
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
}

/** Escape HTML untuk mencegah XSS */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ============================================================
// TOAST NOTIFICATION
// ============================================================

let toastTimer = null;

function showToast(message, duration = 3000) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  
  toast.textContent = message;
  toast.classList.add('show');
  
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    toastTimer = null;
  }, duration);
}

// ============================================================
// KEYBOARD SHORTCUT — Kalkulator Umum
// ============================================================

document.addEventListener('keydown', e => {
  const tag = document.activeElement.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if (!document.getElementById('section-general').classList.contains('active')) return;

  if (/^[0-9]$/.test(e.key))       { calcNum(e.key);  return; }
  if (e.key === '.')                { calcDot();        return; }
  if (e.key === '+')                { calcOp('+');      return; }
  if (e.key === '-')                { calcOp('-');      return; }
  if (e.key === '*')                { calcOp('*');      return; }
  if (e.key === '/') { e.preventDefault(); calcOp('/'); return; }
  if (e.key === 'Enter' || e.key === '=') { calcEquals();  return; }
  if (e.key === 'Backspace')        { calcDelete();     return; }
  if (e.key === 'Escape')           { calcClear();      return; }
  if (e.key === '%')                { calcPercent();    return; }
});
