import http from 'node:http';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { createReadStream, mkdirSync, statSync } from 'node:fs';
import { writeFile, unlink } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { adminModules, canDelete, canManage, dayKey, demoSeed, labels, partnership, prayerTimes, sections, seed, zones } from './data-model.mjs';
import { requestReference, requestStatuses, serviceStore } from './service-store.mjs';
import * as views from './views.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const dataPath = process.env.MASJID_DATA_DIR || join(root,'data');
const uploadDir = join(dataPath,'uploads');
mkdirSync(uploadDir,{recursive:true});
const store = new DatabaseSync(join(dataPath,'masjid.sqlite'));
store.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS portal (id INTEGER PRIMARY KEY, content TEXT NOT NULL);');
const demo=process.env.MASJID_DEMO==='1' && !process.env.MASJID_PUBLIC_ORIGIN;
store.prepare('INSERT OR IGNORE INTO portal VALUES (1, ?)').run(JSON.stringify(demo?demoSeed():seed));
const read = store.prepare('SELECT content FROM portal WHERE id=1');
const update = store.prepare('UPDATE portal SET content=? WHERE id=1');
const get = () => JSON.parse(read.get().content);
function change(edit) {
  store.exec('BEGIN IMMEDIATE');
  try {
    const db = get();
    edit(db);
    update.run(JSON.stringify(db));
    store.exec('COMMIT');
  } catch (error) {
    store.exec('ROLLBACK');
    throw error;
  }
}

const records=serviceStore(store);
const savedPortal=get();
if (savedPortal.inbox !== undefined || !savedPortal.mitra) change(db=>{
  records.migrate(db.inbox || [],db.layanan);
  delete db.inbox;
  if (!db.mitra) {
    db.mitra=[];
    if (!db.layanan.some(row=>row.id===partnership.id)) db.layanan.push(partnership);
  }
});
const host = process.env.MASJID_BIND_HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const publicOrigin = process.env.MASJID_PUBLIC_ORIGIN ? new URL(process.env.MASJID_PUBLIC_ORIGIN) : null;
if (publicOrigin && (publicOrigin.protocol!=='https:' || publicOrigin.origin!==process.env.MASJID_PUBLIC_ORIGIN)) {
  throw new Error('MASJID_PUBLIC_ORIGIN harus berupa origin HTTPS tanpa garis miring terakhir.');
}
const bootstrapToken=process.env.MASJID_BOOTSTRAP_TOKEN || '';
if (publicOrigin && !get().account && bootstrapToken.length<24) throw new Error('Isi MASJID_BOOTSTRAP_TOKEN (minimal 24 karakter) sebelum menyiapkan admin utama.');
const localHosts=new Set(['localhost:'+port,'127.0.0.1:'+port]);
const sessions = new Map();
const throttles = new Map();
const lifetime = 8*60*60*1000;
const extensions = {
  '.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg',
  '.png':'image/png','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm','.pdf':'application/pdf',
};
const uploadTypes = {
  'image/jpeg':['.jpg',8, b=>b[0]===255&&b[1]===216&&b[2]===255],
  'image/png':['.png',8,b=>b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))],
  'image/webp':['.webp',8,b=>b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'],
  'video/mp4':['.mp4',80,b=>b.toString('ascii',4,8)==='ftyp'],
  'video/webm':['.webm',80,b=>b.subarray(0,4).equals(Buffer.from([26,69,223,163]))],
  'application/pdf':['.pdf',15,b=>b.toString('ascii',0,5)==='%PDF-'],
};
const allowedMedia = {image:['.jpg','.png','.webp'],pdf:['.pdf'],media:['.jpg','.png','.webp','.mp4','.webm']};
const datetime = /^20\d{2}-\d{2}-\d{2}$/;
const validDate = value => datetime.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
const validTime = value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const assetName = /^[\w-]+\.(?:jpg|png|webp|mp4|webm|pdf)$/;
const uploadName = /^[0-9a-f-]{36}\.(?:jpg|png|webp|mp4|webm|pdf)$/;
const error = (status,message) => Object.assign(new Error(message),{status});

