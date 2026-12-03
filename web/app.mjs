import data from './wisdom-data.mjs';
import {WisdomLibrary,civilDate,validProfile,newSeed,translate,formatQuote} from './engine.mjs';

const $ = id => document.getElementById(id);
const key = 'babunivibez.profile.v1';
const languageKey = 'babunivibez.language.v1';
const supported = ['en','de','sv','fr','lt','es'];
let locale='en';
try{const saved=localStorage.getItem(languageKey);if(supported.includes(saved))locale=saved;}catch{}
const labels=[...document.querySelectorAll('[data-i18n]')].map(node=>[node,node.textContent]);
const t=text=>translate(text,locale);
// Gentle motion: fades instead of pop-ins, skipped entirely when the system asks for reduced motion.
const FADE=200;
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const leaving=new WeakMap();
function reveal(node,show){
  clearTimeout(leaving.get(node)); node.classList.remove('leaving');
  if(show||node.hidden||calm()){node.hidden=!show;return;}
  node.classList.add('leaving');
  leaving.set(node,setTimeout(()=>{node.classList.remove('leaving');node.hidden=true;},FADE));
}
function closeDialog(dialog){
  if(!dialog.open||dialog.classList.contains('closing'))return;
  if(calm()){dialog.close();return;}
  dialog.classList.add('closing');
  leaving.set(dialog,setTimeout(()=>{dialog.classList.remove('closing');if(dialog.open)dialog.close();},FADE));
}
function openDialog(dialog){
  clearTimeout(leaving.get(dialog)); dialog.classList.remove('closing');
  if(!dialog.open)dialog.showModal();
}
let settingsOpen=false;
function setSettings(open){
  settingsOpen=open;
  for(const id of ['settings','settings-header','settings-info'])reveal($(id),open);
  $('settings-button').setAttribute('aria-expanded',String(open));
  $('profile-controls').hidden=!profile||edit;
  if(open)showReminderControls();
  if(open)requestAnimationFrame(()=>{if(settingsOpen)$('settings').scrollIntoView({block:'nearest'});});
}

