'use strict';

const menu = document.querySelector('.menu-toggle');
const publicNav=document.getElementById('nav');
function setPublicMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Tutup navigasi':'Buka navigasi');
  publicNav.classList.toggle('open',open);
}
menu?.addEventListener('click',()=>setPublicMenu(!publicNav.classList.contains('open')));
const dropdowns=[...document.querySelectorAll('.nav-drop')];
for (const dropdown of dropdowns) dropdown.addEventListener('toggle',()=>{
  if (dropdown.open) for (const other of dropdowns) if (other!==dropdown) other.open=false;
});
document.addEventListener('click',event=>{
  for (const dropdown of dropdowns) if (!dropdown.contains(event.target)) dropdown.open=false;
});
const publicHeader=document.querySelector('.home-page [data-public-header]');
if (publicHeader) {
  const updateHeader=()=>publicHeader.classList.toggle('is-scrolled',window.scrollY>24);
  window.addEventListener('scroll',updateHeader,{passive:true});
  window.addEventListener('pageshow',updateHeader);
  updateHeader();
}
const adminMenu=document.querySelector('[data-admin-menu]');
const sidebar=document.getElementById('admin-sidebar');
function setAdminMenu(open) {
  adminMenu.setAttribute('aria-expanded',String(open));
  adminMenu.setAttribute('aria-label',open?'Tutup menu pengurus':'Buka menu pengurus');
  sidebar.classList.toggle('open',open);
}
adminMenu?.addEventListener('click',()=>setAdminMenu(!sidebar.classList.contains('open')));
document.addEventListener('keydown',event=>{
  if (event.key!=='Escape') return;
  for (const dropdown of dropdowns) {
    if (dropdown.open) {
      const focused=dropdown.contains(document.activeElement);
      dropdown.open=false;
      if (focused) dropdown.querySelector('summary').focus();
    }
  }
  if (menu?.getAttribute('aria-expanded')==='true') {
    setPublicMenu(false);
    menu.focus();
  }
  if (adminMenu?.getAttribute('aria-expanded')==='true') {
    setAdminMenu(false);
    adminMenu.focus();
  }
});

for (const carousel of document.querySelectorAll('[data-carousel]')) {
  const slides=[...carousel.querySelectorAll('[data-slide]')];
  const dots=[...carousel.querySelectorAll('[data-dot]')];
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData=navigator.connection?.saveData || window.matchMedia('(prefers-reduced-data: reduce)').matches;
  let hovered=false;
  let focused=false;
  let visible=carousel.getBoundingClientRect().bottom>0;
  let index=0;
  let timer;
  function syncPlayback() {
    clearTimeout(timer);
    const video=slides[index]?.querySelector('video');
    if (video?.dataset.poster) video.poster=video.dataset.poster;
    if (!reduced.matches && !saveData && !document.hidden && visible) {
      if (video) {
        if (!video.hasAttribute('src')) video.src=video.dataset.videoSrc;
        video.play().catch(()=>{});
      }
      if (slides.length>1 && !hovered && !focused) timer=setTimeout(()=>show(index+1),video?8500:6500);
    } else video?.pause();
  }
  function show(next) {
    slides[index].querySelector('video')?.pause();
    slides[index].hidden=true;
    slides[index].classList.remove('is-entering');
    dots[index]?.setAttribute('aria-pressed','false');
    index=(next+slides.length)%slides.length;
    slides[index].hidden=false;
    slides[index].classList.add('is-entering');
    dots[index]?.setAttribute('aria-pressed','true');
    syncPlayback();
  }
  dots.forEach((dot,i)=>dot.addEventListener('click',()=>show(i)));
  carousel.addEventListener('pointerenter',event=>{
    if (event.pointerType!=='mouse') return;
    hovered=true;
    syncPlayback();
  });
  carousel.addEventListener('pointerleave',()=>{
    hovered=false;
    syncPlayback();
  });
  carousel.addEventListener('focusin',()=>{
    focused=true;
    syncPlayback();
  });
  carousel.addEventListener('focusout',event=>{
    focused=carousel.contains(event.relatedTarget);
    syncPlayback();
  });
  reduced.addEventListener('change',syncPlayback);
  document.addEventListener('visibilitychange',syncPlayback);
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    syncPlayback();
  },{threshold:0.1});
  observer.observe(carousel);
  syncPlayback();
}