function html(res,content,status=200) {
  res.writeHead(status,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(content);
}
function json(res,value,status=200) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(value));
}
function redirect(res,target) {
  res.writeHead(303,{Location:target,'Cache-Control':'no-store'});
  res.end();
}
function messageUrl(path,value) {
  return path+'?pesan='+encodeURIComponent(value);
}
function limit(key,count,window) {
  const now = Date.now();
  const entry = throttles.get(key);
  if (!entry || entry.expires<=now) {
    throttles.set(key,{hits:1,expires:now+window});
    return;
  }
  if (entry.hits>=count) throw error(429,'Terlalu banyak percobaan. Coba lagi nanti.');
  entry.hits++;
}
setInterval(()=>{
  const now = Date.now();
  for (const [key,value] of sessions) if (value.expires<=now) sessions.delete(key);
  for (const [key,value] of throttles) if (value.expires<=now) throttles.delete(key);
},60000).unref();

function body(req,max) {
  if (Number(req.headers['content-length'])>max) {
    req.resume();
    throw error(413,'Ukuran kiriman melebihi batas.');
  }
  return new Promise((resolve,reject)=>{
    let size=0, exceeded=false;
    const chunks=[];
    req.on('data',chunk=>{
      if (exceeded) return;
      size+=chunk.length;
      if (size>max) {
        exceeded=true;
        chunks.length=0;
        reject(error(413,'Ukuran kiriman melebihi batas.'));
      } else chunks.push(chunk);
    });
    req.once('end',()=>{ if (!exceeded) resolve(Buffer.concat(chunks)); });
    req.once('error',reject);
  });
}
async function fields(req) {
  if (!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) throw error(415,'Format formulir tidak didukung.');
  return new URLSearchParams((await body(req,128*1024)).toString('utf8'));
}
const sessionId = req => /(?:^|;\s*)masjid_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
const cookieSecurity = publicOrigin ? '; Secure' : '';
const primaryAccount = db => db.account && {...db.account,id:'utama',primary:true};
const staff = db => db.staff || [];
function sessionUser(req,db) {
  const session=sessions.get(sessionId(req));
  if (!session || session.expires<=Date.now()) return null;
  if (session.userId==='utama') return primaryAccount(db);
  return staff(db).find(user=>user.id===session.userId && !user.disabled);
}
function revokeSessions(userId) {
  for (const [token,session] of sessions) if (session.userId===userId) sessions.delete(token);
}
function loginSession(req,res,userId) {
  sessions.delete(sessionId(req));
  const token = randomBytes(32).toString('hex');
  sessions.set(token,{userId,expires:Date.now()+lifetime});
  res.setHeader('Set-Cookie','masjid_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+lifetime/1000+cookieSecurity);
}
function encodeAccount(username,password) {
  const salt = randomBytes(16).toString('hex');
  return {username,salt,hash:scryptSync(password,salt,64).toString('hex')};
}
function matches(account,password) {
  return Boolean(account && password.length<=128 && timingSafeEqual(Buffer.from(account.hash,'hex'),scryptSync(password,account.salt,64)));
}
const validUsername = name => /^[a-zA-Z0-9_.-]{3,40}$/.test(name);
const sameUsername = (first,second) => first.toLowerCase()===second.toLowerCase();
const validPassword = value => value.length>=12 && value.length<=128;
function validBootstrap(value) {
  const received=Buffer.from(value);
  const expected=Buffer.from(bootstrapToken);
  return !publicOrigin || (received.length===expected.length && timingSafeEqual(received,expected));
}

async function manageStaff(req,res,db,user,id,post,message) {
  if (!user.primary) throw error(403,'Pengelolaan akses tersedia untuk admin utama.');
  if (!id && !post) return html(res,views.adminUsers(user,staff(db),message));
  const existing=staff(db).find(person=>person.id===id);
  if (!existing && id!=='baru') throw error(404,'Akun tidak ditemukan.');
  if (!post) return html(res,views.adminUser(user,existing || {},message));
  const form=await fields(req);
  const username=(form.get('username')||'').trim();
  const password=form.get('password')||'';
  const manage=Object.keys(adminModules).filter(key=>form.has('manage_'+key));
  const remove=manage.filter(key=>canDelete({primary:true},key) && form.has('remove_'+key));
  const draft={id:existing?.id,username,disabled:form.has('disabled'),manage,remove};
  if (!validUsername(username)) return html(res,views.adminUser(user,draft,'Gunakan 3–40 huruf, angka, titik, garis bawah, atau tanda hubung.'),400);
  if ((!existing || password) && !validPassword(password)) return html(res,views.adminUser(user,draft,'Gunakan kata sandi dengan 12–128 karakter.'),400);
  const savedId=existing?.id || randomUUID();
  try {
    change(value=>{
      if (!sessionUser(req,value)?.primary) throw error(403,'Sesi admin utama telah berakhir.');
      const people=value.staff ??= [];
      if (sameUsername(value.account.username,username) || people.some(person=>person.id!==savedId && sameUsername(person.username,username))) {
        throw error(409,'Nama pengguna sudah dipakai.');
      }
      const index=people.findIndex(person=>person.id===savedId);
      const credentials=password?encodeAccount(username,password):people[index];
      const saved={...credentials,...draft,id:savedId};
      if (index===-1) people.push(saved);
      else people[index]=saved;
    });
  } catch (cause) {
    if (!cause.status) throw cause;
    return html(res,views.adminUser(user,draft,cause.message),cause.status);
  }
  if (password || draft.disabled || existing?.username!==username) revokeSessions(savedId);
  return redirect(res,messageUrl('/admin/pengguna','Akun pengurus disimpan.'));
}

function mediaFile(path) {
  const [scope,name,extra] = path.split('/').slice(1);
  if (extra!==undefined) return null;
  if (scope==='assets' && assetName.test(name || '')) return join(root,'public','assets',name);
  if (scope==='media' && uploadName.test(name || '')) return join(uploadDir,name);
  return null;
}
function serveFile(req,res,path) {
  let size;
  try { size=statSync(path).size; } catch { throw error(404,'Berkas tidak ditemukan.'); }
  const ext = extname(path);
  const headers = {'Content-Type':extensions[ext],'Cache-Control':'public, max-age=3600','Accept-Ranges':'bytes'};
  if (ext==='.pdf') headers['Content-Disposition']='attachment; filename="naskah.pdf"';
  let start=0,end=size-1,status=200;
  if (req.headers.range) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (range && (range[1]||range[2])) {
      start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
      end=range[1]&&range[2]?Math.min(size-1,Number(range[2])):size-1;
    }
    if (!range || (!range[1]&&!range[2]) || start>end || start>=size) {
      res.writeHead(416,{'Content-Range':'bytes */'+size});
      res.end();
      return;
    }
    status=206;
    headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
  }
  headers['Content-Length']=end-start+1;
  res.writeHead(status,headers);
  if (req.method==='HEAD'||size===0) return res.end();
  const stream=createReadStream(path,{start,end});
  stream.on('error',()=>res.destroy());
  res.on('close',()=>stream.destroy());
  stream.pipe(res);
}
function validateMedia(value,mode) {
  const path = mediaFile(value);
  if (!path || !allowedMedia[mode].includes(extname(path))) throw error(400,'Pilih berkas media yang didukung.');
  try { if (!statSync(path).isFile()) throw new Error(); } catch { throw error(400,'Berkas media tidak ditemukan.'); }
  return value;
}
function entry(kind,form,id) {
  const fields = sections[kind][1];
  const row = {id};
  for (const [key,label,type] of fields) {
    const val = (form.get(key)||'').trim();
    if (val.length>(type==='long'?16000:type==='images'?4000:500)) throw error(400,label+' terlalu panjang.');
    if (type==='check') row[key]=val==='1';
    else if (type==='images') {
      row[key]=[...new Set(val.split(/\r?\n/).filter(Boolean))];
      if (row[key].length>20) throw error(400,'Satu album dapat memuat maksimal 20 foto.');
      row[key].forEach(src=>validateMedia(src,'image'));
    } else {
      if (val && allowedMedia[type]) validateMedia(val,type);
      if (val && type==='date' && !validDate(val)) throw error(400,'Tanggal tidak valid.');
      if (val && type==='time' && !validTime(val)) throw error(400,'Jam tidak valid.');
      if (val && type==='url') {
        let url;
        try { url=new URL(val); } catch { throw error(400,'Tautan eksternal tidak valid.'); }
        if (!['http:','https:'].includes(url.protocol) || url.username || url.password) throw error(400,'Gunakan tautan HTTP atau HTTPS tanpa informasi login.');
      }
      if (val && type==='number' && !Number.isFinite(Number(val))) throw error(400,label+' harus berupa angka.');
      row[key]=val;
    }
  }
  if ('title' in row && !row.title) throw error(400,'Judul atau nama wajib diisi.');
  if (kind==='slide' && !row.media) throw error(400,'Unggah foto atau video untuk slide.');
  if (kind==='agenda' && !row.date) throw error(400,'Tanggal agenda wajib diisi.');
  if (kind==='salat' && (!row.date || labels.some(([key])=>!row[key]))) throw error(400,'Isi tanggal dan semua waktu pada jadwal salat.');
  if (kind==='pengaturan') {
    if (!row.name||!row.city||!zones[row.zone]||!row.latitude||!row.longitude||Math.abs(Number(row.latitude))>12||Number(row.longitude)<90||Number(row.longitude)>145) throw error(400,'Isi nama, wilayah, zona waktu Indonesia dan koordinat masjid yang valid.');
    if (row.official&&!/^\d{4,10}$/.test(row.official)) throw error(400,'Kode SIHAT harus berupa 4–10 angka.');
    if (row.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) throw error(400,'Alamat email tidak valid.');
    if (Boolean(row.qris)!==Boolean(row.recipient)) throw error(400,'Isi gambar QRIS dan nama penerima secara bersamaan.');
  }
  return row;
}

