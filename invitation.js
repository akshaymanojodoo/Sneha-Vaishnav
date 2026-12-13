
/* ============================================================
   CONFIG — dynamic invitation data
   ============================================================ */
const WEDDING = {
  date:"2026-12-20T12:15:00+05:30",
  // Google Apps Script Web App URL (one URL for both wishes and RSVPs, same as other OCCAZORA sites)
  // Sheet tabs: RSVP (Timestamp | Name | Attending | Guests | Phone) · Wishes (Timestamp | Name | Message | Show)
  sheetUrl:"https://script.google.com/macros/s/AKfycbzSCOWdXhCxrHfCKzU_NBCN_LJUiOJ9FejxiVDZKOixLP-Qkcio8yih3yu1gOdovMnzSg/exec"
};
function sheetOnline(){return /^https:\/\//.test((WEDDING.sheetUrl||'').trim());}
function sheetPost(data){
  return fetch(WEDDING.sheetUrl.trim(),{method:'POST',body:JSON.stringify(data)})
    .then(function(r){return r.json();})
    .then(function(j){if(!j||!j.ok)throw new Error((j&&j.error)||'Not saved');return j;});
}
var SHEET_OFFLINE='Wishes and RSVPs aren’t connected to the Google Sheet yet. Please try again later.';

/* ============================================================
   LOADER — stays up until "View Invitation" is tapped
   ============================================================ */
const loader=document.getElementById('loader');
const viewInvitationBtn=document.getElementById('viewInvitationBtn');
function enterSite(){
  startMusic();
  loader.classList.add('exiting');
  setTimeout(()=>{
    loader.classList.add('hide');
    document.body.classList.remove('locked');
    document.getElementById('nav').classList.add('show');
  },420);
  setTimeout(()=>loader.style.display='none',1350);
}
if(viewInvitationBtn) viewInvitationBtn.addEventListener('click',enterSite);

/* ============================================================
   FLOATING PETALS
   ============================================================ */
function petalSVG(){
  const NS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(NS,'svg'); svg.setAttribute('viewBox','0 0 20 20');
  const path=document.createElementNS(NS,'path');
  path.setAttribute('d','M10 1c3 3 6 6 6 10a6 6 0 0 1-12 0c0-4 3-7 6-10z');
  path.setAttribute('fill','rgba(79,138,108,.7)');
  svg.appendChild(path); return svg;
}
function spawnPetals(container,count){
  for(let i=0;i<count;i++){
    const p=document.createElement('div');
    p.className='petal';
    const size=8+Math.random()*14;
    p.style.width=size+'px';p.style.height=size+'px';
    p.style.left=Math.random()*100+'%';
    p.appendChild(petalSVG());
    const dur=9+Math.random()*10, delay=Math.random()*10;
    p.style.animation=`fall ${dur}s linear ${delay}s infinite`;
    p.style.opacity=(.35+Math.random()*.4);
    container.appendChild(p);
  }
}
spawnPetals(document.getElementById('petals'),16);
var loaderPetalsEl=document.getElementById('loaderPetals');
if(loaderPetalsEl)spawnPetals(loaderPetalsEl,14);

/* ============================================================
   SCROLL REVEAL
   ============================================================ */
const io=new IntersectionObserver((entries)=>{
  entries.forEach(e=>{ if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);} });
},{threshold:.16});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* ============================================================
   WISHES — auto-play row with arrows, counter and "View all"
   ============================================================ */
