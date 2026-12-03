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
  $('welcome').hidden=false; $('daily').hidden=true; setSettings(false);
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
  $('welcome').hidden=true; $('profile-controls').hidden=false;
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
$('birthday-form').addEventListener('submit',async e=>{
  e.preventDefault();
  try{
    const candidate={birth:$('birthday').value,seed:profile?.seed||newSeed()};
    if(!validProfile(candidate)){
      status('Enter a valid birthday from 1901 to today.'); return;
    }
    const saved=persist(candidate);
    profile=candidate; edit=false; setSettings(false);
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
  if(profile)renderDaily();else showWelcome();
  setInterval(refresh,60000);
}catch{status('The local wisdom library could not be opened. Use HTTPS or localhost.');}