async function admin(req,res,url,db) {
  const [, ,kind,id,action,extra] = url.pathname.split('/');
  const post = req.method==='POST';
  const message = (url.searchParams.get('pesan')||'').slice(0,250);
  const user=sessionUser(req,db);
  if (kind==='masuk' && post && !id) {
    limit('login',12,15*60*1000);
    const form=await fields(req);
    const username=(form.get('username')||'').trim();
    const password=form.get('password')||'';
    const fresh=get();
    const primary=primaryAccount(fresh);
    if (!primary) {
      if (!validBootstrap(form.get('bootstrap')||'')) return html(res,views.login('Kode penyiapan tidak sesuai.',true,Boolean(publicOrigin)),403);
      if (!validUsername(username)||!validPassword(password)) return html(res,views.login('Nama pengguna 3–40 karakter dan kata sandi minimal 12 karakter.',true,Boolean(publicOrigin)),400);
      change(value=>{
        if (value.account) throw error(409,'Admin utama sudah dibuat. Silakan masuk.');
        value.account=encodeAccount(username,password);
      });
      loginSession(req,res,'utama');
      return redirect(res,'/admin');
    }
    const current=[primary,...staff(fresh)].find(person=>sameUsername(person.username,username) && !person.disabled);
    if (!matches(current,password)) {
      return html(res,views.login('Nama pengguna atau kata sandi tidak sesuai.',false),401);
    }
    loginSession(req,res,current.id);
    return redirect(res,'/admin');
  }
  if (!post && (!kind || kind==='masuk'&&!id)) {
    return user?html(res,views.adminHome(user,canManage(user,'inbox')?records.countNew():0)):html(res,views.login(message,!db.account,Boolean(publicOrigin)));
  }
  if (!user) {
    if (kind==='upload') return json(res,{error:'Sesi pengurus berakhir. Masuk lagi.'},401);
    return redirect(res,'/admin');
  }
  if (extra!==undefined) throw error(404,'Halaman tidak ditemukan.');
  if (kind==='keluar' && post && !id) {
    sessions.delete(sessionId(req));
    res.setHeader('Set-Cookie','masjid_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'+cookieSecurity);
    return redirect(res,'/admin');
  }
  if (kind==='pengguna' && !action) return await manageStaff(req,res,db,user,id,post,message);
  if (kind==='upload' && post && !id) {
    const target=url.searchParams.get('bagian') || (user.primary?'slide':'');
    if (!Object.hasOwn(sections,target)||!canManage(user,target)) throw error(403,'Akun ini tidak memiliki izin mengunggah ke bagian tersebut.');
    const info=uploadTypes[req.headers['content-type']];
    if (!info) throw error(415,'Jenis berkas tidak didukung.');
    const [ext,max,check]=info;
    if (!sections[target][1].some(([, ,type])=>allowedMedia[type==='images'?'image':type]?.includes(ext))) throw error(415,'Bagian ini tidak menerima jenis berkas tersebut.');
    const bytes=await body(req,max*1024*1024);
    if (!canManage(sessionUser(req,get()),target)) throw error(403,'Izin unggah telah berubah.');
    if (!check(bytes)) throw error(400,'Isi berkas tidak sesuai jenis media.');
    const name=randomUUID()+ext;
    const file=join(uploadDir,name);
    try { await writeFile(file,bytes,{flag:'wx'}); }
    catch (cause) { await unlink(file).catch(()=>{}); throw cause; }
    return json(res,{url:'/media/'+name},201);
  }
  if (kind==='akun' && !id) {
    if (!post) return html(res,views.account(user,message));
    limit('password',10,15*60*1000);
    const form=await fields(req);
    const password=form.get('password')||'';
    const current=sessionUser(req,get());
    if (!validPassword(password)||!matches(current,form.get('old')||'')) return html(res,views.account(user,'Periksa kata sandi saat ini dan gunakan minimal 12 karakter untuk kata sandi baru.'),400);
    change(value=>{
      const credentials=encodeAccount(current.username,password);
      if (current.primary) value.account=credentials;
      else Object.assign(value.staff.find(person=>person.id===current.id),credentials);
    });
    revokeSessions(current.id);
    loginSession(req,res,current.id);
    return redirect(res,messageUrl('/admin/akun','Kata sandi diperbarui.'));
  }
  if (Object.hasOwn(adminModules,kind) && !canManage(user,kind)) {
    return html(res,views.adminDenied(user),403);
  }
  if (kind==='inbox' && !action) {
    if (!id && !post) {
      const raw=url.searchParams.get('status')||'';
      const filters={
        status:Object.hasOwn(requestStatuses,raw)?raw:'',
        service:(url.searchParams.get('layanan')||'').slice(0,60),
        query:(url.searchParams.get('q')||'').trim().slice(0,100),
        page:Math.max(1,Math.min(100000,parseInt(url.searchParams.get('halaman'),10)||1)),
      };
      return html(res,views.adminInbox(user,records.list(filters),filters,records.referrals()));
    }
    const item=records.get(id);
    if (!item) throw error(404,'Permohonan tidak ditemukan.');
    if (!post) return html(res,views.adminRequest(user,item,records.history(id),message));
    if (id && post) {
      const form=await fields(req);
      const status=form.get('status');
      const note=(form.get('note')||'').trim();
      if (!Object.hasOwn(requestStatuses,status)||note.length>1000) throw error(400,'Periksa status dan catatan tindak lanjut.');
      change(value=>{
        if (!canManage(sessionUser(req,value),'inbox')) throw error(403,'Izin pengelolaan telah berubah.');
        if (records.get(id).status!==status || note) records.status(id,status,user.username,note);
      });
      return redirect(res,messageUrl('/admin/inbox/'+id,'Tindak lanjut tersimpan.'));
    }
  }
  if (!Object.hasOwn(sections,kind)) throw error(404,'Bagian pengelolaan tidak ditemukan.');
  if (!id && !post) return html(res,kind==='pengaturan'?views.adminEdit(user,kind,db.pengaturan[0],message):views.adminList(user,kind,db,message));
  if (!id || (action && (action!=='hapus'||!post))) throw error(404,'Halaman tidak ditemukan.');
  const existing=db[kind].find(row=>row.id===id);
  const locked=['pengaturan','profil'].includes(kind);
  if (!existing && (id!=='baru'||locked||action)) throw error(404,'Data tidak ditemukan.');
  if (!post) return html(res,views.adminEdit(user,kind,existing||{},message));
  if (action==='hapus') {
    if (!canDelete(user,kind)) return html(res,views.adminDenied(user),403);
    change(value=>{ value[kind]=value[kind].filter(row=>row.id!==id); });
    return redirect(res,messageUrl('/admin/'+kind,'Data dihapus.'));
  }
  const form=await fields(req);
  let saved;
  try {
    saved=entry(kind,form,existing?id:randomUUID());
    change(value=>{
      if (!canManage(sessionUser(req,value),kind)) throw error(403,'Izin pengelolaan telah berubah.');
      const rows=value[kind];
      const index=rows.findIndex(row=>row.id===id);
      if (kind==='salat' && rows.some(row=>row.date===saved.date&&row.id!==id)) throw error(400,'Tanggal ini sudah memiliki penyesuaian jadwal.');
      if (existing && index===-1) throw error(409,'Data telah dihapus. Muat ulang panel pengurus.');
      if (index===-1) rows.push(saved);
      else rows[index]=saved;
    });
  } catch (cause) {
    if (!cause.status) throw cause;
    return html(res,views.adminEdit(user,kind,saved || existing || {},cause.message),cause.status);
  }
  return redirect(res,messageUrl('/admin/'+kind+(locked&&kind==='profil'?'/'+id:''),'Perubahan disimpan.'));
}