const wishesWall=document.getElementById('wishWall');
var WISH_ALL=[];          // real wishes (newest first)
var wishUi={refresh:function(){}};
if(wishesWall){
  const prev=document.getElementById('wPrev'), next=document.getElementById('wNext'), count=document.getElementById('wCount');
  const ctrl=document.getElementById('wishCtrl'), allBtn=document.getElementById('wAll');
  const sheet=document.getElementById('wishSheet'), list=document.getElementById('wsList');
  const step=()=>{const c=wishesWall.querySelector('.wish');return c?c.getBoundingClientRect().width+14:320;};
  const cards=()=>wishesWall.querySelectorAll('.wish').length;
  const perView=()=>Math.max(1,Math.round(wishesWall.clientWidth/step()));
  const atEnd=()=>wishesWall.scrollLeft+wishesWall.clientWidth>=wishesWall.scrollWidth-20;
  function update(){
    const n=WISH_ALL.length, first=Math.round(wishesWall.scrollLeft/step())+1, last=Math.min(n,first+perView()-1);
    ctrl.hidden=n<=perView();
    count.textContent=n? (last>first? first+'–'+last : first)+' / '+n : '';
    allBtn.hidden=n<3; allBtn.textContent='View all '+n+' wishes';
  }
  function go(dir){
    if(dir>0&&atEnd()) wishesWall.scrollTo({left:0,behavior:'smooth'});
    else if(dir<0&&wishesWall.scrollLeft<10) wishesWall.scrollTo({left:wishesWall.scrollWidth,behavior:'smooth'});
    else wishesWall.scrollBy({left:dir*step(),behavior:'smooth'});
  }
  let autoScrollId, pauseUntil=0;
  const startAutoScroll=()=>{ if(autoScrollId) return; autoScrollId=setInterval(()=>{ if(Date.now()>pauseUntil&&cards()>perView()) go(1); },4200); };
  const stopAutoScroll=()=>{ if(autoScrollId){clearInterval(autoScrollId); autoScrollId=null;} };
  const userMoved=()=>{pauseUntil=Date.now()+12000;};
  prev.addEventListener('click',()=>{userMoved();go(-1);});
  next.addEventListener('click',()=>{userMoved();go(1);});
  wishesWall.addEventListener('mouseenter',stopAutoScroll);
  wishesWall.addEventListener('mouseleave',startAutoScroll);
  wishesWall.addEventListener('touchstart',userMoved,{passive:true});
  let t; wishesWall.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(update,80);},{passive:true});
  window.addEventListener('resize',update);
  function openAll(){
    list.innerHTML=WISH_ALL.map(wishCard).join('');
    document.getElementById('wsTitle').textContent='All Wishes ('+WISH_ALL.length+')';
    sheet.classList.add('show'); sheet.setAttribute('aria-hidden','false'); document.body.classList.add('ws-open'); list.scrollTop=0;
  }
  function closeAll(){sheet.classList.remove('show'); sheet.setAttribute('aria-hidden','true'); document.body.classList.remove('ws-open');}
  allBtn.addEventListener('click',openAll);
  document.getElementById('wsClose').addEventListener('click',closeAll);
  sheet.addEventListener('click',e=>{if(e.target===sheet)closeAll();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll();});
  wishUi.refresh=function(){ if(WISH_ALL.length) wishesWall.innerHTML=WISH_ALL.map(wishCard).join(''); wishesWall.scrollLeft=0; update(); };
  startAutoScroll();
}

/* ============================================================
   BACKGROUND MUSIC — the couple's uploaded song, or a common
   wedding track bundled with the app when none was uploaded.
   ============================================================ */
const musicBtn=document.getElementById('musicToggle');
const bgMusic=document.getElementById('bgMusic');
let musicOn=false;

function startMusic(){
  if(musicOn) return;
  musicOn=true;
  musicBtn.classList.add('on');
  bgMusic.volume=.55;
  bgMusic.play().catch(()=>{
    musicOn=false;
    musicBtn.classList.remove('on');
  });
}

function stopMusic(){
  musicOn=false;
  bgMusic.pause();
  musicBtn.classList.remove('on');
}

musicBtn.addEventListener('click', ()=>{
  if(musicOn) stopMusic(); else startMusic();
});

/* ============================================================
   NAV behaviour
   ============================================================ */
const nav=document.getElementById('nav');
const navLinks=document.getElementById('navLinks');
const navToggleBtn=document.getElementById('navToggle');
navToggleBtn.addEventListener('click',()=>{
  const isOpen=navLinks.classList.toggle('open');
  navToggleBtn.classList.toggle('active',isOpen);
  navToggleBtn.setAttribute('aria-expanded',isOpen);
});
navLinks.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
  navLinks.classList.remove('open');
  navToggleBtn.classList.remove('active');
  navToggleBtn.setAttribute('aria-expanded','false');
}));
const toTop=document.getElementById('toTop');
window.addEventListener('scroll',()=>{
  const y=window.scrollY;
  nav.classList.toggle('solid',y>60);
  toTop.classList.toggle('show',y>600);
  // hero parallax
  const bg=document.getElementById('heroBg');
  if(bg) bg.style.transform=`scale(1.12) translateY(${y*0.18}px)`;
});
toTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));

