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
  toggler.textContent=lang==='en'?'فارسی':'English';
  toggler.lang=lang==='en'?'fa':'en';
}
toggler.addEventListener('click',()=>{lang=lang==='en'?'fa':'en';try { localStorage.setItem('draftdesk-language',lang); } catch {}show();});
show();
const gateway=document.querySelector('meta[name="draftdesk-gateway"]')?.content;
const share=new URLSearchParams(location.hash.slice(1)), draft=share.get('d'), portal=share.get('s'), tok=/^[A-Za-z0-9_-]{43}$/;
function clickNote(id,token,origin){
  const vals=new URLSearchParams({id,token});const endpoint=origin+'/click';
  fetch(endpoint,{method:'POST',mode:'cors',body:vals,keepalive:true,credentials:'omit'}).catch(()=>{});
}
async function start(){
  if(!gateway||!gateway.startsWith('https://')){show('notSet');return;}
  const origin=new URL(gateway).origin;let body;
  if(draft&&/^[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/.test(draft)){const [id,token]=draft.split('.');body=new URLSearchParams({kind:'d',id,token});}
  else if(portal&&tok.test(portal))body=new URLSearchParams({kind:'s',token:portal});
  else{show('needLink');return;}
  const r=await fetch(origin+'/open',{method:'POST',body,cache:'no-store',credentials:'omit',redirect:'error'});
  if(!r.ok){show('gone');return;}
  const res=await r.json();
  if(!Array.isArray(res.letters)||!res.letters.length){show('noDrafts');return;}
  for(const t of res.letters){
    if(typeof t.uri!=='string'||new URL(t.uri).protocol!=='mailto:')continue;
    const a=document.createElement('a');a.className='draft';a.href=t.uri;a.dir='auto';a.textContent=t.title+' · '+t.subject;
    a.addEventListener('click',e=>{if(e.isTrusted&&e.button===0&&tok.test(t.clickToken))clickNote(t.id,t.clickToken,origin);});
    data.append(a);
  }
  show(data.childElementCount?'ready':'invalid');
}
start().catch(()=>{show('failed');});
