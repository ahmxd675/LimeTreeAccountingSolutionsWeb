'use strict';
// Preserve the existing GA4 property on the public site only.
function track(...args){
 if(window.gtag)window.gtag(...args);
}
if(['limetreeaccounting.org','www.limetreeaccounting.org'].includes(location.hostname)
   &&document.querySelector('link[rel=canonical]')){
 const id='G-4HP6V1GTMG';
 window.dataLayer=window.dataLayer||[];
 window.gtag=function(){window.dataLayer.push(arguments)};
 track('js',new Date());
 track('config',id,{page_location:location.origin+location.pathname});
 const tag=document.createElement('script');
 tag.async=true;
 tag.src='https://www.googletagmanager.com/gtag/js?id='+id;
 document.head.append(tag);
 document.addEventListener('click',event=>{
  const a=event.target.closest('a[href^="tel:"],a[href^="mailto:"]');
  if(a)track('event',a.protocol==='tel:'?'phone_click':'email_click',{link_location:location.pathname,transport_type:'beacon'});
 });
}
const $=selector=>document.querySelector(selector);
const all=selector=>Array.from(document.querySelectorAll(selector));
const menu=$('#menu');
function openMenu(open){
 menu.setAttribute('aria-expanded',String(open));
 menu.setAttribute('aria-label',open?'Close menu':'Open menu');
 $('#primary').classList.toggle('open',open);
}
menu.onclick=()=>{
 const opening=menu.getAttribute('aria-expanded')!=='true';
 openMenu(opening);
 if(opening)$('#primary a').focus();
};
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){openMenu(false);menu.focus()}
});
for(const type of ['click','focusin'])document.addEventListener(type,event=>{if(!event.target.closest('header'))openMenu(false)});
let timer;
function announce(text){
 const notice=$('#notice');
 notice.textContent=text;
 clearTimeout(timer);
 timer=setTimeout(()=>notice.textContent='',2600);
}
if($('#play')){
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const motion=on=>{
  $('.art').classList.toggle('still',!on);
  $('#play').setAttribute('aria-label',on?'Pause animation':'Play animation');
 };
 motion(!media.matches);
 $('#play').onclick=()=>motion($('.art').classList.contains('still'));
 media.addEventListener('change',()=>motion(!media.matches));
}
const key='limetree.saved.v1';
function stored(){
 try{
  const entries=JSON.parse(localStorage.getItem(key)||'[]');
  return new Set(Array.isArray(entries)?entries.filter(s=>typeof s==='string'):[]);
 }catch{return new Set()}
}
let saved=stored();
let refresh=()=>{};
function mark(){
 all('[data-save]').forEach(button=>{
  const active=saved.has(button.dataset.save);
  button.setAttribute('aria-pressed',String(active));
  button.title=active?'Remove from saved':'Save for later';
 });
 if($('#saved'))$('#saved span').textContent=saved.size;
}
mark();
all('[data-save]').forEach(button=>button.onclick=()=>{
 const id=button.dataset.save,had=saved.has(id);
 const where=button.closest('[data-item]');
 const wasFiltered=$('#saved')?.getAttribute('aria-pressed')==='true';
 had?saved.delete(id):saved.add(id);
 let text=had?'Removed from saved':'Guide saved on this device';
 try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{text=had?'Removed from saved':'Saved for this page only. Storage is unavailable.'}
 mark();
 refresh();
 if(where&&wasFiltered&&had) ($('#saved')||$('#find')).focus({preventScroll:true});
 announce(text);
});
function syncSaved(){saved=stored();mark();refresh()}
addEventListener('storage',syncSaved);
addEventListener('pageshow',e=>{if(e.persisted)syncSaved()});