/* ============================================================
   HERO tap-to-reveal date
   ============================================================ */
const revealPanel=document.getElementById('revealPanel');
const sparkLayer=revealPanel.querySelector('.reveal-spark');
function makeSparks(){
  sparkLayer.textContent='';
  const N=16;
  for(let i=0;i<N;i++){
    const s=document.createElement('i');
    const ang=(Math.PI*2*i)/N + Math.random()*0.4;
    const dist=48+Math.random()*70;
    s.style.setProperty('--sx',(Math.cos(ang)*dist).toFixed(1)+'px');
    s.style.setProperty('--sy',(Math.sin(ang)*dist).toFixed(1)+'px');
    s.style.animationDelay=(Math.random()*0.12).toFixed(2)+'s';
    const sz=(4+Math.random()*5).toFixed(1);
    s.style.width=sz+'px';s.style.height=sz+'px';
    sparkLayer.appendChild(s);
  }
}
revealPanel.addEventListener('click',()=>{
  const willOpen=!revealPanel.classList.contains('open');
  revealPanel.classList.toggle('open');
  if(willOpen){
    makeSparks();
    revealPanel.classList.remove('burst');
    void revealPanel.offsetWidth;          // restart animation
    setTimeout(()=>revealPanel.classList.add('burst'),380); // burst as veil lifts
  }else{
    revealPanel.classList.remove('burst');
  }
});

/* ============================================================
   COUNTDOWN
   ============================================================ */
const target=new Date(WEDDING.date).getTime();
function pad(n){return String(n).padStart(2,'0');}
function tick(){
  const now=Date.now();let diff=target-now;
  if(diff<0)diff=0;
  const d=Math.floor(diff/86400000);
  const h=Math.floor(diff%86400000/3600000);
  const m=Math.floor(diff%3600000/60000);
  const s=Math.floor(diff%60000/1000);
  document.getElementById('cdDays').textContent=pad(d);
  document.getElementById('cdHours').textContent=pad(h);
  document.getElementById('cdMins').textContent=pad(m);
  document.getElementById('cdSecs').textContent=pad(s);
}
tick();setInterval(tick,1000);

/* ============================================================
   SCRATCH CARD
   ============================================================ */
