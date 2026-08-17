/* ============ SIGAP PENDIDIKAN SD BADUNG - CORE ============ */
const SHA256 = (function () {
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  function rotr(n, x) { return (x >>> n) | (x << (32 - n)); }
  return function (msg) {
    const bytes = new TextEncoder().encode(msg);
    const l = bytes.length, bitLen = l * 8;
    const paddedLen = (((l + 8) >> 6) + 1) << 6;
    const buf = new Uint8Array(paddedLen);
    buf.set(bytes); buf[l] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(paddedLen - 4, bitLen >>> 0, false);
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const w = new Array(64);
    for (let off = 0; off < paddedLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(7, w[i-15]) ^ rotr(18, w[i-15]) ^ (w[i-15] >>> 3);
        const s1 = rotr(17, w[i-2]) ^ rotr(19, w[i-2]) ^ (w[i-2] >>> 10);
        w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
      }
      let [a,b,c,d,e,f,g,h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(6,e)^rotr(11,e)^rotr(25,e);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        const S0 = rotr(2,a)^rotr(13,a)^rotr(22,a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h=g; g=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0;
      }
      H = [(H[0]+a)|0,(H[1]+b)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0];
    }
    return H.map(x => ('00000000' + (x>>>0).toString(16)).slice(-8)).join('');
  };
})();

const Store = {
  get(key, def) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
  set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },
  remove(key) { localStorage.removeItem(key); }
};

const MENUS = [
  { key:'dashboard',  label:'Dashboard',          file:'dashboard.html',  icon:'📊' },
  { key:'sekolah',    label:'Data Sekolah',       file:'sekolah.html',    icon:'🏫' },
  { key:'guru',       label:'Data Guru',          file:'guru.html',       icon:'👨‍🏫' },
  { key:'kebutuhan',  label:'Kebutuhan Guru',     file:'kebutuhan.html',  icon:'📋' },
  { key:'laporan',    label:'Laporan Kekurangan', file:'laporan.html',    icon:'📄' },
  { key:'distribusi', label:'Distribusi Guru',    file:'distribusi.html', icon:'🔀' },
  { key:'peta',       label:'Peta Sebaran',       file:'peta.html',       icon:'🗺️' },
  { key:'pimpinan',   label:'Dashboard Pimpinan', file:'pimpinan.html',   icon:'🏛️' },
  { key:'users',      label:'Manajemen User',     file:'users.html',      icon:'👥' }
];

const ROLES = {
  admin:    { label:'Administrator',  home:'dashboard.html', menus:['dashboard','sekolah','guru','kebutuhan','laporan','distribusi','peta','pimpinan','users'] },
  kepsek:   { label:'Kepala Sekolah', home:'dashboard.html', menus:['dashboard','guru','kebutuhan','laporan','peta'] },
  pimpinan: { label:'Pimpinan',       home:'pimpinan.html',  menus:['pimpinan','laporan','peta'] }
};

const PERMISSIONS = {
  admin:    ['export','import','print','create','edit','delete','users'],
  kepsek:   ['export','print','create','edit'],
  pimpinan: ['export','print']
};

function can(action) {
  const u = Auth.current();
  if (!u) return false;
  return (PERMISSIONS[u.role] || []).includes(action);
}

function generateSalt() {
  const arr = new Uint8Array(16);
  if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr);
  else for (let i = 0; i < 16; i++) arr[i] = Math.floor(Math.random() * 256);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}
function tokenOf(password) { return SHA256(password); }
function hashPassword(password, salt) { return SHA256(salt + '::' + tokenOf(password)); }

