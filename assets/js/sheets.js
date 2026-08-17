const SHEETS_URL = 'https://script.google.com/macros/s/AKfycbxrLEEm0uh15Qbp8kPsJ3DKrycg9bFzxTEmL5_pCZLXbB8qkxD8b1VQ59WKZ0rOfSVt/exec'; // ← ganti URL /exec Anda
const SHEETS_KEY = 'sigap2026';                     // ← samakan dengan API_KEY
const SHEETS_DEBUG = true;

const Sheets = {
  available() {
    const ok = typeof SHEETS_URL === 'string' && SHEETS_URL.includes('/exec');
    if (SHEETS_DEBUG) console.log('[Sheets] available =', ok, '| URL =', SHEETS_URL);
    return ok;
  },
  async get(params) {
    const qs = new URLSearchParams({ key: SHEETS_KEY, ...params }).toString();
    const r = await fetch(SHEETS_URL + '?' + qs);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  },
  async post(payload) {
    const r = await fetch(SHEETS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ key: SHEETS_KEY, ...payload })
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  },
  async pull(silent) {
    if (!this.available()) { syncBadge('⚠️ SHEETS_URL belum diisi', false); return false; }
    try {
      syncBadge('🔄 Memuat data dari Sheets...');
      const d = await this.get({ action:'getData' });
      if (!d.ok) { syncBadge('❌ ' + (d.msg||'Ditolak'), false); if (!silent) alert('Gagal memuat: ' + d.msg); return false; }
      const info = [];
      if (d.sekolah && d.sekolah.length) { Store.set(DB.KEYS.sekolah, d.sekolah); info.push(d.sekolah.length + ' sekolah'); }
      if (d.guru    && d.guru.length)    { Store.set(DB.KEYS.guru,    d.guru);    info.push(d.guru.length + ' guru'); }
      if (d.laporan && d.laporan.length) { Store.set(DB.KEYS.laporan, d.laporan); info.push(d.laporan.length + ' laporan'); }
      syncBadge('✅ Dimuat dari Sheets: ' + (info.join(', ') || 'data kosong') + ' · ' + nowTime_());
      return true;
    } catch(e) {
      syncBadge('❌ Gagal: ' + e.message, false);
      if (SHEETS_DEBUG) console.error('[Sheets] pull ERROR:', e);
      if (!silent) alert('Gagal terhubung ke Spreadsheet:\n' + e.message);
      return false;
    }
  },
  async push(silent) {
    if (!this.available()) return false;
    try {
      syncBadge('☁️ Menyimpan ke Sheets...');
      const r = await this.post({ action:'saveData', sekolah:DB.getSekolah(), guru:DB.getGuru(), laporan:DB.getLaporan() });
      if (!r.ok) { syncBadge('❌ ' + (r.msg||'Gagal'), false); if (!silent) alert('Gagal menyimpan: ' + r.msg); return false; }
      syncBadge('✅ Tersimpan ke Sheets · ' + nowTime_());
      return true;
    } catch(e) {
      syncBadge('❌ Gagal simpan: ' + e.message, false);
      if (!silent) alert('Gagal menyimpan ke Spreadsheet:\n' + e.message);
      return false;
    }
  }
};

async function testKoneksi() {
  console.clear();
  console.log('=== UJI KONEKSI ===');
  console.log('URL:', SHEETS_URL, '| available:', Sheets.available());
  if (!Sheets.available()) { alert('❌ SHEETS_URL belum diisi.'); return; }
  try {
    const d = await Sheets.get({ action:'getData' });
    console.log('Response:', d);
    alert(d.ok ? ('✅ BERHASIL\nSekolah: ' + (d.sekolah||[]).length + '\nGuru: ' + (d.guru||[]).length + '\nLaporan: ' + (d.laporan||[]).length + '\n\nRefresh halaman (Ctrl+F5).') : ('❌ ' + d.msg));
  } catch(e) {
    console.error(e);
    alert('❌ GAGAL: ' + e.message + '\n\nPeriksa deploy (Access: Anyone) & API_KEY.');
  }
}

let _syncTimer = null;
function autoSync() {
  if (!window.Sheets || !Sheets.available()) return;
  clearTimeout(_syncTimer);
  _syncTimer = setTimeout(() => Sheets.push(true), 900);
}

function withSync(renderFn) {
  if (window.Sheets && Sheets.available()) {
    Sheets.pull(true).finally(() => renderFn());
  } else {
    renderFn();
  }
}

function nowTime_() { return new Date().toLocaleTimeString('id-ID'); }
function syncBadge(text, ok = true) {
  let el = document.getElementById('sync-badge');
  if (!el) {
    el = document.createElement('div');
    el.id = 'sync-badge';
    el.style.cssText = 'position:fixed;bottom:14px;right:14px;z-index:999;padding:8px 14px;border-radius:999px;font-size:12px;font-weight:600;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.15);max-width:340px;';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.style.border = ok ? '1px solid #16a34a' : '1px solid #dc2626';
  el.style.color  = ok ? '#166534' : '#991b1b';
}