(function(){
  const canvas=document.getElementById('scratchCanvas');
  if(!canvas)return;
  const hint=document.getElementById('scratchHint');
  const ctx=canvas.getContext('2d');
  const brush=+canvas.dataset.brush||24,revealAt=+canvas.dataset.reveal||0.55;
  let painting=false,revealed=false;
  // Cover = the couple photo (falls back to the gold-green foil when there is no photo)
  const photoUrl=canvas.dataset.photo||'';
  let photo=null,photoReady=false,sized=false;
  if(photoUrl){
    photo=new Image();photo.crossOrigin='anonymous';
    photo.onload=()=>{photoReady=true;if(!scratched)sizeCanvas();};
    photo.onerror=()=>{photo=null;if(!scratched)sizeCanvas();};
    photo.src=photoUrl;
  }
  let scratched=false;
  function drawFoil(){
    const g=ctx.createLinearGradient(0,0,canvas.width,canvas.height);
    g.addColorStop(0,'#2e6b52');g.addColorStop(.5,'#86ad96');g.addColorStop(1,'#1d5240');
    ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);
    if(canvas.dataset.cover==='hero'){
      const cw=canvas.width,ch=canvas.height,big=cw>600;
      ctx.strokeStyle='rgba(246,230,184,.75)';ctx.lineWidth=1;ctx.strokeRect(16.5,16.5,cw-33,ch-33);
      ctx.fillStyle='rgba(246,230,184,.95)';ctx.textAlign='center';
      ctx.font='600 '+(big?20:16)+'px Montserrat, sans-serif';
      ctx.fillText('✦  SCRATCH  HERE  ✦',cw/2,ch/2-10);
      ctx.font='400 '+(big?14:12)+'px Montserrat, sans-serif';
      ctx.fillText('to reveal the happy couple',cw/2,ch/2+18);
      return;
    }
    ctx.fillStyle='rgba(246,230,184,.9)';
    ctx.font='600 15px Montserrat, sans-serif';ctx.textAlign='center';
    ctx.fillText('✦  SCRATCH  HERE  ✦',canvas.width/2,canvas.height/2-8);
    ctx.font='400 11px Montserrat, sans-serif';
    ctx.fillText('to reveal your save the date',canvas.width/2,canvas.height/2+14);
  }
  function drawPhoto(){
    // "cover" fit, focused a little above centre (faces)
    const cw=canvas.width,ch=canvas.height,s=Math.max(cw/photo.naturalWidth,ch/photo.naturalHeight);
    const w=photo.naturalWidth*s,hh=photo.naturalHeight*s;
    ctx.drawImage(photo,(cw-w)/2,(ch-hh)*0.3,w,hh);
    // soft fade at the bottom + hint
    const g=ctx.createLinearGradient(0,ch*0.55,0,ch);
    g.addColorStop(0,'rgba(6,28,21,0)');g.addColorStop(1,'rgba(6,28,21,.78)');
    ctx.fillStyle=g;ctx.fillRect(0,0,cw,ch);
    ctx.fillStyle='rgba(246,230,184,.95)';ctx.textAlign='center';
    ctx.font='600 '+(cw>700?16:13)+'px Montserrat, sans-serif';
    ctx.fillText('✦  SCRATCH  THE  PHOTO  TO  REVEAL  ✦',cw/2,ch-28);
  }
  function sizeCanvas(){
    const r=canvas.getBoundingClientRect();
    canvas.width=r.width;canvas.height=r.height;
    ctx.globalCompositeOperation='source-over';
    if(photo&&photoReady)drawPhoto();else drawFoil();
    ctx.globalCompositeOperation='destination-out';
    sized=true;
  }
  function pos(e){
    const r=canvas.getBoundingClientRect();
    const t=e.touches?e.touches[0]:e;
    return{x:t.clientX-r.left,y:t.clientY-r.top};
  }
  // scratched area is also tracked on a coarse grid: used when the photo's pixels can't be read
  const cells=new Set();
  function scratch(e){
    if(!painting)return;
    scratched=true;
    const p=pos(e);
    ctx.beginPath();ctx.arc(p.x,p.y,brush,0,Math.PI*2);ctx.fill();
    for(let dx=-brush;dx<=brush;dx+=30)for(let dy=-brush;dy<=brush;dy+=30)cells.add(Math.floor((p.x+dx)/30)+':'+Math.floor((p.y+dy)/30));
    checkReveal();
  }
  function clearedShare(){
    try{
      const img=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let clear=0;for(let i=3;i<img.length;i+=4){if(img[i]===0)clear++;}
      return clear/(img.length/4);
    }catch(err){ // photo from another domain: estimate from the grid
      return cells.size/(Math.ceil(canvas.width/30)*Math.ceil(canvas.height/30));
    }
  }
  function checkReveal(){
    if(revealed)return;
    if(clearedShare()>revealAt){
      revealed=true;
      canvas.style.transition='opacity .6s';canvas.style.opacity='0';
      if(hint)hint.textContent='✦ Sunday · 20 December 2026 ✦';
      setTimeout(()=>canvas.style.display='none',600);
    }
  }
  canvas.addEventListener('mousedown',e=>{painting=true;scratch(e);});
  canvas.addEventListener('mousemove',scratch);
  window.addEventListener('mouseup',()=>painting=false);
  canvas.addEventListener('touchstart',e=>{painting=true;scratch(e);},{passive:true});
  canvas.addEventListener('touchmove',e=>{scratch(e);},{passive:true});
  window.addEventListener('touchend',()=>painting=false);
  // init once visible / sized
  window.addEventListener('load',sizeCanvas);
  setTimeout(sizeCanvas,400);
})();

/* ============================================================
   VIDEO lazy load
   ============================================================ */
/* ============================================================
   INVITATION CARD flip
   ============================================================ */
document.getElementById('inviteCard').addEventListener('click',function(){this.classList.toggle('open');});

