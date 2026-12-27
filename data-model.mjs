const mosque = '/assets/masjid.jpg';
const hall = '/assets/ruang-ibadah.jpg';

export const sections = {
  pengaturan: ['Identitas & donasi', [
    ['name','Nama masjid'], ['city','Wilayah'], ['address','Alamat'], ['email','Email','email'],
    ['phone','Telepon'], ['hours','Jam layanan'], ['intro','Ringkasan situs','long'],
    ['qris','Gambar QRIS resmi','image'], ['recipient','Nama penerima QRIS'],
    ['latitude','Lintang','number'], ['longitude','Bujur','number'],
    ['zone','Zona waktu','zone'], ['official','Kode wilayah SIHAT (opsional)'],
  ]],
  slide: ['Media beranda', [['title','Judul'], ['summary','Deskripsi','long'], ['media','Foto / video','media'], ['order','Urutan','number']]],
  berita: ['Berita', [['title','Judul'], ['date','Tanggal','date'], ['summary','Ringkasan','long'], ['body','Isi berita','long'], ['media','Foto','image']]],
  keislaman: ['Artikel keislaman', [['title','Judul'], ['date','Tanggal','date'], ['summary','Ringkasan','long'], ['body','Isi artikel','long'], ['media','Foto','image'], ['imamSeries','Tampilkan sebagai tulisan imam','check']]],
  mimbar: ['Arsip mimbar', [['title','Tema khutbah'], ['date','Tanggal','date'], ['author','Khatib / penulis'], ['body','Naskah','long'], ['file','Naskah PDF','pdf'], ['media','Foto','image']]],
  galeri: ['Album galeri', [['title','Nama album'], ['date','Tanggal','date'], ['summary','Deskripsi','long'], ['photos','Foto album','images']]],
  agenda: ['Jadwal kajian & petugas', [['title','Kegiatan / sesi'], ['date','Tanggal','date'], ['time','Pukul','time'], ['speaker','Pengisi kajian'], ['imam','Imam'], ['muadzin','Muadzin'], ['place','Lokasi'], ['summary','Keterangan','long']]],
  layanan: ['Layanan publik', [['title','Nama layanan'], ['summary','Ringkasan','long'], ['body','Informasi layanan','long'], ['link','Tautan eksternal (opsional)','url'], ['form','Terima permohonan','check']]],
  ramadan: ['Program Ramadan', [['title','Nama program'], ['date','Tanggal','date'], ['summary','Ringkasan','long'], ['body','Detail program','long'], ['media','Foto','image']]],
  profil: ['Visi, misi & sejarah', [['title','Judul'], ['summary','Pengantar','long'], ['body','Isi halaman','long'], ['media','Foto','image']]],
  pimpinan: ['Pimpinan', [['title','Nama'], ['role','Jabatan'], ['summary','Profil singkat','long'], ['media','Foto','image'], ['order','Urutan','number']]],
  imam: ['Imam & muadzin', [['title','Nama'], ['role','Jabatan'], ['summary','Profil singkat','long'], ['media','Foto','image'], ['order','Urutan','number']]],
  mitra: ['Mitra masjid', [['title','Nama mitra'], ['summary','Keterangan singkat','long'], ['media','Logo','image'], ['link','Situs mitra','url'], ['order','Urutan','number']]],
  salat: ['Penyesuaian jadwal salat', [['date','Tanggal','date'], ['subuh','Subuh','time'], ['terbit','Terbit','time'], ['zuhur','Zuhur','time'], ['asar','Asar','time'], ['magrib','Magrib','time'], ['isya','Isya','time']]],
};
export const seed = {
  pengaturan: [{id:'utama',name:'Masjid BSK',city:'Jakarta Barat',address:'Jakarta Barat, DKI Jakarta',hours:'Senin–Jumat, 08.00–16.00 WIB',intro:'Ruang ibadah dan belajar bersama. Temukan informasi kegiatan, kajian, dan layanan untuk jamaah.',latitude:'-6.1775',longitude:'106.791',zone:'Asia/Jakarta',official:'3173'}],
  slide: [
    {id:'utama',title:'Beribadah bersama, tumbuh bersama.',summary:'Temukan jadwal ibadah, ikuti kajian, dan kenali layanan Masjid BSK untuk jamaah dan masyarakat.',media:mosque,order:'1'},
    {id:'ruang',title:'Ruang yang terbuka bagi jamaah.',summary:'Dari salat berjamaah hingga majelis ilmu, mari memakmurkan masjid bersama.',media:hall,order:'2'},
    {id:'video',title:'Mengenal suasana masjid.',summary:'Lihat lebih dekat ruang ibadah dan kegiatan yang mempertemukan kita.',media:'/assets/suasana.webm',order:'3'}
  ],
  berita: [
    {id:'jumat-berbagi',title:'Jumat berbagi untuk warga sekitar',summary:'Persiapan kegiatan berbagi makanan dan ruang partisipasi bagi relawan.',body:'Program Jumat berbagi membuka kesempatan bagi jamaah untuk menjadi relawan. Kunjungi halaman layanan sosial untuk menghubungi panitia.',media:mosque},
    {id:'kelas-anak',title:'Ruang belajar Al-Qur’an untuk anak',summary:'Pengenalan kelas baca Al-Qur’an dan informasi pendamping belajar.',body:'Kelas dirancang untuk mendampingi anak mengenal huruf hijaiyah dan membangun kebiasaan membaca Al-Qur’an. Informasi pendaftaran dapat diminta melalui layanan pendidikan.',media:hall},
    {id:'kerja-bakti',title:'Merawat masjid bersama jamaah',summary:'Cara sederhana berpartisipasi menjaga kenyamanan ruang ibadah.',body:'Jamaah dapat membantu menjaga ruang ibadah dengan merapikan perlengkapan bersama dan menggunakan fasilitas sesuai petunjuk pengurus.',media:mosque},
  ],
  keislaman: [
    {id:'adab',title:'Adab sederhana ketika berada di masjid',summary:'Menjaga ketenangan dan memberi ruang kepada sesama jamaah.',body:'Saat tiba di masjid, jaga kebersihan, rapikan alas kaki dan senyapkan telepon. Jika saf sudah terbentuk, masuk dengan tenang dan ikuti arahan petugas.',media:hall},
    {id:'sedekah',title:'Membiasakan sedekah dalam keseharian',summary:'Memulai kebaikan dari bantuan kecil yang bisa dilakukan setiap hari.',body:'Sedekah dapat dimulai dari perhatian kepada orang terdekat. Sisihkan waktu untuk mendengarkan, membantu tetangga, atau mendukung kegiatan sosial sesuai kemampuan.',media:mosque}
  ],
  mimbar:[{id:'amanah',title:'Merawat amanah dalam kehidupan sehari-hari',author:'Tim peribadatan',body:'Amanah berawal dari kesediaan menepati janji dan menyelesaikan tanggung jawab dengan baik. Mari membiasakan menjaga titipan, berlaku jujur, dan saling mengingatkan dengan cara yang santun.',media:hall}],
  galeri:[{id:'ruang-ibadah',title:'Ruang ibadah dan pelataran',summary:'Ilustrasi suasana masjid untuk pratinjau.',photos:[mosque,hall]}],
  agenda:[],
  layanan:[
    ['reservasi','Reservasi ruangan','Ajukan penggunaan ruang untuk kegiatan jamaah.',true],
    ['kunjungan','Kunjungan masjid','Sampaikan rencana kunjungan pribadi atau rombongan.',true],
    ['zakat','Zakat & wakaf','Tanyakan program zakat dan wakaf kepada pengurus.',true],
    ['mualaf','Bimbingan mualaf','Hubungi pengurus untuk pendampingan dan konsultasi.',true],
    ['perpustakaan','Perpustakaan','Tanyakan koleksi, jam kunjungan, dan cara peminjaman.',true],
    ['remaja','Remaja masjid','Kenali kegiatan relawan dan komunitas remaja masjid.',true],
    ['pendidikan','Madrasah & pendidikan','Minta informasi kelas Al-Qur’an dan kegiatan pendidikan.',true],
    ['kader','Pendidikan kader','Informasi pembinaan pengajar dan calon kader dakwah.',true],
    ['publikasi','Jurnal & majalah','Informasi penerbitan dan bahan bacaan jamaah.',true],
    ['dana','Dana sosial & kemitraan','Hubungi pengurus untuk mengusulkan dukungan program sosial.',true],
    ['konsultasi','Konsultasi keagamaan','Ajukan permintaan untuk berbicara dengan petugas.',true],
  ].map(([id,title,summary,form])=>({id,title,summary,form,body:summary+' Gunakan formulir di halaman ini agar pengurus dapat menindaklanjuti.'})),
  ramadan:[],
  profil:[
    {id:'visi_misi',title:'Visi & misi',summary:'Arah pengelolaan Masjid BSK.',body:'Visi\nMenjadi ruang ibadah, belajar, dan pelayanan yang ramah bagi jamaah dan masyarakat.\n\nMisi\nMenyelenggarakan ibadah dengan tertib.\nMendukung pembelajaran Al-Qur’an dan kajian keislaman.\nMenjalankan pelayanan sosial secara amanah dan terbuka.',media:hall},
    {id:'sejarah',title:'Sejarah masjid',summary:'Perjalanan dan dokumentasi Masjid BSK.',body:'Riwayat pendirian, tonggak perkembangan, dan kontribusi warga akan ditambahkan setelah dokumen sejarah dihimpun oleh pengurus.',media:mosque}
  ],
  pimpinan:[], imam:[], salat:[], mitra:[]
};
export const partnership = {id:'kemitraan',title:'Kerja sama & kemitraan',summary:'Ajukan kolaborasi kegiatan, program sosial, atau pemanfaatan fasilitas.',body:'Cantumkan nama lembaga, tujuan kerja sama, dan kontak penanggung jawab. Pengurus akan meninjau usulan yang masuk.',form:true};
seed.layanan.push(partnership);
export const labels = [['subuh','Subuh','sunrise'],['terbit','Terbit','sun'],['zuhur','Zuhur','sun'],['asar','Asar','cloud-sun'],['magrib','Magrib','sunset'],['isya','Isya','moon']];
export const adminModules = {...Object.fromEntries(Object.entries(sections).map(([key,[name]])=>[key,name])),inbox:'Permohonan masuk'};
export const canDeleteFrom = key => Object.hasOwn(sections,key) && !['pengaturan','profil'].includes(key);
export const canManage = (user,key) => user?.primary || user?.manage?.includes(key) || false;
export const canDelete = (user,key) => canDeleteFrom(key) &&
  (user?.primary || (canManage(user,key) && user?.remove?.includes(key)) || false);
