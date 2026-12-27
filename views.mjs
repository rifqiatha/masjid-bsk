import { adminModules, canDelete, canManage, sections, labels, zones, dayKey, prayerTimes } from './data-model.mjs';
import { requestReference, requestStatuses } from './service-store.mjs';

const icons = {
  mosque:'M3 21h18M5 21v-8h14v8M4 13c0-3 4-3 8-8 4 5 8 5 8 8M12 5V3m-2 18v-3a2 2 0 0 1 4 0v3',
  arrow:'M4 12h15m-6-6 6 6-6 6', left:'m15 18-6-6 6-6', right:'m9 18 6-6-6-6',
  clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-15v5l3 2',
  pin:'M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0Zm-8 2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z',
  calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4m-8 7h2m4 0h2m-8 4h2',
  sunrise:'M3 17h18M6 14a6 6 0 0 1 12 0m-6-8V3m6 5 2-2M6 8 4 6M6 21h12',
  sunset:'M3 17h18M6 14a6 6 0 0 1 12 0m-6-7V3m-2 2 2 2 2-2M6 21h12',
  sun:'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-14v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  'cloud-sun':'M4 18a3 3 0 0 1 2-5.2 5 5 0 0 1 9 1.2 2.5 2.5 0 1 1 2.5 4H4Zm7-10a4 4 0 0 1 7 2m-3-7v2m5 1 1-1',
  moon:'M20.5 14.4A9 9 0 0 1 9.6 3.5a9 9 0 1 0 10.9 10.9Z',
  book:'M3 5h5a4 4 0 0 1 4 4v12a4 4 0 0 0-4-4H3Zm18 0h-5a4 4 0 0 0-4 4v12a4 4 0 0 1 4-4h5Z',
  users:'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m17 0v-2a4 4 0 0 0-3-4m-7-4a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-8a4 4 0 0 1 0 8',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  menu:'M4 6h16M4 12h16M4 18h16', down:'m6 9 6 6 6-6', search:'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 5 5',
  mail:'M3 5h18v14H3Zm0 1 9 7 9-7', pause:'M9 5v14m6-14v14', play:'m8 5 12 7-12 7Z',
};
export const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
export const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const dateText = value => value ? new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z')) : '';
const base = {berita:'/artikel/kategori/berita',keislaman:'/artikel/kategori/keislaman',mimbar:'/mimbar',galeri:'/galeri',agenda:'/jadwal',layanan:'/layanan',ramadan:'/ramadan',pimpinan:'/about/pimpinan',imam:'/about/imam'};
const desc = {
  berita:['Berita masjid','Informasi kegiatan, pengumuman, dan kabar dari lingkungan masjid.'],
  keislaman:['Artikel keislaman','Bacaan tentang ibadah, akhlak, dan kehidupan sehari-hari.'],
  mimbar:['Arsip mimbar Jumat','Temukan naskah khutbah berdasarkan tema dan tanggal.'],
  galeri:['Galeri dokumentasi','Lihat album kegiatan dan suasana masjid.'],
  agenda:['Jadwal kajian & petugas','Informasi kajian, imam, dan muadzin.'],
  layanan:['Layanan jamaah','Temukan informasi layanan dan ajukan permohonan kepada pengurus.'],
  ramadan:['Program Ramadan','Informasi kegiatan ibadah dan layanan selama Ramadan.'],
  pimpinan:['Pimpinan masjid','Susunan pengurus dan penanggung jawab.'],
  imam:['Imam & muadzin','Direktori petugas peribadatan masjid.'],
};
const cardUrl = (kind,row) => (['berita','keislaman'].includes(kind) ? '/artikel/detail/'+kind : base[kind])+'/'+row.id;
const ordered = (a,b) => Number(a.order || 0)-Number(b.order || 0);
const recent = (a,b) => (b.date || '').localeCompare(a.date || '');
const localTime = settings => zones[settings.zone][0];
const mediaVideo = value => /\.(mp4|webm)$/.test(value || '');
const assetUrl = src => src.startsWith('/assets/')?src+'?v=2':src;
const img = (src,alt,more='') => src ? '<img src="'+e(assetUrl(src))+'" alt="'+e(alt)+'" '+more+'>' : '';
const button = (href,title,style='') => '<a class="button '+style+'" href="'+href+'">'+title+'</a>';
const textBody = value => e(value).split(/\n\s*\n/).filter(Boolean).map(p=>'<p>'+p.replace(/\n/g,'<br>')+'</p>').join('');
const empty = value => '<div class="empty">'+e(value)+'</div>';
const profileLinks = [['/about/visi_misi','Visi & misi'],['/about/sejarah','Sejarah'],['/about/pimpinan','Pimpinan'],['/about/imam','Imam & muadzin']];
const featuredServices = {reservasi:'calendar',mualaf:'heart',konsultasi:'book',zakat:'heart',kunjungan:'pin',kemitraan:'users'};
const nav = [['/layanan','Layanan'],['/jadwal','Jadwal'],[base.berita,'Berita'],[base.keislaman,'Keislaman'],['/mimbar','Mimbar'],['/galeri','Galeri']];
const brand = s => '<a class="brand" href="/"><span class="brand-icon">'+icon('mosque')+'</span><span><strong>'+e(s.name)+'</strong><small>Portal jamaah</small></span></a>';

