'use strict';
const heading=document.querySelector('#heading'), state=document.querySelector('#state'), list=document.querySelector('#drafts'), toggle=document.querySelector('#language');
const T={title:['لینک‌های بیو','Bio links'],loading:['در حال دریافت لینک‌ها…','Loading links…'],empty:['هنوز نامه‌ای برای این صفحه منتشر نشده.','No drafts have been published to this page yet.'],ready:['نامه‌ای را انتخاب کن و در برنامهٔ ایمیل خودت باز کن.','Choose a draft to open it in your email app.'],failed:['صفحه در دسترس نیست؛ کمی بعد دوباره امتحان کن.','The page is unavailable. Try again shortly.'],open:['باز کردن نامه','Open draft'],description:['با متن و گیرنده‌های از پیش تنظیم‌شده','Opens with the message and recipients filled in']};
let en=false, status='loading', cards=[];
try{en=localStorage.getItem('draftdesk-language')==='en';}catch{}
const tr=k=>T[k][en?1:0];
function paint(){
  document.documentElement.lang=en?'en':'fa';document.documentElement.dir=en?'ltr':'rtl';
  document.title=tr('title')+' | DraftDesk';heading.textContent=tr('title');state.textContent=tr(status);
  toggle.lang=en?'fa':'en';toggle.textContent=en?'فارسی':'English';
  list.replaceChildren();
  for(const card of cards){
    const a=document.createElement('a'), wrap=document.createElement('span'), name=document.createElement('strong'), desc=document.createElement('span'), label=document.createElement('span');
    a.href=card.href;a.className='draft biocard';wrap.className='draftbody';name.dir='auto';desc.dir='auto';desc.className='subject';label.className='tag';
    name.textContent=card.title;desc.textContent=card.description||tr('description');label.textContent=tr('open');
    wrap.append(name,desc);a.append(wrap,label);list.append(a);
  }
}
toggle.addEventListener('click',()=>{en=!en;try{localStorage.setItem('draftdesk-language',en?'en':'fa');}catch{}paint();});
paint();
async function run(){
 const gateway=document.querySelector('meta[name="draftdesk-gateway"]').content;
 const r=await fetch(gateway+'/bio',{method:'POST',mode:'cors',body:new URLSearchParams({kind:'bio'}),credentials:'omit',cache:'no-store',redirect:'error'});
 if(!r.ok)throw new Error('Unavailable');
 const {links}=await r.json();
 if(!Array.isArray(links))throw new Error('Invalid result');
 for(const x of links.slice(0,300)){
   if(!x||typeof x.title!=='string'||typeof x.link!=='string')continue;
   const u=new URL(x.link,location.origin);
   if(u.origin!==location.origin||u.pathname!=='/'||u.search||!/^#d=[a-f0-9-]{36}\.[A-Za-z0-9_-]{43}$/.test(u.hash))continue;
   cards.push({href:u.href,title:x.title,description:typeof x.description==='string'?x.description:''});
 }
 status=cards.length?'ready':'empty';paint();
}
run().catch(()=>{status='failed';paint();});