if($('.catalogue')){
 const field=$('#find'),sort=$('#sort'),savedButton=$('#saved');
 const cards=all('[data-item]'),chips=all('[data-category]'),grid=$('.tiles');
 const blog=!!savedButton;
 const initial=new URLSearchParams(location.search);
 let category=chips.some(c=>c.dataset.category===initial.get('topic'))?initial.get('topic'):'';
 let onlySaved=blog&&initial.has('saved');
 const batch=9;
 let limit=Math.max(batch,Math.min(cards.length,parseInt(initial.get('show'),10)||batch));
 field.value=initial.get('q')||'';
 if([...sort.options].some(o=>o.value===initial.get('sort')))sort.value=initial.get('sort');
 const normalise=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const index=new Map(cards.map(card=>[card,normalise([card.dataset.group,card.dataset.item,card.dataset.terms,card.textContent].join(' '))]));
 let previousSort='';
 refresh=()=>{
  const words=normalise(field.value).split(' ');
  const sorted=cards.slice();
  if(sort.value==='az')sorted.sort((a,b)=>a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent,'en-GB'));
  if(sort.value==='quick')sorted.sort((a,b)=>Number(a.dataset.minutes)-Number(b.dataset.minutes));
  if(sort.value==='old')sorted.sort((a,b)=>a.dataset.date.localeCompare(b.dataset.date));
  const matches=sorted.filter(c=>(!category||c.dataset.group===category)&&(!onlySaved||saved.has(c.dataset.item))&&words.every(w=>index.get(c).includes(w)));
  const shown=new Set(matches.slice(0,limit));
  cards.forEach(c=>c.hidden=!shown.has(c));
  if(previousSort!==sort.value){grid.replaceChildren(...sorted);previousSort=sort.value}
  const n=matches.length;
  $('#count').textContent=`${shown.size} of ${n} ${blog?(n===1?'guide':'guides'):(n===1?'service':'services')}`;
  const filtering=!!(field.value||category||onlySaved);
  $('#clear').hidden=!filtering&&sort.selectedIndex===0;
  $('#load').hidden=n<=limit;
  $('#load').textContent=`Show more ${blog?'guides':'services'}`;
  $('.empty').hidden=n>0;
  const noSaves=onlySaved&&!saved.size;
  $('.empty h3').textContent=noSaves?'No saved guides yet':'No matches found';
  $('.empty p').textContent=noSaves?'Use the bookmark on any guide to save it here on this device.':'Try a different search or clear the filters.';
  chips.forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.category===category)));
  if(blog){
   savedButton.setAttribute('aria-pressed',String(onlySaved));
   $('.features').hidden=onlySaved;
  }
  const u=new URL(location.href);
  for(const [key,value] of Object.entries({q:field.value,topic:category,saved:onlySaved?'1':'',sort:sort.selectedIndex?sort.value:'',show:limit>batch?limit:''})){
   if(value)u.searchParams.set(key,value);else u.searchParams.delete(key)
  }
  if(location.protocol!=='file:'&&u.href!==location.href)history.replaceState(null,'',u);
 };
 function changed(){limit=batch;refresh()}
 field.oninput=changed;
 sort.onchange=changed;
 chips.forEach(btn=>btn.onclick=()=>{category=btn.dataset.category;changed()});
 function reset(){field.value='';category='';onlySaved=false;sort.selectedIndex=0;changed();field.focus()}
 $('#clear').onclick=reset;
 $('#reset').onclick=reset;
 if(blog){
  savedButton.onclick=()=>{onlySaved=!onlySaved;field.value='';category='';changed()};
  const slides=all('.slide');
  let active=0;
  function go(step){
   active=(active+step+slides.length)%slides.length;
   slides.forEach((slide,i)=>slide.hidden=i!==active);
   const position=$('.stepper span');
   position.textContent=`${active+1} / ${slides.length}`;
   position.setAttribute('aria-label',position.textContent+' '+slides[active].querySelector('h2').textContent);
  }
  all('.stepper button').forEach((b,i)=>b.onclick=()=>go(i?1:-1));
  $('.features').onkeydown=e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)};
 }
 $('#load').onclick=()=>{
  const offset=limit;
  limit+=batch;refresh();
  const newLink=all('.tile:not([hidden]) a')[offset];
  newLink?.focus({preventScroll:true});
  newLink?.scrollIntoView({block:'nearest'});
 };
 refresh();
}
if($('aside')){
 const from=document.referrer?new URL(document.referrer):null;
 const back=$('[data-return]');
 if(from&&from.origin===location.origin&&from.pathname===back.pathname)back.href=from.href;
 const nav=$('aside details');
 if(matchMedia('(max-width:760px)').matches)nav.open=false;
 const progress=$('#progress'),article=$('.body');
 const sections=all('aside nav a').map(a=>[a,document.getElementById(decodeURIComponent(a.hash.slice(1)))]).filter(pair=>pair[1]);
 progress.hidden=false;
 let current,frame;
 function update(){
  frame=0;
  const box=article.getBoundingClientRect();
  const scale=(window.scrollY/(window.scrollY+box.bottom-innerHeight));
  progress.style.transform=`scaleX(${Math.min(1,Math.max(0,scale||0))})`;
  const active=sections.filter(([,h])=>h.getBoundingClientRect().top<=120).pop()?.[0];
  if(active!==current){
   current?.removeAttribute('aria-current');
   current=active;
   current?.setAttribute('aria-current','location');
  }
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(update)}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);update();
 $('.share').onclick=async()=>{
  const href=location.origin+location.pathname;
  try{await navigator.clipboard.writeText(href);announce('Link copied')}
  catch{window.prompt('Copy this link',href)}
 };
}
if($('.contact form')){
 const form=$('form'),status=$('#form-status'),send=form.querySelector('button'),message=form.elements.message;
 const choice=new URLSearchParams(location.search).get('service');
 if([...form.elements.service.options].some(o=>o.value===choice))form.elements.service.value=choice;
 message.oninput=()=>message.setCustomValidity(message.value.trim()?'':'Enter a message.');
 form.onsubmit=async e=>{
  e.preventDefault();
  if(send.disabled)return;
  message.oninput();if(!form.reportValidity())return;
  send.disabled=true;status.textContent='Sending your enquiry…';
  try{
   const response=await fetch(form.action,{method:'POST',headers:{Accept:'application/json'},body:new FormData(form),signal:AbortSignal.timeout(18000)});
   if(!response.ok)throw Error();
   form.reset();message.setCustomValidity('');
   status.textContent='Thank you. Your enquiry has been sent to LimeTree.';
   track('event','generate_lead',{event_category:'contact'});
  }catch{
   status.textContent='We couldn’t confirm delivery. Your details are still here. Please retry or call 07800 874306.';
  }finally{send.disabled=false}
 };
}
document.documentElement.classList.add('ready');