/* ============================================================
   GALLERY lightbox
   ============================================================ */
const lb=document.getElementById('lightbox');
const lbInner=document.getElementById('lbInner');
const G_ITEMS=[...document.querySelectorAll('.g-item')];
let gIdx=0;
function lbShow(i){
  gIdx=(i+G_ITEMS.length)%G_ITEMS.length;
  lbInner.classList.add('lb-photo');
  lbInner.textContent='';
  const im=document.createElement('img'); im.src=G_ITEMS[gIdx].dataset.full||''; im.alt='Gallery';
  lbInner.appendChild(im);
  const c=document.getElementById('lbCount'); if(c) c.textContent=(gIdx+1)+' / '+G_ITEMS.length;
  lb.classList.add('show');
}
G_ITEMS.forEach((item,i)=>item.addEventListener('click',()=>lbShow(i)));
document.getElementById('lbPrev').addEventListener('click',e=>{e.stopPropagation();lbShow(gIdx-1);});
document.getElementById('lbNext').addEventListener('click',e=>{e.stopPropagation();lbShow(gIdx+1);});
document.addEventListener('keydown',e=>{if(!lb.classList.contains('show'))return;if(e.key==='ArrowLeft')lbShow(gIdx-1);if(e.key==='ArrowRight')lbShow(gIdx+1);});
(function(){let x0=null;lb.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;},{passive:true});
lb.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>45)lbShow(gIdx+(dx<0?1:-1));});})();
document.getElementById('lbClose').addEventListener('click',()=>lb.classList.remove('show'));
lb.addEventListener('click',e=>{if(e.target===lb)lb.classList.remove('show');});

/* ============================================================
   WISHES
   ============================================================ */