export function layout(s,path,title,body,services=[]) {
  return '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title ? title+' | '+s.name : s.name+' | Portal jamaah')+'</title><meta name="description" content="'+e(s.intro)+'"><link rel="stylesheet" href="/site.css?v=3"><script src="/site.js?v=3" defer></script></head><body'+(path==='/'?' class="home-page"':'')+'><a class="skip" href="#utama">Ke konten utama</a>'
    +'<header class="header" data-public-header><div class="wrap nav-wrap">'+brand(s)+'<button class="menu-toggle icon-button" type="button" aria-expanded="false" aria-controls="nav" aria-label="Buka navigasi">'+icon('menu')+'</button><nav id="nav" aria-label="Navigasi utama">'
    +[['/','Beranda'],...nav].map(([url,name])=>url==='/layanan'?'<details class="nav-drop services-menu"><summary>Layanan '+icon('down')+'</summary><div><a href="/layanan">Semua layanan</a>'+services.map(row=>'<a href="/layanan/'+e(row.id)+'">'+e(row.title)+'</a>').join('')+'</div></details>':'<a'+(url==='/'?' class="mobile-home"':'')+' href="'+url+'"'+(path===url?' aria-current="page"':'')+'>'+name+'</a>').join('')
    +'<details class="nav-drop"><summary>Tentang '+icon('down')+'</summary><div>'+[...profileLinks,['/ramadan','Program Ramadan']].map(([url,name])=>'<a href="'+url+'">'+name+'</a>').join('')+'</div></details>'
    +button('/donasi',icon('heart')+' Donasi','nav-donate')+'</nav></div></header>'
    +'<main id="utama">'+body+'</main><footer class="footer"><div class="wrap"><div class="footer-grid"><div>'+brand(s)+'<p>'+e(s.intro)+'</p></div><div><h2>Jelajahi</h2><a href="/jadwal">Jadwal kajian & petugas</a><a href="/jadwal-salat">Jadwal salat</a><a href="/layanan">Layanan jamaah</a><a href="/ramadan">Program Ramadan</a></div>'
    +'<div><h2>Kontak</h2><p>'+e(s.address)+(s.hours?'<br>'+e(s.hours):'')+'</p>'+(s.email?'<a href="mailto:'+e(s.email)+'">'+e(s.email)+'</a>':'')+(s.phone?'<p>'+e(s.phone)+'</p>':'')+'</div></div><div class="footer-bottom"><span>© '+dayKey(s.zone).slice(0,4)+' '+e(s.name)+'</span><a href="/admin">Panel pengurus</a></div></div></footer></body></html>';
}

function carousel(db) {
  const slides = [...db.slide].sort(ordered);
  const mosque = db.pengaturan[0];
  if (!slides.length) return '<section class="hero hero-empty"><div class="wrap hero-inner"><div class="hero-content"><h1>'+e(mosque.name)+'</h1><p>'+e(mosque.intro)+'</p>'+button('/jadwal','Lihat jadwal '+icon('arrow'))+'</div></div></section>';
  return '<section class="hero" data-carousel aria-roledescription="slideshow" aria-label="Sambutan masjid">'+slides.map((slide,i)=>'<div class="slide" data-slide '+(i?'hidden':'')+'>'
    +(mediaVideo(slide.media)?'<video class="hero-media" data-video-src="'+e(assetUrl(slide.media))+'" muted playsinline loop preload="none" '+(i?'data-poster':'poster')+'="'+assetUrl('/assets/ruang-ibadah.jpg')+'" aria-label="'+e(slide.title)+'"></video>':img(slide.media,'','class="hero-media" decoding="async" '+(i?'loading="lazy"':'fetchpriority="high"')))
    +'<div class="wrap hero-inner"><div class="hero-content"><p class="hero-location">'+e(mosque.name)+' <span aria-hidden="true">·</span> '+e(mosque.city)+'</p>'+(i?'<p class="hero-title">':'<h1>')+e(slide.title)+(i?'</p>':'</h1>')+'<p class="hero-summary">'+e(slide.summary)+'</p><div class="hero-actions">'+button('/layanan','Jelajahi layanan')+button('#waktu-salat','Waktu salat','button-glass')+'</div></div></div></div>').join('')
    +(slides.length>1?'<div class="hero-bottom wrap"><div class="dots" aria-label="Pilih slide">'+slides.map((_,i)=>'<button type="button" data-dot="'+i+'" aria-label="Slide '+(i+1)+'" aria-pressed="'+(i===0)+'"></button>').join('')+'</div></div>':'')+'</section>';
}

function prayer(db) {
  const s = db.pengaturan[0];
  const today = dayKey(s.zone);
  const times = prayerTimes(today,s,db.salat.find(row=>row.date===today));
  const localized = new Intl.DateTimeFormat('id-ID',{dateStyle:'full',timeZone:s.zone}).format(new Date());
  return '<section id="waktu-salat" class="prayer paper" data-prayer data-date="'+today+'" data-zone="'+e(s.zone)+'"><div class="prayer-head"><div class="section-mark">'+icon('clock')+'</div><div><h2>Waktu salat</h2><p data-prayer-date>'+e(localized)+'</p></div></div><div class="prayer-times">'
    +labels.map(([key,title,glyph])=>'<div data-slot="'+key+'">'+icon(glyph)+'<span>'+title+'</span><strong>'+e(times[key])+'</strong></div>').join('')+'</div><div class="prayer-foot"><span>'+icon('pin')+' '+e(s.city)+' · '+localTime(s)+'</span><a href="/jadwal-salat">Jadwal lengkap '+icon('arrow')+'</a></div></section>';
}

