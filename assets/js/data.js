const DB = {
  KEYS: { sekolah:'sigap_sekolah', guru:'sigap_guru', laporan:'sigap_laporan' },

  seed() {
    if (!Store.get(this.KEYS.sekolah, null)) {
      Store.set(this.KEYS.sekolah, [
        { id:1, nama:'SDN 1 Kuta',       kecamatan:'Kuta',       siswa:240, lat:-8.7510, lng:115.1680 },
        { id:2, nama:'SDN 2 Legian',     kecamatan:'Kuta',       siswa:180, lat:-8.7230, lng:115.1710 },
        { id:3, nama:'SDN 1 Mengwi',     kecamatan:'Mengwi',     siswa:300, lat:-8.5890, lng:115.2120 },
        { id:4, nama:'SDN 3 Abiansemal', kecamatan:'Abiansemal', siswa:150, lat:-8.5430, lng:115.2510 },
        { id:5, nama:'SDN 1 Petang',     kecamatan:'Petang',     siswa:90,  lat:-8.4320, lng:115.2280 },
        { id:6, nama:'SDN 2 Seminyak',   kecamatan:'Kuta Utara', siswa:210, lat:-8.6870, lng:115.1590 }
      ]);
    }
    if (!Store.get(this.KEYS.guru, null)) {
      Store.set(this.KEYS.guru, [
        { id:1,  nama:'I Wayan Sudarma',  sekolahId:1, jenis:'Guru Kelas', status:'PNS' },
        { id:2,  nama:'Ni Made Ariani',   sekolahId:1, jenis:'Guru Kelas', status:'PPPK' },
        { id:3,  nama:'I Ketut Budiarta', sekolahId:1, jenis:'Guru PJOK',  status:'PNS' },
        { id:4,  nama:'Ni Luh Putu Dewi', sekolahId:2, jenis:'Guru Kelas', status:'PNS' },
        { id:5,  nama:'I Gede Artha',     sekolahId:2, jenis:'Guru Agama', status:'Honorer' },
        { id:6,  nama:'Ni Nyoman Sri',    sekolahId:3, jenis:'Guru Kelas', status:'PNS' },
        { id:7,  nama:'I Made Wirawan',   sekolahId:3, jenis:'Guru Kelas', status:'PPPK' },
        { id:8,  nama:'Ni Kadek Lestari', sekolahId:4, jenis:'Guru Kelas', status:'Honorer' },
        { id:9,  nama:'I Putu Juliana',   sekolahId:5, jenis:'Guru Kelas', status:'PNS' },
        { id:10, nama:'Ni Putu Indah',    sekolahId:6, jenis:'Guru Kelas', status:'PNS' },
        { id:11, nama:'I Komang Adi',     sekolahId:6, jenis:'Guru PJOK',  status:'PPPK' }
      ]);
    }
    if (!Store.get(this.KEYS.laporan, null)) Store.set(this.KEYS.laporan, []);
  },

  getSekolah() { this.seed(); return Store.get(this.KEYS.sekolah, []); },
  getGuru()    { this.seed(); return Store.get(this.KEYS.guru, []); },
  getLaporan() { this.seed(); return Store.get(this.KEYS.laporan, []); },

  saveSekolah(d) { Store.set(this.KEYS.sekolah, d); if (window.autoSync) autoSync(); },
  saveGuru(d)    { Store.set(this.KEYS.guru, d);    if (window.autoSync) autoSync(); },
  saveLaporan(d) { Store.set(this.KEYS.laporan, d); if (window.autoSync) autoSync(); },

  analisisKebutuhan() {
    const sekolah = this.getSekolah();
    const guru = this.getGuru();
    return sekolah.map(s => {
      const guruAda    = guru.filter(g => Number(g.sekolahId) === Number(s.id)).length;
      const kebutuhan  = Math.ceil(s.siswa / 20);
      const kekurangan = Math.max(0, kebutuhan - guruAda);
      const rasio  = guruAda > 0 ? (s.siswa / guruAda).toFixed(1) : '-';
      const status = kekurangan === 0 ? 'Cukup' : 'Kekurangan';
      return { ...s, guruAda, kebutuhan, kekurangan, rasio, status };
    });
  }
};