function applyLanguage(){
  document.documentElement.lang=locale;
  $('language').value=locale;
  for(const [node,original] of labels){
    if(node.id==='offline-state'||node.id==='status'||node.id==='details-title')continue;
    node.textContent=t(original);
  }
  for(const node of document.querySelectorAll('[data-i18n-label]')){
    const label=t(node.dataset.i18nLabel);node.setAttribute('aria-label',label);node.title=label;
  }
  document.title=t('BabuniVibez — A little wisdom for every day');
  window.dispatchEvent(new Event('vibez-language'));
}
function setLocale(next){
  locale=supported.includes(next)?next:'en';
  $('language').value=locale;
  try{localStorage.setItem(languageKey,locale);}catch{}
  // With a daily message on screen, the new language crossfades in together with the new text.
  if(profile&&!edit)renderDaily();else{applyLanguage();status('');}
}
$('language').addEventListener('change',()=>setLocale($('language').value));
function stepLocale(step){
  const at=supported.indexOf(locale);
  setLocale(supported[(at+step+supported.length)%supported.length]);
}
$('language-prev').addEventListener('click',()=>stepLocale(-1));
$('language-next').addEventListener('click',()=>stepLocale(1));
let library, profile = null, current = null, edit = false, renderedDay = '', revision = 0;
const status = text => { $('status').classList.remove('boot'); $('status').textContent = t(text); $('status').hidden = !text; };
function readProfile() {
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    return validProfile(saved)?{birth:saved.birth,seed:saved.seed}:null;
  } catch { return null; }
}
function persist(p) {
  try { localStorage.setItem(key,JSON.stringify(p)); return true; }
  catch { return false; }
}
function showWelcome(isEdit=false) {
  ++revision;
  edit=isEdit; current=null; renderedDay='';
  $('daily').classList.remove('fading'); $('daily').removeAttribute('aria-busy');
  $('today').textContent=''; $('message').textContent='';
  showField('reflection','');
  $('details-body').replaceChildren();
  if($('details').open)$('details').close();
  $('details').classList.remove('closing');
  $('welcome').hidden=false; $('daily').hidden=true; $('reminder-step').hidden=true; setSettings(false);
  $('birthday').max=civilDate();
  $('birthday').value=isEdit?profile.birth:'';
  $('cancel-edit').hidden=!isEdit;
  status('');
}
function showField(id,value) {
  $(id).textContent=value||''; $(id).hidden=!value;
}
// A message already on screen fades out, changes and fades back in (new language, new day).
// A first render rises in. The busy status appears only if the calculation is noticeably slow.
async function renderDaily(note='') {
  if(!profile || edit) return;
  const token=++revision, day=civilDate(), box=$('daily'), shown=!box.hidden;
  box.setAttribute('aria-busy','true');
  $('welcome').hidden=true; $('reminder-step').hidden=true; $('profile-controls').hidden=false;
  const slow=setTimeout(()=>{if(token===revision)status('Preparing your daily wisdom…');},400);
  try {
    const message=await library.daily(profile.birth,day,profile.seed,locale);
    if(token!==revision)return;
    if(shown&&!calm()){box.classList.add('fading');await wait(FADE);if(token!==revision)return;}
    if(document.documentElement.lang!==locale)applyLanguage();
    current=message; renderedDay=day;
    $('today').textContent=new Intl.DateTimeFormat(locale,{dateStyle:'full'}).format(new Date());
    $('message').textContent=message.quote?formatQuote(message.quote,locale):message.text;
    showField('reflection',message.reflection);
    box.hidden=false; box.classList.remove('fading'); box.removeAttribute('aria-busy'); status(note);
    if(reminder?.on)stashNotes();
  } catch {
    if(token===revision){
      box.classList.remove('fading'); box.removeAttribute('aria-busy');
      status('Your daily message could not be calculated. Check the date or local profile.');
    }
  } finally { clearTimeout(slow); }
}
function showDetails(title,sources,locator='') {
  $('details-title').textContent=t(title);
  $('details-body').replaceChildren();
  for(const s of sources){
    const article=document.createElement('article');
    const heading=document.createElement('h3');
    heading.textContent=t(s.title);
    article.append(heading);
    for(const text of [t(s.author),t(s.tradition),t(s.edition),t(current?.source && s.id!==current.source.id?'':locator),t(s.rights),s.url, ...(t(s.title)!==s.title?[t('Original source title')+': '+s.title]:[])]){
      if(!text)continue;
      const p=document.createElement('p'); p.textContent=text; article.append(p);
    }
    if(current?.translatedQuote && title==='Source' && current.source?.id===s.id){
      const p=document.createElement('p');p.textContent=t('Translated from the recorded English edition by BabuniVibez / ChatGPT.');article.append(p);
      const original=document.createElement('p');original.textContent=t('Recorded source wording')+': ';const wording=document.createElement('span');wording.lang='en';wording.textContent=data.texts.find(r=>r.id===current.ids[0]).text;original.append(wording);article.append(original);
    }
    $('details-body').append(article);
  }
  openDialog($('details'));
  $('details-body').scrollTop=0;
}
// Daily reminder (D015). The server stores only the push address, time and time zone and sends
// a content-free wake-up. The text shown in the notification is calculated here, on the device,
// for the next weeks and kept in local IndexedDB, where the service worker reads it.
const reminderKey='babunivibez.reminder.v1';
const STASH_DAYS=60;
let reminder=null, stashToken=0, reminderBusy=false;
try{const saved=JSON.parse(localStorage.getItem(reminderKey));if(saved&&typeof saved.on==='boolean')reminder={on:saved.on,time:/^\d\d:\d\d$/.test(saved.time)?saved.time:'08:00',zone:saved.zone||'',endpoint:saved.endpoint||''};}catch{}
const pushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&'indexedDB' in window;
const installedApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const timeZone=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch{return 'UTC';}};
function saveReminder(value){
  reminder=value;
  try{value?localStorage.setItem(reminderKey,JSON.stringify(value)):localStorage.removeItem(reminderKey);}catch{}
  showReminderControls();
}
function notes(write){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('babunivibez',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('notes');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result, tx=db.transaction('notes','readwrite'), store=tx.objectStore('notes');
      write===null?store.delete('daily'):store.put(write,'daily');
      tx.oncomplete=()=>{db.close();resolve();}; tx.onerror=()=>{db.close();reject(tx.error);};
    };
  });
}
function notificationText(message){
  if(!message.quote)return message.text;
  return formatQuote(message.quote,locale)+(message.source?' — '+t(message.source.author):'')+'\n'+message.reflection;
}
async function stashNotes(){
  if(!profile||!pushSupported())return;
  const token=++stashToken, days={}, start=new Date();
  try{
    for(let i=0;i<STASH_DAYS;i++){
      const date=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i,12);
      const day=civilDate(date);
      days[day]=notificationText(await library.daily(profile.birth,day,profile.seed,locale));
      if(token!==stashToken)return;
    }
    await notes({title:'BabuniVibez',fallback:t('Your daily wisdom is waiting.'),lang:locale,days});
  }catch{}
}
function fromBase64url(text){
  const raw=atob(text.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-text.length%4)%4));
  return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