const Users = {
  KEY: 'sigap_users',
  useRemote() { return window.Sheets && Sheets.available(); },
  all() { return Store.get(this.KEY, []); },
  save(list) { Store.set(this.KEY, list); },
  findByUsername(u) { return this.all().find(x => x.username.toLowerCase() === String(u).toLowerCase()); },

  init() {
    if (this.all().length > 0) return;
    const defaults = [
      { username:'admin',    nama:'Administrator Dinas', role:'admin',    password:'admin123' },
      { username:'kepsek',   nama:'Kepala Sekolah',      role:'kepsek',   password:'kepsek123' },
      { username:'pimpinan', nama:'Pimpinan Dinas',      role:'pimpinan', password:'pimpinan123' }
    ];
    this.save(defaults.map(d => {
      const salt = generateSalt();
      return { id: Date.now() + Math.floor(Math.random()*9999), username:d.username, nama:d.nama,
               role:d.role, salt, passwordHash: hashPassword(d.password, salt), createdAt: new Date().toISOString() };
    }));
  },

  async list() {
    if (this.useRemote()) {
      try { const r = await Sheets.get({ action:'getUsers' }); if (r.ok) return r.users || []; } catch(e){}
      return [];
    }
    return this.all().map(u => ({ id:u.id, username:u.username, nama:u.nama, role:u.role, createdAt:u.createdAt }));
  },

  async verify(username, password) {
    if (this.useRemote()) {
      try {
        const r = await Sheets.post({ action:'login', username, token: tokenOf(password) });
        return r.ok ? r.user : null;
      } catch(e) { alert('Gagal terhubung ke server login: ' + e.message); return null; }
    }
    const u = this.findByUsername(username);
    if (!u) return null;
    return hashPassword(password, u.salt) === u.passwordHash ? u : null;
  },

  async create({ username, nama, role, password }) {
    if (!username) return { ok:false, msg:'Username wajib diisi.' };
    if (!ROLES[role]) return { ok:false, msg:'Role tidak valid.' };
    if (!password || password.length < 6) return { ok:false, msg:'Password minimal 6 karakter.' };
    const salt = generateSalt();
    const user = { id: Date.now(), username, nama, role, salt, passwordHash: hashPassword(password, salt), createdAt: new Date().toISOString() };
    if (this.useRemote()) {
      try { return await Sheets.post({ action:'createUser', user }); } catch(e) { return { ok:false, msg:e.message }; }
    }
    if (this.findByUsername(username)) return { ok:false, msg:'Username sudah digunakan.' };
    const list = this.all(); list.push(user); this.save(list);
    return { ok:true, msg:'User berhasil dibuat.' };
  },

  async resetPassword(id, newPassword) {
    if (!newPassword || newPassword.length < 6) return { ok:false, msg:'Password minimal 6 karakter.' };
    const salt = generateSalt();
    const passwordHash = hashPassword(newPassword, salt);
    if (this.useRemote()) {
      try { return await Sheets.post({ action:'resetPassword', id, salt, passwordHash }); } catch(e) { return { ok:false, msg:e.message }; }
    }
    const list = this.all(); const u = list.find(x => Number(x.id) === Number(id));
    if (!u) return { ok:false, msg:'User tidak ditemukan.' };
    u.salt = salt; u.passwordHash = passwordHash; this.save(list);
    return { ok:true, msg:'Password berhasil direset.' };
  },

  async remove(id) {
    const me = Auth.current();
    if (me && Number(me.id) === Number(id)) return { ok:false, msg:'Tidak bisa menghapus akun sendiri.' };
    if (this.useRemote()) {
      try { return await Sheets.post({ action:'deleteUser', id }); } catch(e) { return { ok:false, msg:e.message }; }
    }
    let list = this.all();
    if (list.filter(u=>u.role==='admin').length <= 1 && list.find(u=>Number(u.id)===Number(id)&&u.role==='admin'))
      return { ok:false, msg:'Minimal harus ada 1 Administrator.' };
    list = list.filter(u => Number(u.id) !== Number(id));
    this.save(list);
    return { ok:true, msg:'User dihapus.' };
  }
};

const Auth = {
  KEY: 'sigap_session',
  login(user) { Store.set(this.KEY, { id:user.id, username:user.username, nama:user.nama, role:user.role, at:Date.now() }); },
  current() { return Store.get(this.KEY, null); },
  logout() { Store.remove(this.KEY); location.href = 'login.html'; },
  role() { const u = this.current(); return u ? u.role : null; }
};

function requireAuth(pageKey) {
  Users.init();
  const user = Auth.current();
  if (!user) { location.href = 'login.html'; return false; }
  const allowed = ROLES[user.role] && ROLES[user.role].menus.includes(pageKey);
  if (!allowed) {
    alert('⛔ Anda tidak memiliki akses ke halaman ini.');
    location.href = ROLES[user.role] ? ROLES[user.role].home : 'login.html';
    return false;
  }
  return true;
}