function card(kind,row) {
  const photo = row.media || row.photos?.[0];
  const fallback = {galeri:'camera',mimbar:'book',agenda:'calendar',layanan:'users',pimpinan:'users',imam:'mosque'}[kind] || 'book';
  return '<article class="card"><a href="'+cardUrl(kind,row)+'">'+(photo?img(photo,row.title,'class="card-image" loading="lazy"'):'<div class="card-symbol section-mark">'+icon(fallback)+'</div>')+'<div class="card-text">'+(row.date?'<span class="meta">'+e(dateText(row.date))+(row.time?' · '+e(row.time):'')+'</span>':'')+'<h3>'+e(row.title)+'</h3>'+(row.role||row.summary?'<p>'+e(row.role || row.summary)+'</p>':'')+'<span class="link-label">'+(kind==='mimbar'?'Baca naskah':kind==='galeri'?'Lihat album':'Selengkapnya')+' '+icon('arrow')+'</span></div></a></article>';
}
const grid = (kind,rows,missing='Belum ada konten untuk ditampilkan.') => rows.length ? '<div class="cards">'+rows.map(row=>card(kind,row)).join('')+'</div>' : empty(missing);
const heading = (title,intro,href,label) => '<div class="section-heading"><div><h2>'+title+'</h2>'+(intro?'<p>'+intro+'</p>':'')+'</div>'+(href?button(href,label+' '+icon('arrow'),'button-outline'):'')+'</div>';

function serviceCards(rows) {
  if (!rows.length) return empty('Belum ada layanan yang diterbitkan.');
  return '<div class="service-grid">'+rows.map(row=>'<a class="service-card paper" href="'+cardUrl('layanan',row)+'"><span class="section-mark">'+icon(featuredServices[row.id]||'users')+'</span><h3>'+e(row.title)+'</h3><p>'+e(row.summary)+'</p><span class="link-label">Lihat layanan</span></a>').join('')+'</div>';
}
function requestForm(row,services) {
  const contact=!row;
  const reserve=['reservasi','kunjungan'].includes(row?.id);
  return '<form class="paper request" action="/permohonan/'+(contact?'kontak':e(row.id))+'" method="post"><h2>'+(contact?'Kirim pesan':'Ajukan permohonan')+'</h2>'
    +'<div class="request-fields"><label>Nama lengkap<input name="name" required maxlength="100" autocomplete="name"></label><label>Email atau nomor WhatsApp<input name="contact" required maxlength="120"></label>'
    +(contact?'<label class="wide">Subjek<select name="subject"><option value="umum">Pertanyaan umum</option>'+services.filter(item=>item.form).map(item=>'<option value="'+e(item.id)+'">'+e(item.title)+'</option>').join('')+'</select></label>':'')
    +(reserve?'<label>Tanggal rencana<input name="date" type="date" required></label><label>Perkiraan jumlah peserta<input name="participants" type="number" min="1" max="9999" required></label>':'')
    +'<label class="wide">Pesan<textarea name="message" required maxlength="1800" rows="4"></textarea></label></div><small>Nama, kontak, dan pesan disimpan untuk tindak lanjut oleh pengurus.</small><button class="button">Kirim '+(contact?'pesan':'permohonan')+'</button></form>';
}
const receiptNotice = code => code?'<p class="notice" role="status">Permohonan diterima. Nomor referensi <strong>'+e(code)+'</strong>. Pengurus menindaklanjuti melalui kontak yang Anda berikan.</p>':'';
export function home(db,receipt='') {
  const s=db.pengaturan[0];
  const today=dayKey(s.zone);
  const featured=Object.keys(featuredServices).map(id=>db.layanan.find(row=>row.id===id)).filter(Boolean);
  const clips=db.slide.filter(slide=>mediaVideo(slide.media)).sort(ordered);
  const articles=db.keislaman.filter(row=>!row.imamSeries).sort(recent);
  const imamArticles=db.keislaman.filter(row=>row.imamSeries).sort(recent);
  const partners=[...db.mitra].sort(ordered);
  return carousel(db)+'<div class="wrap home">'
    +'<section class="home-section" id="layanan">'+heading('Layanan jamaah','Ajukan kebutuhan Anda kepada pengurus masjid.','/layanan','Semua layanan')+serviceCards(featured.length?featured:db.layanan.slice(0,6))+'</section>'
    +(clips.length?'<section class="home-section">'+heading('Video masjid','')+'<div class="video-grid">'+clips.slice(0,4).map(clip=>'<a class="video-card paper" href="'+e(assetUrl(clip.media))+'">'+img('/assets/ruang-ibadah.jpg','Ruang ibadah','loading="lazy"')+'<div><h3>'+e(clip.title)+'</h3><span class="link-label">Tonton video</span></div></a>').join('')+'</div></section>':'')
    +'<section class="home-section">'+heading('Kabar masjid','',base.berita,'Semua berita')+grid('berita',[...db.berita].sort(recent).slice(0,3))+'</section>'
    +'<section class="home-section">'+heading('Artikel pilihan','',base.keislaman,'Semua artikel')+grid('keislaman',articles.slice(0,3))+'</section>'
    +(imamArticles.length?'<section class="home-section">'+heading('Tulisan imam','',base.keislaman+'?seri=imam','Semua tulisan')+grid('keislaman',imamArticles.slice(0,3))+'</section>':'')
    +'<section class="home-section">'+heading('Arsip mimbar Jumat','','/mimbar','Semua khutbah')+grid('mimbar',[...db.mimbar].sort(recent).slice(0,3))+'</section>'
    +'<section class="home-section">'+heading('Jadwal kajian & petugas','Agenda pada tanggal setempat.','/jadwal','Semua agenda')+agendaRows(db.agenda.filter(item=>item.date===today),'Belum ada agenda yang diterbitkan untuk hari ini.',s)+prayer(db)+'</section>'
    +(partners.length?'<section class="home-section">'+heading('Mitra masjid','')+'<div class="partner-grid">'+partners.map(row=>'<div class="paper partner">'+img(row.media,'Logo '+row.title,'loading="lazy"')+(row.link?'<a href="'+e(row.link)+'">'+e(row.title)+'</a>':'<strong>'+e(row.title)+'</strong>')+(row.summary?'<p>'+e(row.summary)+'</p>':'')+'</div>').join('')+'</div></section>':'')
    +'<section class="home-section" id="hubungi">'+heading('Hubungi pengurus','Gunakan formulir untuk pertanyaan umum atau permohonan layanan.')+receiptNotice(receipt)
    +'<div class="contact-grid"><div class="contact-info paper"><h3>'+e(s.name)+'</h3><p>'+e(s.address)+'</p>'+(s.hours?'<p>'+e(s.hours)+'</p>':'')+(s.email?'<p><a href="mailto:'+e(s.email)+'">'+e(s.email)+'</a></p>':'')+(s.phone?'<p>'+e(s.phone)+'</p>':'')+'</div>'+requestForm(null,db.layanan)+'</div></section></div>';
}