export const zones = {'Asia/Jakarta':['WIB',7],'Asia/Pontianak':['WIB',7],'Asia/Makassar':['WITA',8],'Asia/Jayapura':['WIT',9]};
export const dayKey = (zone, value = new Date()) => new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(value);

export function demoSeed() {
  const demo=structuredClone(seed);
  const today=dayKey('Asia/Jakarta');
  demo.pengaturan[0].intro='Pratinjau Portal Masjid BSK dengan konten dan jadwal contoh untuk peninjauan.';
  demo.keislaman.push({id:'merawat-ukhuwah',title:'Merawat ukhuwah dalam kehidupan bertetangga',date:today,
    summary:'Contoh tulisan imam tentang mendengar, menyapa, dan membantu tetangga.',
    body:'Kebaikan dapat dimulai dari kebiasaan sederhana. Sapa tetangga dengan hangat dan sempatkan membantu ketika diperlukan.',media:hall,imamSeries:true});
  demo.mimbar[0].date=today;
  demo.mimbar[0].file='/assets/contoh-naskah.pdf';
  demo.agenda.push({id:'kajian-contoh',title:'Kajian jelang Magrib (contoh)',date:today,time:'17:15',
    speaker:'Pembina kajian contoh',imam:'Imam contoh',muadzin:'Muadzin contoh',place:'Ruang salat utama'});
  demo.mitra.push({id:'komunitas-baca',title:'Komunitas Baca BSK',summary:'Contoh mitra kegiatan literasi jamaah.',order:'1'},
    {id:'relawan',title:'Relawan Lingkungan BSK',summary:'Contoh mitra kerja bakti dan kegiatan sosial.',order:'2'});
  return demo;
}

