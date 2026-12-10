'use strict';
const data=document.querySelector('#drafts');
const message=document.querySelector('#state');
const labels={
  "initializing": [
    "در حال خواندن لینک…",
    "Opening the draft link…"
  ],
  "notSet": [
    "صفحهٔ فرستنده هنوز راه‌اندازی نشده است.",
    "The sender page is not connected yet."
  ],
  "needLink": [
    "لینک کامل نامه را از مدیر بگیر.",
    "Ask the administrator for the full draft link."
  ],
  "gone": [
    "این لینک دیگر فعال نیست.",
    "This link is no longer active."
  ],
  "noDrafts": [
    "فعلاً نامهٔ آماده‌ای وجود ندارد.",
    "No drafts are available yet."
  ],
  "ready": [
    "روی نامه بزن. در برنامهٔ ایمیل گوشی، فقط ارسال را بزن.",
    "Tap a draft, then tap Send in your email app."
  ],
  "invalid": [
    "لینک قابل باز کردن نیست.",
    "This draft could not be opened."
  ],
  "failed": [
    "صفحه در دسترس نیست؛ کمی بعد دوباره امتحان کن.",
    "The page is unavailable. Try again shortly."
  ],
  "title": [
    "نامه‌های آماده",
    "Email drafts"
  ],
  "kicker": [
    "پیش‌نویس ایمیل",
    "DraftDesk sender page"
  ]
};
const toggler=document.querySelector('#language');
let lang='fa', status='initializing';
try { if(localStorage.getItem('draftdesk-language')==='en') lang='en'; } catch {}
function show(next=status){
  status=next;
  const slot=lang==='en'?1:0;
  document.documentElement.lang=lang;
  document.documentElement.dir=lang==='en'?'ltr':'rtl';
  document.title=labels.title[slot];
  document.querySelector('#heading').textContent=labels.title[slot];
  document.querySelector('#kicker').textContent=labels.kicker[slot];
  message.textContent=labels[status][slot];
  const listLink=document.querySelector('#bio-link');
  if(listLink){listLink.hidden=!['needLink','gone','invalid','failed'].includes(status);listLink.textContent=lang==='en'?'See all letters':'دیدن فهرست نامه‌ها';}
  toggler.textContent=lang==='en'?'فارسی':'English';
  toggler.lang=lang==='en'?'fa':'en';
}
toggler.addEventListener('click',()=>{lang=lang==='en'?'fa':'en';try { localStorage.setItem('draftdesk-language',lang); } catch {}show();});
show();
const gateway=document.querySelector('meta[name="draftdesk-gateway"]')?.content;
const tok=/^[A-Za-z0-9_-]{43}$/;
function readShare(href) {
  const u=new URL(href), hash=new URLSearchParams(u.hash.slice(1)), values=[];
  for(const key of ['d','#d','%23d']){
    const matches=u.searchParams.getAll(key);
    if(matches.length===1)values.push(matches[0]);
  }
  values.push(hash.get('d'));
  let path=u.pathname;
  for(let i=0;i<2;i++){
    try{const decoded=decodeURIComponent(path);if(decoded===path)break;path=decoded;}catch{break;}
  }
  const old=path.match(/^\/#d=([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.[A-Za-z0-9_-]{43})\/?$/);
  if(old)values.push(old[1]);
  const pair=/^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.([A-Za-z0-9_-]{43})$/;
  for(const value of values){const m=pair.exec(value||'');if(m)return {kind:'d',id:m[1],token:m[2]};}
  const portal=hash.get('s');
  return tok.test(portal||'')?{kind:'s',token:portal}:null;
}
function clickNote(id,token,origin){
  const vals=new URLSearchParams({id,token});const endpoint=origin+'/click';
  fetch(endpoint,{method:'POST',mode:'cors',body:vals,keepalive:true,credentials:'omit'}).catch(()=>{});
}
async function start(){
  if(!gateway||!gateway.startsWith('https://')){show('notSet');return;}
  const origin=new URL(gateway).origin, link=readShare(location.href);
  if(!link){show('needLink');return;}
  const body=new URLSearchParams(link);
  const r=await fetch(origin+'/open',{method:'POST',body,cache:'no-store',credentials:'omit',redirect:'error'});
  if(!r.ok){show('gone');return;}
  const res=await r.json();
  if(!Array.isArray(res.letters)||!res.letters.length){show('noDrafts');return;}
  for(const t of res.letters){
    if(!t||typeof t.uri!=='string'||!t.uri.startsWith('mailto:'))continue;
    const a=document.createElement('a');a.className='draft';a.href=t.uri;a.dir='auto';a.textContent=t.title+' · '+t.subject;a.setAttribute('rel','noreferrer');
    a.addEventListener('click',e=>{if(e.isTrusted&&e.button===0&&tok.test(t.clickToken))clickNote(t.id,t.clickToken,origin);});
    data.append(a);
  }
  show(data.childElementCount?'ready':'invalid');
}
start().catch(()=>{show('failed');});