const page = (title,intro,content) => '<div class="page-head"><div class="wrap"><a href="/">Beranda</a><span aria-hidden="true"> / </span><h1>'+e(title)+'</h1>'+(intro?'<p>'+e(intro)+'</p>':'')+'</div></div><div class="wrap page-body">'+content+'</div>';
function filter(url,q,date,type) {
  return '<form class="filter paper" action="'+url+'"><label>Kata kunci<input name="q" value="'+e(q)+'" placeholder="Cari judul atau topik"></label>'
    +(type?'<label>'+(type==='month'?'Bulan':'Tanggal')+'<input type="'+type+'" name="date" value="'+e(date)+'"></label>':'')+'<button class="button">'+icon('search')+' Cari</button>'+((q||date)?'<a href="'+url+'">Hapus filter</a>':'')+'</form>';
}
function agendaRows(rows,missing,s) {
  if (!rows.length) return empty(missing);
  return '<div class="agenda-list">'+[...rows].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(item=>'<article class="paper agenda-row"><div><span class="meta">'+e(dateText(item.date))+(item.time?' · '+e(item.time)+' '+localTime(s):'')+'</span><h3>'+e(item.title)+'</h3>'+(item.place?'<p>'+icon('pin')+' '+e(item.place)+'</p>':'')+'</div><dl>'+[['speaker','Pengisi kajian'],['imam','Imam'],['muadzin','Muadzin']].filter(([key])=>item[key]).map(([key,label])=>'<div><dt>'+label+'</dt><dd>'+e(item[key])+'</dd></div>').join('')+'</dl>'+(item.summary?'<p>'+e(item.summary)+'</p>':'')+'</article>').join('')+'</div>';
}
export function listing(kind,db,query) {
  const [title,intro] = desc[kind];
  const q = (query.get('q') || '').trim().slice(0,150);
  const date = query.get('date') || '';
  const type = {mimbar:'month',galeri:'month',ramadan:'month',agenda:'date'}[kind];
  const imamSeries = kind==='keislaman' && query.get('seri')==='imam';
  const found = db[kind].filter(row=>(!imamSeries||row.imamSeries) && (!date || row.date?.startsWith(date)) && (!q || [row.title,row.summary,row.author,row.speaker,row.imam,row.muadzin,row.role,row.body].filter(Boolean).join(' ').toLowerCase().includes(q.toLowerCase()))).sort(['pimpinan','imam'].includes(kind)?ordered:recent);
  let result = grid(kind,found,(date||q)?'Tidak ada hasil yang cocok dengan filter.':undefined);
  if (kind==='agenda') result=agendaRows(found,'Belum ada agenda yang cocok.',db.pengaturan[0]);
  if (kind==='galeri'&&found.length) {
    const format = new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric',timeZone:'UTC'});
    result = Object.entries(Object.groupBy(found,row=>row.date?.slice(0,7)||'')).map(([month,rows])=>{
      const heading = month?format.format(new Date(month+'-01T12:00:00Z')):'Album tanpa tanggal';
      return '<section class="album-group"><h2>'+e(heading)+'</h2>'+grid(kind,rows)+'</section>';
    }).join('');
  }
  if (kind==='layanan') result=serviceCards(found);
  const pageTitle=imamSeries?'Tulisan imam':title;
  return [pageTitle,page(pageTitle,intro,(imamSeries?'':filter(base[kind],q,date,type))+result)];
}
export function detail(kind,row,notice) {
  const [title] = desc[kind] || [];
  const back = title?'<a class="back" href="'+base[kind]+'">← '+title+'</a>':'';
  const gallery = row.photos?.length?'<div class="gallery">'+row.photos.map((src,i)=>'<a href="'+e(src)+'" data-photo aria-label="Perbesar foto '+(i+1)+'">'+img(src,row.title+' — foto '+(i+1),'loading="lazy"')+'</a>').join('')+'</div><dialog id="photo"><button class="icon-button" aria-label="Tutup foto">×</button><img alt=""></dialog>':'';
  const form = kind==='layanan' && row.form ? requestForm(row) : '';
  return [row.title,page(row.title,row.summary,back+'<article class="article">'
    +img(row.media,row.title,'class="article-cover"')+(row.date||row.author?'<div class="meta">'+e([dateText(row.date),row.author].filter(Boolean).join(' · '))+'</div>':'')+textBody(row.body)+gallery
    +(row.file?button(e(row.file),'Unduh naskah PDF '+icon('arrow'),'button-outline'):'')
    +(row.link?button('/layanan/'+e(row.id)+'/tujuan','Buka situs layanan','button-outline'):'')
    +receiptNotice(notice)+form+'</article>')];
}
export function donation(s) {
  return ['Donasi',page('Donasi','Dukung kegiatan ibadah, pendidikan, dan pelayanan jamaah.',
    '<section class="paper donation"><span class="section-mark">'+icon('heart')+'</span><h2>Donasi melalui QRIS</h2>'
    +(s.qris && s.recipient?img(s.qris,'QRIS donasi '+s.name,'class="qris"')+'<p>Penerima: <strong>'+e(s.recipient)+'</strong></p><p>Pindai QRIS dengan aplikasi bank atau dompet digital. Cocokkan nama penerima sebelum membayar.</p>':empty('Kode QRIS resmi belum tersedia.'))+'</section>')];
}
export function schedule(db,query) {
  const s = db.pengaturan[0];
  const today = dayKey(s.zone);
  const requested = query.get('month');
  const month = /^(20\d\d)-(0[1-9]|1[0-2])$/.test(requested || '')?requested:today.slice(0,7);
  const [year,m] = month.split('-').map(Number);
  const count = new Date(Date.UTC(year,m,0)).getUTCDate();
  const rows = Array.from({length:count},(_,i)=>{
    const date = month+'-'+String(i+1).padStart(2,'0');
    const times = prayerTimes(date,s,db.salat.find(row=>row.date===date));
    return '<tr'+(date===today?' class="today"':'')+'><th scope="row">'+e(dateText(date))+'</th>'+labels.map(([key])=>'<td>'+e(times[key])+'</td>').join('')+'</tr>';
  });
  return ['Jadwal salat',page('Jadwal salat',s.city+' · '+localTime(s),prayer(db)
    +'<form class="filter paper"><label>Bulan<input type="month" name="month" value="'+month+'" required></label><button class="button">Tampilkan</button></form>'
    +'<p class="meta">Jadwal tabel berasal dari perkiraan hisab setempat atau penyesuaian pengurus pada tanggal terkait.</p><div class="table-scroll paper"><table><caption>Jadwal bulanan · '+localTime(s)+'</caption><thead><tr><th scope="col">Tanggal</th>'+labels.map(([,label])=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'
    +(s.official?'<section class="official"><h2>Jadwal resmi Kementerian Agama</h2><iframe src="https://sihat.kemenag.go.id/widget/jadwal?wilayah='+e(s.official)+'" title="Jadwal salat SIHAT Kementerian Agama" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe><a href="https://sihat.kemenag.go.id/widget/jadwal?wilayah='+e(s.official)+'">Buka jadwal resmi SIHAT</a></section>':''))];
}
export const missingPage = () => ['Halaman tidak ditemukan',page('Halaman tidak ditemukan','Periksa alamat halaman atau kembali ke beranda.',button('/','Kembali ke beranda'))];

const adminGroups = [
  ['Konten','book',['slide','berita','keislaman','mimbar','galeri','ramadan']],
  ['Ibadah & layanan','calendar',['agenda','salat','layanan','inbox']],
  ['Profil masjid','mosque',['pengaturan','profil','pimpinan','imam','mitra']],
  ['Akses','users',['pengguna','akun']],
];
const adminName = key => adminModules[key] || ({pengguna:'Akun pengurus',akun:'Kata sandi saya'})[key];
function adminLink(key,label,active,glyph) {
  return '<a href="/admin'+(key?'/'+key:'')+'"'+(active===key?' aria-current="page"':'')+'>'+(glyph?icon(glyph):'')+e(label)+'</a>';
}
function adminLayout(title,body,user,active='') {
  const navigation = user?'<nav id="pengelolaan" aria-label="Pengelolaan">'+adminLink('','Ringkasan',active,'mosque')
    +adminGroups.map(([group,glyph,keys])=>{
      const items=keys.filter(key=>key==='akun'||(key==='pengguna'?user.primary:canManage(user,key)));
      return items.length?'<div class="admin-nav-group"><div>'+icon(glyph)+' '+group+'</div>'+items.map(key=>adminLink(key,adminName(key),active)).join('')+'</div>':'';
    }).join('')+'</nav>':'';
  return '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title)+' | Panel pengurus</title><link rel="stylesheet" href="/site.css?v=3"><script src="/site.js?v=3" defer></script></head><body class="admin"><a class="skip" href="#utama">Ke konten utama</a><header class="admin-head"><div class="admin-head-start">'
    +(user?'<button type="button" class="icon-button admin-menu-toggle" data-admin-menu aria-controls="admin-sidebar" aria-expanded="false" aria-label="Buka menu pengurus">'+icon('menu')+'</button>':'')
    +'<a class="admin-brand" href="/admin"><span class="brand-icon">'+icon('mosque')+'</span><strong>Panel pengurus</strong></a></div><a class="admin-site" href="/">Lihat situs '+icon('arrow')+'</a></header>'
    +(user?'<div class="admin-shell"><aside id="admin-sidebar"><div class="admin-session"><span class="section-mark">'+icon('users')+'</span><div><strong>'+e(user.username)+'</strong><small>'+(user.primary?'Admin utama':'Pengurus')+'</small></div></div>'+navigation+'<form method="post" action="/admin/keluar"><button class="button button-outline">Keluar</button></form></aside><main id="utama" tabindex="-1"><div class="admin-content">'+body+'</div></main></div>':'<main id="utama" class="login paper">'+body+'</main>')+'</body></html>';
}
const noticeBox = value => value?'<p class="notice" role="status">'+e(value)+'</p>':'';
export function login(message,setup,hosted) {
  const title = setup?'Buat akun pengurus':'Masuk sebagai pengurus';
  return adminLayout(title,'<h1>'+title+'</h1>'+noticeBox(message)+'<form method="post" action="/admin/masuk"><label>Nama pengguna<input name="username" required autocomplete="username" maxlength="40"></label><label>Kata sandi<input name="password" type="password" required '+(setup?'minlength="12"':'')+' maxlength="128" autocomplete="'+(setup?'new-password':'current-password')+'"></label>'+(setup&&hosted?'<label>Kode penyiapan server<input name="bootstrap" type="password" required maxlength="128" autocomplete="off"></label>':'')+(setup?'<p class="meta">Gunakan setidaknya 12 karakter.</p>':'')+'<button class="button">'+(setup?'Buat akun dan masuk':'Masuk')+'</button></form>');
}
export function adminHome(user,newCount) {
  const active=Object.keys(adminModules).filter(key=>canManage(user,key));
  const notes={pengaturan:'Identitas, lokasi dan QRIS',inbox:newCount+' permohonan baru'};
  const tiles=active.map(key=>'<a class="paper" href="/admin/'+key+'"><span class="section-mark">'
    +icon(adminGroups.find(([, ,keys])=>keys.includes(key))[1])+'</span><strong>'+e(adminModules[key])+'</strong>'
    +(notes[key]?'<small>'+e(notes[key])+'</small>':'')+icon('right')+'</a>');
  return adminLayout('Ringkasan','<div class="admin-intro"><div><h1>Ringkasan pengelolaan</h1><p>Pilih bagian yang ingin Anda perbarui.</p></div>'+
    (user.primary?button('/admin/pengguna',icon('users')+' Kelola akun','button-outline'):'')+'</div>'+
    (tiles.length?'<div class="admin-tiles">'+tiles.join('')+'</div>':empty('Admin utama belum memberikan akses pengelolaan untuk akun ini.')),user);
}
export function adminDenied(user) {
  return adminLayout('Akses dibatasi','<h1>Akses dibatasi</h1><p class="notice">Akun Anda tidak memiliki izin untuk tindakan ini. Hubungi admin utama jika perlu akses.</p>'+button('/admin','Kembali ke ringkasan','button-outline'),user);
}
export const account = (user,message) => adminLayout('Kata sandi saya','<h1>Kata sandi saya</h1>'+noticeBox(message)+'<form class="paper admin-form account-form" method="post" action="/admin/akun"><label>Kata sandi saat ini<input name="old" type="password" autocomplete="current-password" required maxlength="128"></label><label>Kata sandi baru<input name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="128"></label><button class="button">Ubah kata sandi</button></form>',user,'akun');
export function adminUsers(user,rows,message) {
  return adminLayout('Akun pengurus','<div class="admin-intro"><div><h1>Akun pengurus</h1><p>Atur bagian yang dapat dikelola setiap pengurus.</p></div>'+button('/admin/pengguna/baru','Tambah akun '+icon('arrow'))+'</div>'+noticeBox(message)
    +'<div class="admin-list paper staff-list"><div><strong>'+e(user.username)+'</strong><span class="badge">Admin utama</span></div>'
    +rows.map(row=>'<a href="/admin/pengguna/'+e(row.id)+'"><strong>'+e(row.username)+'</strong><span><small class="badge">'+(row.disabled?'Nonaktif':(row.manage?.length||0)+' bagian')+'</small> '+icon('right')+'</span></a>').join('')+'</div>',user,'pengguna');
}
export function adminUser(user,row,message) {
  const title=row.id?'Ubah akses pengurus':'Tambah pengurus';
  return adminLayout(title,'<div class="admin-intro"><div><h1>'+title+'</h1><p>Kelola memberi izin membuka, menambah, dan mengubah data. Beri izin hapus hanya jika diperlukan.</p></div></div>'+noticeBox(message)
    +'<form class="paper admin-form" method="post" action="/admin/pengguna/'+e(row.id||'baru')+'"><div class="account-fields"><label>Nama pengguna<input name="username" value="'+e(row.username)+'" maxlength="40" required autocomplete="off"></label><label>'+(row.id?'Kata sandi baru (opsional)':'Kata sandi')+'<input name="password" type="password" minlength="12" maxlength="128" '+(row.id?'':'required')+' autocomplete="new-password"></label></div>'
    +(row.id?'<label class="check"><input type="checkbox" name="disabled" '+(row.disabled?'checked':'')+'> Nonaktifkan akun</label>':'')
    +adminGroups.filter(([group])=>group!=='Akses').map(([name,,keys])=>'<fieldset class="permission-group"><legend>'+name+'</legend><div class="permission-header" aria-hidden="true"><span>Bagian</span><span>Kelola</span><span>Hapus</span></div>'+keys.map(key=>'<div class="permission-row"><span>'+e(adminName(key))+'</span><input type="checkbox" aria-label="Kelola '+e(adminName(key))+'" name="manage_'+key+'" '+(row.manage?.includes(key)?'checked':'')+'>'+(canDelete(user,key)?'<input type="checkbox" aria-label="Hapus '+e(adminName(key))+'" name="remove_'+key+'" '+(row.remove?.includes(key)?'checked':'')+'>':'<span></span>')+'</div>').join('')+'</fieldset>').join('')
    +'<div class="actions"><button class="button">Simpan akun</button>'+button('/admin/pengguna','Kembali','button-outline')+'</div></form>',user,'pengguna');
}
export function adminList(user,kind,db,message) {
  const title = sections[kind][0];
  const list = db[kind];
  const content = '<div class="admin-list paper">'+list.map(row=>'<a href="/admin/'+kind+'/'+row.id+'"><strong>'+e(row.title||row.name||row.date)+'</strong><span>'+e(dateText(row.date))+' '+icon('right')+'</span></a>').join('')+'</div>';
  return adminLayout(title,'<div class="admin-intro"><div><h1>'+title+'</h1><p>'+list.length+' entri</p></div>'+(kind==='profil'?'':button('/admin/'+kind+'/baru','Tambah '+icon('arrow')) )+'</div>'+noticeBox(message)+(list.length?content:empty('Belum ada data.')),user,kind);
}

const serviceDate = value => dateText(value.slice(0,10))+' · '+value.slice(11,16)+' UTC';
const statusOptions = status => Object.entries(requestStatuses).map(([key,label])=>'<option value="'+key+'" '+(status===key?'selected':'')+'>'+label+'</option>').join('');
export function adminInbox(user,result,filters,referrals) {
  const pageLink = page=>'/admin/inbox?'+e(new URLSearchParams({q:filters.query,status:filters.status,layanan:filters.service,halaman:page}).toString());
  return adminLayout('Permohonan masuk','<div class="admin-intro"><div><h1>Permohonan masuk</h1><p>'+result.total+' permohonan sesuai filter</p></div></div>'
    +'<form class="paper filter"><label>Cari nama, kontak atau referensi<input name="q" value="'+e(filters.query)+'" maxlength="100"></label><label>Status<select name="status"><option value="">Semua status</option>'+statusOptions(filters.status)+'</select></label><label>Layanan<select name="layanan"><option value="">Semua layanan</option>'+result.types.map(row=>'<option value="'+e(row.service_id)+'" '+(filters.service===row.service_id?'selected':'')+'>'+e(row.title)+'</option>').join('')+'</select></label><button class="button">Terapkan</button></form>'
    +(result.rows.length?'<div class="admin-list paper">'+result.rows.map(row=>'<a href="/admin/inbox/'+e(row.id)+'"><div><strong>'+e(row.service_title)+'</strong><small class="meta">'+e(requestReference(row.id))+' · '+e(row.name)+' · '+e(serviceDate(row.created_at))+'</small></div><span class="badge">'+e(requestStatuses[row.status])+'</span></a>').join('')+'</div>':empty('Belum ada permohonan yang cocok.'))
    +(result.pages>1?'<nav class="list-pagination" aria-label="Halaman permohonan">'+(result.current>1?button(pageLink(result.current-1),'Sebelumnya','button-outline'):'')+'<span>Halaman '+result.current+' dari '+result.pages+'</span>'+(result.current<result.pages?button(pageLink(result.current+1),'Berikutnya','button-outline'):'')+'</nav>':'')
    +'<section class="admin-referrals"><h2>Tautan layanan yang dibuka</h2><p class="meta">Angka menunjukkan pembukaan tautan keluar dari portal.</p>'
    +(referrals.length?'<div class="paper admin-list">'+referrals.map(row=>'<div class="referral-row"><div><strong>'+e(row.service_title)+'</strong><small class="meta">'+e(row.target)+'</small></div><span class="badge">'+row.visits+' kali</span></div>').join('')+'</div>':empty('Belum ada pembukaan tautan keluar.'))+'</section>',user,'inbox');
}
export function adminRequest(user,row,history,message) {
  return adminLayout(row.service_title,'<a class="back" href="/admin/inbox">← Permohonan masuk</a><div class="admin-intro"><div><h1>'+e(row.service_title)+'</h1><p>'+e(requestReference(row.id))+' · '+e(serviceDate(row.created_at))+'</p></div><span class="badge">'+e(requestStatuses[row.status])+'</span></div>'+noticeBox(message)
    +'<article class="paper request-detail"><dl><div><dt>Nama</dt><dd>'+e(row.name)+'</dd></div><div><dt>Kontak</dt><dd>'+e(row.contact)+'</dd></div>'
    +(row.requested_date?'<div><dt>Tanggal rencana</dt><dd>'+e(dateText(row.requested_date))+'</dd></div>':'')
    +(row.participants?'<div><dt>Jumlah peserta</dt><dd>'+row.participants+'</dd></div>':'')+'</dl><h2>Pesan jamaah</h2>'+textBody(row.message)+'</article>'
    +'<form class="paper admin-form request-action" method="post" action="/admin/inbox/'+e(row.id)+'"><label>Status<select name="status">'+statusOptions(row.status)+'</select></label><label>Catatan internal<textarea name="note" maxlength="1000" rows="3"></textarea></label><button class="button">Simpan tindak lanjut</button></form>'
    +'<section class="admin-referrals"><h2>Riwayat tindak lanjut</h2><ol class="paper request-history">'+history.map(item=>'<li><strong>'+e(requestStatuses[item.status])+'</strong><p class="meta">'+e(item.actor)+' · '+e(serviceDate(item.created_at))+'</p>'+textBody(item.note)+'</li>').join('')+'</ol></section>',user,'inbox');
}
function adminField(key,label,type,row,kind) {
  const value = row[key];
  const required = ['title','name','city','latitude','longitude','zone'].includes(key)||(key==='date'&&['agenda','salat'].includes(kind))||['subuh','terbit','zuhur','asar','magrib','isya'].includes(key);
  const baseAttr = 'name="'+key+'"'+(required?' required':'');
  if (type==='zone') return '<label>'+label+'<select '+baseAttr+'>'+Object.entries(zones).map(([id,[name]])=>'<option value="'+id+'"'+(value===id?' selected':'')+'>'+name+' · '+id+'</option>').join('')+'</select></label>';
  if (type==='long') return '<label>'+label+'<textarea '+baseAttr+' rows="5" maxlength="16000">'+e(value)+'</textarea></label>';
  if (type==='check') return '<label class="check"><input type="checkbox" name="'+key+'" value="1" '+(value?'checked':'')+'> '+label+'</label>';
  if (['image','images','media','pdf'].includes(type)) {
    const accept = type==='pdf'?'application/pdf':'image/jpeg,image/png,image/webp'+(type==='media'?',video/mp4,video/webm':'');
    const sources = Array.isArray(value)?value:value?[value]:[];
    const hint = {pdf:'PDF maksimal 15 MB.',media:'Gambar maksimal 8 MB atau video maksimal 80 MB.'}[type] || 'JPEG, PNG, atau WebP maksimal 8 MB per gambar.';
    const pickText={pdf:'Pilih PDF',media:'Pilih foto atau video',images:'Pilih foto album'}[type] || 'Pilih gambar';
    return '<fieldset class="upload" data-upload="'+type+'" data-section="'+kind+'"><legend>'+label+'</legend><input type="hidden" '+baseAttr+' value="'+e(sources.join('\n'))+'" data-upload-value><label class="file-label button button-outline">'+pickText+'<input class="file-input" type="file" accept="'+accept+'" aria-label="'+label+'" '+(type==='images'?'multiple':'')+' data-upload-file></label><p class="meta" data-upload-status aria-live="polite">'+hint+'</p><div data-upload-preview>'+sources.map(src=>'<a href="'+e(src)+'" target="_blank" rel="noopener">'+(mediaVideo(src)||type==='pdf'?e(src.split('/').at(-1)):img(src,'Pratinjau '+label))+'</a>').join(' ')+'</div><button type="button" class="button button-outline" data-clear-media '+(sources.length?'':'hidden')+'>Kosongkan media</button></fieldset>';
  }
  return '<label>'+label+'<input '+baseAttr+' type="'+(type||'text')+'" value="'+e(value)+'" '+(type==='number'?'step="'+(key==='order'?'1':'any')+'"':'maxlength="500"')+'></label>';
}
export function adminEdit(user,kind,row,message) {
  const [label,fields] = sections[kind];
  const id = row.id || 'baru';
  return adminLayout(label,'<div class="admin-intro"><div><h1>'+label+'</h1>'+(row.title?'<p>'+e(row.title)+'</p>':'')+'</div></div>'+noticeBox(message)+'<form class="paper admin-form admin-edit" method="post" action="/admin/'+kind+'/'+id+'">'+fields.map(([key,name,type])=>'<div'+(['long','image','images','media','pdf'].includes(type)?' class="wide"':'')+'>'+adminField(key,name,type,row,kind)+'</div>').join('')+'<div class="actions wide"><button class="button">Simpan perubahan</button>'+(kind!=='pengaturan'?button('/admin/'+kind,'Kembali','button-outline'):'')+'</div></form>'
   +(row.id && canDelete(user,kind)?'<form class="delete-form" method="post" action="/admin/'+kind+'/'+id+'/hapus"><button class="button danger">Hapus data</button></form>':''),user,kind);
}
export { base };