export function prayerTimes(date, settings, override) {
  const [year,month,day] = date.split('-').map(Number);
  const doy = (Date.UTC(year,month-1,day)-Date.UTC(year,0,1))/86400000+1;
  const angle = 2*Math.PI/((year%4===0&&(year%100!==0||year%400===0))?366:365)*(doy-1);
  const eq = 229.18*(0.000075+0.001868*Math.cos(angle)-0.032077*Math.sin(angle)-0.014615*Math.cos(2*angle)-0.040849*Math.sin(2*angle));
  const decl = 0.006918-0.399912*Math.cos(angle)+0.070257*Math.sin(angle)-0.006758*Math.cos(2*angle)+0.000907*Math.sin(2*angle)-0.002697*Math.cos(3*angle)+0.00148*Math.sin(3*angle);
  const lat = Number(settings.latitude)*Math.PI/180;
  const zoneOffset = zones[settings.zone][1];
  const noon = 720-4*Number(settings.longitude)-eq+60*zoneOffset;
  const offset = altitude => 720/Math.PI*Math.acos((Math.sin(altitude)-Math.sin(lat)*Math.sin(decl))/(Math.cos(lat)*Math.cos(decl)));
  const radians = degrees => degrees*Math.PI/180;
  const horizon = offset(radians(-0.833));
  const minutes = [noon-offset(radians(-20)),noon-horizon,noon+2,noon+offset(Math.atan(1/(1+Math.tan(Math.abs(lat-decl))))),noon+horizon,noon+offset(radians(-18))];
  return Object.fromEntries(labels.map(([key],index)=>{
    const min = (Math.round(minutes[index])+1440)%1440;
    const time = [Math.floor(min/60),min%60].map(n=>String(n).padStart(2,'0')).join(':');
    return [key,override?.[key] || time];
  }));
}