// Wishes are saved to the couple's Google Sheet (same setup as other OCCAZORA invitations).
function escHtml(t){return String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function wishCard(w){return '<div class="wish"><p class="msg">"'+escHtml(w.message)+'"</p><p class="who">— <b>'+escHtml(w.name)+'</b></p></div>';}
function loadWishes(){
  if(!sheetOnline()) return;
  var u=WEDDING.sheetUrl.trim();
  fetch(u+(u.indexOf('?')>-1?'&':'?')+'action=wishes').then(r=>r.json()).then(d=>{
    const rows=((d&&d.wishes)||[]).filter(r=>r&&r.name&&r.message);
    WISH_ALL=rows; wishUi.refresh();
  }).catch(()=>{});
}
loadWishes();
document.getElementById('wishForm').addEventListener('submit',function(e){
  e.preventDefault();
  const form=this, name=document.getElementById('wName').value.trim(), message=document.getElementById('wMsg').value.trim();
  const ok=document.getElementById('wSuccessAlert'), bad=document.getElementById('wErrorAlert'), btn=document.getElementById('wSendBtn');
  ok.style.display=bad.style.display='none';
  if(!name||!message) return;
  const done=()=>{
    WISH_ALL.unshift({name:name,message:message}); wishUi.refresh();
    ok.textContent='Thank you! Your blessing has been sent to Sneha & Vaishnav.'; ok.style.display='block'; form.reset();
  };
  if(!sheetOnline()){ bad.textContent=SHEET_OFFLINE; bad.style.display='block'; return; }
  btn.disabled=true;
  sheetPost({type:'wish',name:name,message:message,website:document.getElementById('wHp').value})
    .then(done)
    .catch(()=>{bad.textContent='Could not send your wish just now. Please try again.'; bad.style.display='block';})
    .finally(()=>{btn.disabled=false;});
});
document.addEventListener('keydown',function(e){if(e.key==='Escape')document.getElementById('lightbox').classList.remove('show');});


(function () {
    var toast = document.getElementById('live-pending-toast');
    var timer;
    document.addEventListener('click', function (e) {
        var link = e.target.closest && e.target.closest('.js-live-pending');
        if (!link) return;
        e.preventDefault();
        toast.classList.add('show');
        clearTimeout(timer);
        timer = setTimeout(function () { toast.classList.remove('show'); }, 3500);
    });
})();

/* ============================================================
   ADD TO CALENDAR (Google + Apple .ics)
   ============================================================ */
(function(){
  var url='https://calendar.google.com/calendar/render?action=TEMPLATE'
    +'&text='+encodeURIComponent('Wedding of Sneha & Vaishnav')
    +'&dates=20261220T064500Z/20261220T073000Z'
    +'&details='+encodeURIComponent('Sneha Mohanan & Vaishnav Vijayan — wedding ceremony, 12.15 PM to 1.00 PM. Invitation: '+location.href.split('#')[0])
    +'&location='+encodeURIComponent('Ashoka Auditorium, Puthiyatheru, Kannur, Kerala');
  document.querySelectorAll('#calGoogle, .js-cal-google').forEach(function(a){a.href=url;});
})();

/* ============================================================
   GALLERY — share each photo (WhatsApp status, Instagram stories…)
   ============================================================ */
(function(){
  var sheet=document.getElementById('shareSheet'); if(!sheet) return;
  var current=null;
  var pageUrl=function(){return location.href.split('#')[0];};
  var shareText='Sneha & Vaishnav are getting married · 20 December 2026 · Ashoka Auditorium, Kannur';
  function absUrl(u){return new URL(u,location.href).href;}
  function fileName(u){return 'Sneha-Vaishnav-'+(u.split('/').pop().split('?')[0]||'photo.jpg');}
  function getFile(u){
    return fetch(u).then(function(r){return r.blob();}).then(function(b){
      return new File([b],fileName(u),{type:b.type||'image/jpeg'});
    });
  }
  function open(u){
    current=u;
    document.getElementById('sharePreview').src=u;
    var txt=encodeURIComponent(shareText+'\n'+pageUrl());
    document.getElementById('shareWa').href='https://wa.me/?text='+txt;
    document.getElementById('shareFb').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(pageUrl());
    document.getElementById('shareX').href='https://twitter.com/intent/tweet?text='+txt;
    var dl=document.getElementById('shareDl'); dl.href=u; dl.setAttribute('download',fileName(u));
    sheet.classList.add('show'); sheet.setAttribute('aria-hidden','false');
  }
  function close(){sheet.classList.remove('show'); sheet.setAttribute('aria-hidden','true');}
  document.querySelectorAll('.g-share').forEach(function(btn){
    btn.addEventListener('click',function(e){
      e.stopPropagation();
      open(btn.closest('.g-item').dataset.full);
    });
  });
  document.getElementById('shareClose').addEventListener('click',close);
  sheet.addEventListener('click',function(e){if(e.target===sheet)close();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});
  // Phone share sheet with the photo itself: lets guests post straight to WhatsApp Status / Instagram Stories
  document.getElementById('shareNative').addEventListener('click',function(){
    var note=document.getElementById('shareNote'), u=current;
    getFile(u).then(function(file){
      if(navigator.canShare && navigator.canShare({files:[file]})){
        return navigator.share({files:[file],title:'Sneha & Vaishnav',text:shareText});
      }
      if(navigator.share) return navigator.share({title:'Sneha & Vaishnav',text:shareText,url:pageUrl()});
      note.innerHTML='Your browser can’t open the share menu. Tap <b>Save photo</b>, then add it to your Status or Story from your gallery.';
    }).catch(function(err){
      if(err && err.name==='AbortError') return;
      if(navigator.share) navigator.share({title:'Sneha & Vaishnav',text:shareText,url:pageUrl()}).catch(function(){});
      else note.innerHTML='Tap <b>Save photo</b>, then add it to your Status or Story from your gallery.';
    });
  });
  document.getElementById('shareCopy').addEventListener('click',function(){
    var note=document.getElementById('shareNote');
    (navigator.clipboard?navigator.clipboard.writeText(pageUrl()):Promise.reject())
      .then(function(){note.textContent='Invitation link copied ✦';})
      .catch(function(){note.textContent=pageUrl();});
  });
})();

/* ============================================================
   RSVP — saved to the couple's Google Sheet
   ============================================================ */
(function(){
  var form=document.getElementById('rsvpForm'); if(!form) return;
  var guestsWrap=document.getElementById('rsvpGuestsWrap');
  function attending(){return form.querySelector('input[name="rsvpAttend"]:checked').value==='yes';}
  function sync(){guestsWrap.style.display=attending()?'block':'none'; if(!attending())document.getElementById('rsvpGuests').value='';}
  form.querySelectorAll('input[name="rsvpAttend"]').forEach(function(r){r.addEventListener('change',sync);}); sync();
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var ok=document.getElementById('rsvpSuccessAlert'), bad=document.getElementById('rsvpErrorAlert'), btn=document.getElementById('rsvpSendBtn');
    ok.style.display=bad.style.display='none';
    var yes=attending();
    var data={type:'rsvp',name:document.getElementById('rsvpName').value.trim(),attending:yes?'Yes':'No',
      guests:yes?Math.max(1,parseInt(document.getElementById('rsvpGuests').value,10)||1):0,
      phone:document.getElementById('rsvpPhone').value.trim(),website:document.getElementById('rsvpHp').value};
    if(!data.name) return;
    var done=function(){
      ok.textContent=data.attending==='Yes'?'Thank you, '+data.name+'! We can’t wait to celebrate with you.':'Thank you for letting us know, '+data.name+'. You’ll be missed!';
      ok.style.display='block'; form.reset(); sync();
    };
    if(!sheetOnline()){ bad.textContent=SHEET_OFFLINE; bad.style.display='block'; return; }
    btn.disabled=true;
    sheetPost(data)
      .then(done)
      .catch(function(){bad.textContent='Could not send your RSVP just now. Please try again.'; bad.style.display='block';})
      .finally(function(){btn.disabled=false;});
  });
})();

