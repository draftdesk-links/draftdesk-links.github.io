'use strict';
const heading=document.querySelector('#heading'), state=document.querySelector('#state'), list=document.querySelector('#drafts'), toggle=document.querySelector('#language'), retry=document.querySelector('#retry');
const T={title:['نامه‌ها','Letters'],loading:['در حال دریافت نامه‌ها…','Loading letters…'],empty:['هنوز نامه‌ای در این صفحه منتشر نشده.','No letters have been published yet.'],ready:['روی هر نامه بزن تا پیش‌نویس آن باز شود.','Tap a letter to open its draft.'],failed:['فهرست نامه‌ها بارگیری نشد.','The letter list could not load.'],retry:['تلاش دوباره','Try again']};
let en=false,status='loading',cards=[],active=null;
const gateway=new URL(document.querySelector('meta[name="draftdesk-gateway"]').content).origin;
const proofFormat=/^[A-Za-z0-9_-]{43}$/;
const composition={
 opening:['در حال آماده کردن پیش‌نویس…','Preparing the draft…'],
 fallback:['اگه برنامهٔ ایمیل باز نشد، از این دکمه استفاده کن.','If your email app did not open, use this button.'],
 open:['باز کردن در برنامهٔ ایمیل','Open in email app'],
 expired:['این نامه دیگر فعال نیست.','This letter is no longer active.'],
 unavailable:['پیش‌نویس باز نشد. دوباره روی همین نامه بزن.','Could not open the draft. Tap this letter to try again.']
};
const label=k=>composition[k][en?1:0];
function paintCompose(li){
  const section=li.querySelector('.composebox');
  if(!section)return;
  const same=active&&active.li===li;
  const hint=section.querySelector('p'), direct=section.querySelector('a');
  section.hidden=!same;
  if(!same){hint.textContent=''; direct.hidden=true; direct.removeAttribute('href');return;}
  hint.textContent=label(active.phase);
  direct.hidden=active.phase!=='fallback';
  direct.textContent=label('open');
  if(direct.hidden)direct.removeAttribute('href');
  else direct.href=active.uri;
}
function clearCompose(){
  if(!active)return;
  const old=active;active=null;
  old.controller.abort();clearTimeout(old.expire);
  paintCompose(old.li);
}
function clickNote(id,token){
  if(!proofFormat.test(token||''))return;
  fetch(gateway+'/click',{method:'POST',mode:'cors',body:new URLSearchParams({id,token}),credentials:'omit',keepalive:true})
    .catch(()=>{});
}
async function openDraft(card,li){
  if(active?.phase==='opening'&&active.li===li)return;
  clearCompose();
  const entry={li,phase:'opening',controller:new AbortController()};
  active=entry;paintCompose(li);
  const timeout=setTimeout(()=>entry.controller.abort(),8000);
  try{
    const r=await fetch(gateway+'/open',{
      method:'POST',mode:'cors',body:new URLSearchParams({kind:'d',id:card.id,token:card.token}),
      credentials:'omit',cache:'no-store',redirect:'error',signal:entry.controller.signal
    });
    if(active!==entry)return;
    if(r.status===404){entry.phase='expired';paintCompose(li);return;}
    if(!r.ok)throw new Error('Unavailable');
    const {letters}=await r.json();
    if(active!==entry)return;
    const draft=Array.isArray(letters)&&letters.length===1?letters[0]:null;
    if(!draft||draft.id!==card.id||typeof draft.uri!=='string'||!/^mailto:[^\s<>#]+$/i.test(draft.uri))throw new Error('Invalid draft');
    entry.uri=draft.uri;entry.phase='fallback';paintCompose(li);
    // This is one letter selection, not a sent email. The fallback is the same selection.
    clickNote(card.id,draft.clickToken);
    entry.expire=setTimeout(()=>{if(active===entry)clearCompose();},60000);
    if(!document.hidden&&navigator.userActivation?.isActive!==false)li.querySelector('.composebox a').click();
  }catch{
    if(active===entry&&entry.phase!=='fallback'){entry.phase='unavailable';paintCompose(li);}
  }finally{clearTimeout(timeout);}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearCompose();});
window.addEventListener('pagehide',clearCompose);
try{en=localStorage.getItem('draftdesk-language')==='en';}catch{}
const tr=k=>T[k][en?1:0];
const svgUri='http://www.w3.org/2000/svg';
function icon(){
  const svg=document.createElementNS(svgUri,'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  const path=document.createElementNS(svgUri,'path');
  path.setAttribute('d','M4 5.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Zm0 2 8 6 8-6');
  svg.append(path);
  return svg;
}
function paint(){
  document.documentElement.lang=en?'en':'fa';document.documentElement.dir=en?'ltr':'rtl';
  document.title=tr('title')+' | DraftDesk';heading.textContent=tr('title');state.textContent=tr(status);
  toggle.lang=en?'fa':'en';toggle.textContent=en?'فارسی':'English';retry.textContent=tr('retry');
  retry.hidden=status!=='failed';list.hidden=cards.length===0;
  list.replaceChildren();
  for(const card of cards){
    const li=document.createElement('li'),a=document.createElement('a'), thumb=document.createElement('span'), wrap=document.createElement('div'), name=document.createElement('strong'), desc=document.createElement('span'), chev=document.createElement('span');
    li.className='item'; a.className='letter';a.href=card.href;
    thumb.className='thumb tone-'+(parseInt(card.id[0],16)%4);thumb.setAttribute('aria-hidden','true');thumb.append(icon());
    if(card.image){const img=document.createElement('img');img.alt='';img.decoding='async';img.loading='lazy';img.addEventListener('error',()=>img.remove(),{once:true});img.src=card.image;thumb.append(img);}
    wrap.className='lettertext';name.className='lettertitle';name.dir='auto';name.textContent=card.title;
    desc.className=card.description?'lettersub':'lettersub letterhost';desc.dir=card.description?'auto':'ltr';desc.textContent=card.description||new URL(card.href).hostname;
    chev.className='chevron';chev.setAttribute('aria-hidden','true');chev.textContent=en?'›':'‹';
    const compose=document.createElement('div'),hint=document.createElement('p'),direct=document.createElement('a');
    compose.className='composebox';compose.hidden=true;hint.setAttribute('role','status');direct.hidden=true;direct.rel='noreferrer';
    a.rel='noreferrer';
    a.addEventListener('click',e=>{
      if(!e.isTrusted||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
      e.preventDefault();void openDraft(card,li);
    });
    compose.append(hint,direct);
    wrap.append(name,desc);a.append(thumb,wrap,chev);li.append(a,compose);list.append(li);
  }
}
toggle.addEventListener('click',()=>{en=!en;try{localStorage.setItem('draftdesk-language',en?'en':'fa');}catch{}clearCompose();paint();});
retry.addEventListener('click',()=>{if(status==='failed')void run();});
async function run(){
 clearCompose();status='loading';cards=[];paint();
 try{
  const r=await fetch(gateway+'/bio',{method:'POST',mode:'cors',body:new URLSearchParams({kind:'bio'}),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new Error('Unavailable');
  const {links}=await r.json();if(!Array.isArray(links))throw new Error('Invalid result');
  for(const x of links.slice(0,300)){
   if(!x||typeof x.title!=='string'||typeof x.link!=='string')continue;
   let u;try{u=new URL(x.link,location.origin);}catch{continue;}
   if(u.origin!==location.origin||u.username||u.password||u.pathname!=='/')continue;
   const queries=u.searchParams.getAll('d');
   const compound=queries.length===1&&[...u.searchParams].length===1&&!u.hash?queries[0]:
      (!u.search&&u.hash.startsWith('#d=')?u.hash.slice(3):'');
   const match=compound.match(/^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.([A-Za-z0-9_-]{43})$/);
   if(!match)continue;
   const image=typeof x.image==='string'&&x.image.length<=12032&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(x.image)?x.image:'';
   cards.push({id:match[1],token:match[2],href:u.href,title:x.title,description:typeof x.description==='string'?x.description:'',image});
  }
  status=cards.length?'ready':'empty';
 }catch{status='failed';}
 paint();
}
void run();