function selectPage(path,query,db) {
  const receipt=query.get('terkirim');
  const submitted=receipt?records.get(receipt):null;
  if (path==='/') return ['',views.home(db,submitted?requestReference(submitted.id):'')];
  if (path==='/donasi') return views.donation(db.pengaturan[0]);
  if (path==='/jadwal-salat') return views.schedule(db,query);
  if (path==='/about/visi_misi'||path==='/about/sejarah') return views.detail('profil',db.profil.find(row=>row.id===path.split('/').at(-1)));
  for (const [kind,base] of Object.entries(views.base)) {
    if (path===base) return views.listing(kind,db,query);
    const prefix=['berita','keislaman'].includes(kind)?'/artikel/detail/'+kind+'/':base+'/';
    if (!path.startsWith(prefix)) continue;
    const record=db[kind].find(row=>row.id===path.slice(prefix.length));
    if (record) return views.detail(kind,record,kind==='layanan'&&submitted?.service_id===record.id?requestReference(submitted.id):'');
  }
  return null;
}

const server=http.createServer(async (req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self'; media-src 'self'; frame-src https://sihat.kemenag.go.id; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  let url;
  try {
    if (!localHosts.has(req.headers.host) && req.headers.host!==publicOrigin?.host) throw error(400,'Host tidak valid.');
    const expectedOrigin=publicOrigin?.origin || 'http://'+req.headers.host;
    url=new URL(req.url,expectedOrigin);
    const path=url.pathname.replace(/\/$/,'') || '/';
    if (!['GET','HEAD','POST'].includes(req.method)) throw error(405,'Metode tidak didukung.');
    const post=req.method==='POST';
    if (path==='/healthz' && !post) {
      store.prepare('SELECT 1').get();
      return json(res,{status:'ok'});
    }
    if (publicOrigin && req.headers.host!==publicOrigin.host) throw error(400,'Gunakan domain HTTPS yang dikonfigurasi.');
    if (post && req.headers.origin!==expectedOrigin) throw error(403,'Asal permintaan tidak valid.');
    if (!post) {
      const file=['/site.js','/site.css'].includes(path)?join(root,'public',path.slice(1)):mediaFile(path);
      if (file) return serveFile(req,res,file);
    }
    const db=get();
    const settings=db.pengaturan[0];
    if (path==='/admin'||path.startsWith('/admin/')) {
      url.pathname=path;
      return await admin(req,res,url,db);
    }
    if (path==='/api/salat' && !post) {
      const date=dayKey(settings.zone);
      const next=new Date(date+'T12:00:00Z');
      next.setUTCDate(next.getUTCDate()+1);
      const tomorrow=next.toISOString().slice(0,10);
      const timesFor = day => prayerTimes(day,settings,db.salat.find(row=>row.date===day));
      return json(res,{date,zone:settings.zone,today:timesFor(date),tomorrow:timesFor(tomorrow)});
    }
    const outbound=/^\/layanan\/([\w-]+)\/tujuan$/.exec(path);
    if (outbound && req.method==='GET') {
      const service=db.layanan.find(row=>row.id===outbound[1] && row.link);
      if (!service) throw error(404,'Tautan layanan belum tersedia.');
      records.recordReferral(service,dayKey(settings.zone));
      res.setHeader('Referrer-Policy','no-referrer');
      return redirect(res,service.link);
    }
    const application=/^\/permohonan\/([\w-]+)$/.exec(path);
    if (post && application) {
      limit('request:'+req.socket.remoteAddress,80,30*60*1000);
      const form=await fields(req);
      const name=(form.get('name')||'').trim();
      const contact=(form.get('contact')||'').trim();
      const message=(form.get('message')||'').trim();
      const viaContact=application[1]==='kontak';
      const serviceId=viaContact?(form.get('subject')||'umum'):application[1];
      const date=(form.get('date')||'').trim();
      const people=(form.get('participants')||'').trim();
      let submittedId;
      change(value=>{
        const record=viaContact && serviceId==='umum'?{id:'umum',title:'Pertanyaan umum'}:value.layanan.find(row=>row.id===serviceId && row.form);
        if (!record) throw error(404,'Formulir layanan tidak ditemukan.');
        if (!name||!contact||!message||name.length>100||contact.length>120||message.length>1800) throw error(400,'Isi nama, kontak dan pesan sesuai batas formulir.');
        if (!viaContact && ['reservasi','kunjungan'].includes(serviceId) && (!date||!people)) throw error(400,'Lengkapi tanggal rencana dan jumlah peserta.');
        if (date && !validDate(date)) throw error(400,'Tanggal rencana tidak valid.');
        if (people && (!/^\d{1,4}$/.test(people)||Number(people)<1)) throw error(400,'Jumlah peserta harus antara 1 dan 9.999.');
        submittedId=records.create(record,{name,contact,message,date,participants:people?Number(people):null});
      });
      return redirect(res,(viaContact?'/':'/layanan/'+serviceId)+'?terkirim='+submittedId+(viaContact?'#hubungi':''));
    }
    if (post) throw error(404,'Halaman tidak ditemukan.');
    const view=selectPage(path,url.searchParams,db);
    const [title,markup]=view||views.missingPage();
    return html(res,views.layout(settings,path,title,markup,db.layanan),view?200:404);
  } catch (cause) {
    if (!cause.status) console.error(cause);
    if (res.headersSent) return res.destroy();
    const status=cause.status || 500;
    const message=cause.status?cause.message:'Terjadi gangguan pada server.';
    if (url?.pathname==='/admin/upload') return json(res,{error:message},status);
    return html(res,'<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/site.css"><title>'+status+'</title><main class="wrap page-body"><h1>'+status+'</h1><p>'+views.e(message)+'</p><a href="/">Kembali ke beranda</a></main></html>',status);
  }
});
server.listen(port,host,()=>console.log('Masjid BSK berjalan di http://localhost:'+port));