/* ============================================================
   PERSONALISED GUEST NAME (link with guest=Name)
   ============================================================ */
(function(){
  var guest='';
  try{ guest=(new URLSearchParams(location.search).get('guest')||'').trim().slice(0,60); }catch(e){}
  if(!guest) return;
  var lg=document.getElementById('loaderGuest'); if(lg){lg.textContent=guest; lg.hidden=false;}
  var hd=document.getElementById('heroDear'); if(hd){hd.textContent='Dear '+guest+', you are invited'; hd.hidden=false;}
  document.title='Dear '+guest+' · '+document.title;
})();

/* ============================================================
   CALENDAR & SHARE section
   ============================================================ */
(function(){
  var input=document.getElementById('guestName'); if(!input) return;
  var note=document.getElementById('csNote');
  function base(){return location.origin+location.pathname;}
  function link(){var n=input.value.trim(); return n? base()+'?guest='+encodeURIComponent(n) : base();}
  function message(){
    var n=input.value.trim();
    return (n?'Dear '+n+', ':'')+'Sneha & Vaishnav warmly invite you to their wedding on Sunday, 20 December 2026, 12.15 PM at Ashoka Auditorium, Puthiyatheru, Kannur. View the invitation: '+link();
  }
  function refresh(){
    var m=encodeURIComponent(message()), l=encodeURIComponent(link());
    document.getElementById('csWa').href='https://wa.me/?text='+m;
    document.getElementById('csTg').href='https://t.me/share/url?url='+l+'&text='+encodeURIComponent(message().replace(link(),'').trim());
    document.getElementById('csFb').href='https://www.facebook.com/sharer/sharer.php?u='+l;
    document.getElementById('csX').href='https://twitter.com/intent/tweet?text='+m;
    document.getElementById('csMail').href='mailto:?subject='+encodeURIComponent('Wedding Invitation · Sneha & Vaishnav')+'&body='+m;
    document.getElementById('csSms').href='sms:?&body='+m;
  }
  input.addEventListener('input',refresh); refresh();
  document.getElementById('csShare').addEventListener('click',function(){
    if(navigator.share){
      navigator.share({title:'Sneha & Vaishnav · Wedding Invitation',text:message().replace(link(),'').trim(),url:link()}).catch(function(){});
    }else{
      window.open(document.getElementById('csWa').href,'_blank','noopener');
    }
  });
  document.getElementById('csCopy').addEventListener('click',function(){
    var l=link();
    (navigator.clipboard?navigator.clipboard.writeText(l):Promise.reject())
      .then(function(){note.textContent=input.value.trim()?'Personalised link for '+input.value.trim()+' copied ✦':'Invitation link copied ✦';})
      .catch(function(){note.textContent=l;});
  });
})();