const prayer=document.querySelector('[data-prayer]');
if (prayer) {
  let lastDay=prayer.dataset.date;
  let cycle=0;
  async function refreshPrayer() {
    const current=++cycle;
    const zone=prayer.dataset.zone;
    const now=new Date();
    const day=new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(now);
    if (day!==lastDay) {
      try {
        const response=await fetch('/api/salat');
        if (!response.ok) return;
        const data=await response.json();
        if (current!==cycle) return;
        prayer.dataset.zone=data.zone;
        for (const slot of prayer.querySelectorAll('[data-slot]')) {
          slot.querySelector('strong').textContent=data.today[slot.dataset.slot];
        }
        prayer.querySelector('[data-prayer-date]').textContent=new Intl.DateTimeFormat('id-ID',{dateStyle:'full',timeZone:data.zone}).format(now);
        lastDay=data.date;
      } catch { /* The server-rendered times remain visible offline. */ }
    }
    const time=new Intl.DateTimeFormat('sv-SE',{timeZone:prayer.dataset.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
    const slots=[...prayer.querySelectorAll('[data-slot]')];
    const next=slots.find(slot=>slot.dataset.slot!=='terbit' && slot.querySelector('strong').textContent>time) || slots[0];
    slots.forEach(slot=>{
      slot.classList.toggle('active',slot===next);
      if (slot===next) slot.setAttribute('aria-label','Waktu salat berikutnya: '+slot.textContent.trim());
      else slot.removeAttribute('aria-label');
    });
  }
  refreshPrayer();
  setInterval(refreshPrayer,15000);
  window.addEventListener('pageshow',refreshPrayer);
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden) refreshPrayer(); });
}

const dialog=document.getElementById('photo');
if (dialog) {
  document.querySelectorAll('[data-photo]').forEach(link=>link.addEventListener('click',event=>{
    if (event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
    event.preventDefault();
    const picture=dialog.querySelector('img');
    picture.src=link.href;
    picture.alt=link.querySelector('img').alt;
    dialog.showModal();
  }));
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{ if (event.target===dialog) dialog.close(); });
}

for (const upload of document.querySelectorAll('[data-upload]')) {
  const picker=upload.querySelector('[data-upload-file]');
  const hidden=upload.querySelector('[data-upload-value]');
  const status=upload.querySelector('[data-upload-status]');
  const preview=upload.querySelector('[data-upload-preview]');
  const clear=upload.querySelector('[data-clear-media]');
  const save=upload.closest('form').querySelector('button[type="submit"],.actions button');
  const many=upload.dataset.upload==='images';
  const defaultStatus=status.textContent;
  const sources=()=>hidden.value.split('\n').filter(Boolean);
  function render(paths) {
    hidden.value=paths.join('\n');
    clear.hidden=paths.length===0;
    preview.replaceChildren();
    for (const src of paths) {
      const link=document.createElement('a');
      link.href=src;
      link.target='_blank';
      link.rel='noopener';
      if (/\.(png|jpg|webp)$/.test(src)) {
        const image=document.createElement('img');
        image.src=src;
        image.alt='Pratinjau media';
        link.append(image);
      } else link.textContent=src.split('/').at(-1);
      if (many) {
        const item=document.createElement('div');
        const remove=document.createElement('button');
        remove.type='button';
        remove.className='button button-outline';
        remove.textContent='Lepas foto';
        remove.addEventListener('click',()=>render(sources().filter(value=>value!==src)));
        item.append(link,remove);
        preview.append(item);
      } else preview.append(link);
    }
  }
  render(sources());
  clear.addEventListener('click',()=>{
    picker.value='';
    render([]);
    status.textContent='Media dikosongkan. Simpan untuk menerapkan perubahan.';
  });
  picker.addEventListener('change',async ()=>{
    const files=[...picker.files];
    if (!files.length) return;
    const paths=many?sources():[];
    if (paths.length+files.length>20) {
      status.textContent='Maksimal 20 foto dalam satu album.';
      picker.value='';
      return;
    }
    upload.setAttribute('aria-busy','true');
    picker.disabled=true;
    clear.disabled=true;
    save.disabled=true;
    status.textContent='Mengunggah media…';
    try {
      for (const file of files) {
        const response=await fetch('/admin/upload?bagian='+encodeURIComponent(upload.dataset.section),{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream'},body:file});
        const payload=await response.json();
        if (!response.ok) throw new Error(payload.error || 'Unggahan gagal.');
        paths.push(payload.url);
        render(paths);
      }
      status.textContent='Media siap. Simpan untuk menerapkan perubahan.';
    } catch (error) {
      status.textContent=error.message || defaultStatus;
    } finally {
      upload.removeAttribute('aria-busy');
      picker.value='';
      picker.disabled=false;
      clear.disabled=false;
      save.disabled=Boolean(upload.closest('form').querySelector('[aria-busy="true"]'));
    }
  });
}

for (const input of document.querySelectorAll('.permission-row input[name^="manage_"]')) {
  const remove=input.closest('.permission-row').querySelector('input[name^="remove_"]');
  if (!remove) continue;
  const syncPermission=()=>{
    remove.disabled=!input.checked;
    if (remove.disabled) remove.checked=false;
  };
  input.addEventListener('change',syncPermission);
  syncPermission();
}

for (const form of document.querySelectorAll('.delete-form')) {
  form.addEventListener('submit',event=>{ if (!window.confirm('Hapus data ini?')) event.preventDefault(); });
}
