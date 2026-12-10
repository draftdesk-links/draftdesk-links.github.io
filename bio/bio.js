'use strict';
const heading=document.querySelector('#heading'), state=document.querySelector('#state'), list=document.querySelector('#drafts'), toggle=document.querySelector('#language'), retry=document.querySelector('#retry');
const T={title:['نامه‌ها','Letters'],loading:['در حال دریافت نامه‌ها…','Loading letters…'],empty:['هنوز نامه‌ای در این صفحه منتشر نشده.','No letters have been published yet.'],ready:['روی هر نامه بزن تا پیش‌نویس آن باز شود.','Tap a letter to open its draft.'],failed:['فهرست نامه‌ها بارگیری نشد.','The letter list could not load.'],retry:['تلاش دوباره','Try again']};
let en=false,status='loading',cards=[];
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
    wrap.append(name,desc);a.append(thumb,wrap,chev);li.append(a);list.append(li);
  }
}
toggle.addEventListener('click',()=>{en=!en;try{localStorage.setItem('draftdesk-language',en?'en':'fa');}catch{}paint();});
retry.addEventListener('click',()=>{if(status==='failed')void run();});
async function run(){
 status='loading';cards=[];paint();
 try{
  const gateway=document.querySelector('meta[name="draftdesk-gateway"]').content;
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
   const match=compound.match(/^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.[A-Za-z0-9_-]{43}$/);
   if(!match)continue;
   const image=typeof x.image==='string'&&x.image.length<=12032&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(x.image)?x.image:'';
   cards.push({id:match[1],href:u.href,title:x.title,description:typeof x.description==='string'?x.description:'',image});
  }
  status=cards.length?'ready':'empty';
 }catch{status='failed';}
 paint();
}
void run();