async function api(method,body){
  const response=await fetch('./api/push/subscription',{method,body:JSON.stringify(body),
    headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
  if(!response.ok)throw new Error('Reminder service '+response.status);
}
async function subscribe(time){
  const registration=await navigator.serviceWorker.ready;
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription){
    const response=await fetch('./api/push/key',{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
    if(!response.ok)throw new Error('Reminder key unavailable');
    const {key}=await response.json();
    subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:fromBase64url(key)});
  }
  const {endpoint,keys}=subscription.toJSON(), zone=timeZone();
  await api('PUT',{endpoint,keys:{p256dh:keys.p256dh,auth:keys.auth},time,zone});
  saveReminder({on:true,time,zone,endpoint});
  await stashNotes();
}
// Must run directly from a tap: the permission prompt is the first awaited step.
async function enableReminder(time){
  if(reminderBusy)return '';
  reminderBusy=true;
  let note='Reminder saved.';
  try{
    if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted'){
      note='Notifications are blocked. Allow them for BabuniVibez in your device settings.';
    }else{
      status('Setting up reminder…');
      await subscribe(time);
    }
  }catch{
    note='The reminder could not be set up. Check your connection and try again.';
  }
  reminderBusy=false; showReminderControls(); status(note);
  return note;
}
async function disableReminder(quiet=false){
  reminderBusy=true;
  try{
    const subscription=pushSupported()?await (await navigator.serviceWorker.ready).pushManager.getSubscription():null;
    // Unsubscribing locally is enough on its own: the push service then reports the address as
    // gone and the server deletes it. The explicit delete just makes that immediate.
    if(subscription){try{await api('DELETE',{endpoint:subscription.endpoint});}catch{} await subscription.unsubscribe();}
  }catch{}
  try{await notes(null);}catch{}
  reminderBusy=false;
  saveReminder(reminder?{...reminder,on:false}:{on:false,time:'08:00',zone:'',endpoint:''});
  if(!quiet)status('Reminder turned off.');
}
// On every start: keep the server's time zone and address current and refresh the stored texts.
async function syncReminder(){
  if(!reminder?.on||!pushSupported())return;
  if(Notification.permission==='denied'){disableReminder(true);return;}
  if(Notification.permission!=='granted')return;
  try{
    const subscription=await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if(!subscription||subscription.endpoint!==reminder.endpoint||reminder.zone!==timeZone())await subscribe(reminder.time);
  }catch{}
}
function showReminderControls(){
  const available=pushSupported(), installed=installedApp(), on=!!reminder?.on;
  $('reminder-toggle').checked=on;
  $('reminder-toggle').disabled=reminderBusy||!available||(!installed&&!on);
  $('reminder-time').value=reminder?.time||'08:00';
  $('reminder-time').disabled=reminderBusy;
  $('reminder-time-row').hidden=!on;
  $('reminder-install').hidden=!available||installed||on;
  $('reminder-unsupported').hidden=available;
}
const offerReminder=()=>!reminder&&pushSupported()&&installedApp();
function showReminderStep(){
  ++revision;
  $('welcome').hidden=true; $('daily').hidden=true;
  $('reminder-choice').hidden=false; $('reminder-form').hidden=true;
  $('reminder-step').hidden=false; status('');
  $('reminder-yes').focus();
}
function skipReminder(){saveReminder({on:false,time:'08:00',zone:'',endpoint:''});renderDaily();}
$('reminder-yes').addEventListener('click',()=>{
  $('reminder-choice').hidden=true; $('reminder-form').hidden=false; $('reminder-start-time').focus();
});
$('reminder-no').addEventListener('click',skipReminder);
$('reminder-skip').addEventListener('click',skipReminder);
$('reminder-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const time=$('reminder-start-time').value;
  if(!/^\d\d:\d\d$/.test(time))return;
  const note=await enableReminder(time);
  if(!reminder)saveReminder({on:false,time,zone:'',endpoint:''});
  await renderDaily(note);
});
$('reminder-toggle').addEventListener('change',()=>{
  if($('reminder-toggle').checked)enableReminder($('reminder-time').value||'08:00');
  else disableReminder();
});
$('reminder-time').addEventListener('change',()=>{
  const time=$('reminder-time').value;
  if(reminder?.on&&/^\d\d:\d\d$/.test(time)&&time!==reminder.time)enableReminder(time);
});
window.addEventListener('vibez-language',()=>{if(reminder?.on)stashNotes();});
$('birthday-form').addEventListener('submit',async e=>{
  e.preventDefault();
  try{
    const candidate={birth:$('birthday').value,seed:profile?.seed||newSeed()};
    if(!validProfile(candidate)){
      status('Enter a valid birthday from 1901 to today.'); return;
    }
    const saved=persist(candidate);
    profile=candidate; edit=false; setSettings(false);
    if(saved&&offerReminder()){showReminderStep();return;}
    await renderDaily(saved?'':'Browser storage is unavailable. This profile will last only for this session.');
  }catch{status('Secure local calculation is unavailable. Use HTTPS or localhost.');}
});
$('settings-button').addEventListener('click',()=>setSettings(!settingsOpen));
$('edit').addEventListener('click',()=>{setSettings(false);showWelcome(true);$('birthday').focus();});
$('cancel-edit').addEventListener('click',()=>{edit=false;renderDaily();});
$('erase').addEventListener('click',()=>{
  try{
    localStorage.removeItem(key);
    if(localStorage.getItem(key)!==null)throw new Error('Storage not cleared');
  }catch{
    setSettings(false); status('The saved profile could not be erased. Clear this site’s data in your browser.'); return;
  }
  profile=null; setSettings(false); showWelcome(); status('Local profile erased.');
  if(reminder){disableReminder(true).finally(()=>saveReminder(null));}
});
$('copy').addEventListener('click',async()=>{
  if(!current)return;
  try {
    const text=current.text+(current.source?(current.quote?'\n— ':'\n'+t('Inspired by')+' ')+t(current.source.author)+(current.translatedQuote?'\n'+t('Translated from the recorded English edition by BabuniVibez / ChatGPT.'):''):'');
    await navigator.clipboard.writeText(text);
    status('Copied.');
    const copied=current;setTimeout(()=>{if(current===copied&&$('status').textContent===t('Copied.'))status('');},1800);
  }catch{status('Clipboard unavailable. You can select and copy the message.');}
});
$('source').addEventListener('click',()=>{
  if(!current)return;
  // Original messages and compositions have provenance too. Preserve every selected source.
  const entries=current.ids.map(id=>data.texts.find(r=>r.id===id)).filter(Boolean);
  const sources=[...new Set(entries.map(r=>r.source_id))].map(id=>data.sources.find(s=>s.id===id)).filter(Boolean);
  if(current.source)showDetails('Source',[current.source,...sources.filter(s=>s.id!==current.source.id)],current.locator);
  else showDetails('Source',sources,entries.length===1?entries[0].locator:'');
});
$('credits').addEventListener('click',()=>showDetails('About & sources',data.sources));
document.querySelectorAll('dialog .close').forEach(button=>button.addEventListener('click',()=>closeDialog(button.closest('dialog'))));
$('details').addEventListener('cancel',event=>{event.preventDefault();closeDialog($('details'));});
function refresh(){
  if(profile&&!edit&&renderedDay!==civilDate()&&!document.hidden)renderDaily();
}
document.addEventListener('visibilitychange',refresh);
window.addEventListener('focus',refresh);
window.addEventListener('storage',e=>{
  if(e.key!==key&&e.key!==null)return;
  profile=readProfile();edit=false;
  setSettings(false);
  if(profile)renderDaily();else showWelcome();
});
try{
  if(!globalThis.crypto?.subtle)throw new Error('Secure context required');
  library=new WisdomLibrary(data);
  applyLanguage();
  profile=readProfile();
  showReminderControls();
  if(profile){renderDaily();syncReminder();}else showWelcome();
  setInterval(refresh,60000);
}catch{status('The local wisdom library could not be opened. Use HTTPS or localhost.');}