function renderMenu(activeKey, containerId) {
  const el = document.getElementById(containerId || 'sidebar-menu');
  if (!el) return;
  const role = Auth.role();
  if (!role) return;
  const allowed = ROLES[role].menus;
  const user = Auth.current();
  let html = `
    <div class="user-box">
      <div class="user-avatar">${(user.nama||'U').charAt(0).toUpperCase()}</div>
      <div><div class="user-name">${user.nama}</div><div class="user-role">${ROLES[role].label}</div></div>
    </div>
    <ul class="menu-list">`;
  MENUS.forEach(m => {
    if (!allowed.includes(m.key)) return;
    html += `<li><a href="${m.file}" class="${m.key===activeKey?'active':''}"><span>${m.icon}</span> ${m.label}</a></li>`;
  });
  html += `<li><a href="#" onclick="Auth.logout();return false;" class="logout"><span>🚪</span> Keluar</a></li></ul>`;
  el.innerHTML = html;
  const hUser = document.getElementById('header-username');
  if (hUser) hUser.textContent = user.nama + ' (' + ROLES[role].label + ')';
}

/* ---------- EXPORT / IMPORT / CETAK ---------- */
function exportToExcel(rows, filename, sheetName) {
  if (!window.XLSX) { alert('Library Excel belum termuat. Periksa koneksi internet.'); return; }
  if (!rows || rows.length === 0) { alert('Tidak ada data untuk di-export.'); return; }
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName || 'Data');
  XLSX.writeFile(wb, (filename || 'data') + '.xlsx');
}

function importFromExcel(fileInput, callback) {
  if (!window.XLSX) { alert('Library Excel belum termuat.'); return; }
  const file = fileInput.files[0];
  if (!file) { alert('Pilih file Excel/CSV terlebih dahulu.'); return; }
  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const data = new Uint8Array(e.target.result);
      const wb = XLSX.read(data, { type:'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { defval:'' });
      if (callback) callback(rows);
    } catch (err) { alert('Gagal membaca file: ' + err.message); }
  };
  reader.readAsArrayBuffer(file);
  fileInput.value = '';
}

function printTable(title, headers, rows) {
  const user = Auth.current();
  let body = '<table border="1" cellspacing="0" cellpadding="6"><thead><tr>';
  headers.forEach(h => body += `<th>${h}</th>`);
  body += '</tr></thead><tbody>';
  (rows||[]).forEach(r => {
    body += '<tr>';
    headers.forEach(h => body += `<td>${r[h] !== undefined && r[h] !== null ? r[h] : ''}</td>`);
    body += '</tr>';
  });
  body += '</tbody></table>';
  const win = window.open('', '_blank', 'width=900,height=700');
  win.document.write(`
    <!DOCTYPE html><html><head><title>${title}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:20px;}
      h2{margin:0 0 4px;}
      .meta{font-size:12px;color:#555;margin-bottom:16px;}
      table{border-collapse:collapse;width:100%;font-size:12px;}
      th{background:#1e3a8a;color:#fff;}
      th,td{border:1px solid #333;padding:6px;text-align:left;}
    </style></head><body>
    <h2>${title}</h2>
    <div class="meta">SIGAP PENDIDIKAN - SD BADUNG &nbsp;|&nbsp; Dicetak oleh: ${user?user.nama:'-'} &nbsp;|&nbsp; ${new Date().toLocaleString('id-ID')}</div>
    ${body}
    <script>window.onload = function(){ window.print(); }<\/script>
    </body></html>`);
  win.document.close();
}

function buildToolbar(containerId, { onExport, onImport, onPrint }) {
  const el = document.getElementById(containerId);
  if (!el) return;
  let html = '';
  if (can('export')) html += `<button class="btn btn-success" id="btn-export">⬇️ Export Excel</button>`;
  if (can('import')) html += `<button class="btn btn-warning" id="btn-import">⬆️ Import Excel</button>
                              <input type="file" id="file-import" accept=".xlsx,.xls,.csv" style="display:none">`;
  if (can('print'))  html += `<button class="btn btn-info" id="btn-print">🖨️ Cetak</button>`;
  el.insertAdjacentHTML('beforeend', html);
  const bExp = document.getElementById('btn-export');
  const bImp = document.getElementById('btn-import');
  const bPri = document.getElementById('btn-print');
  const fImp = document.getElementById('file-import');
  if (bExp && onExport) bExp.onclick = onExport;
  if (bImp && fImp) bImp.onclick = () => fImp.click();
  if (fImp && onImport) fImp.onchange = () => importFromExcel(fImp, onImport);
  if (bPri && onPrint) bPri.onclick = onPrint;
}