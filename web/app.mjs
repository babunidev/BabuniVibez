import data from './wisdom-data.mjs';
import {WisdomLibrary,civilDate,validProfile,newSeed,translate,formatQuote} from './engine.mjs';

const $ = id => document.getElementById(id);
const key = 'babunivibez.profile.v1';
const languageKey = 'babunivibez.language.v1';
const supported = ['en','de','sv'];
let locale='en';
try{const saved=localStorage.getItem(languageKey);if(supported.includes(saved))locale=saved;}catch{}
const labels=[...document.querySelectorAll('[data-i18n]')].map(node=>[node,node.textContent]);
const t=text=>translate(text,locale);
function applyLanguage(){
  document.documentElement.lang=locale;
  $('language').value=locale;
  for(const [node,original] of labels){
    if(node.id==='offline-state'||node.id==='status'||node.id==='details-title')continue;
    node.textContent=t(original);
  }
  document.title=t('BabuniVibez — A little wisdom for every day');
  window.dispatchEvent(new Event('vibez-language'));
}
$('language').addEventListener('change',()=>{
  locale=supported.includes($('language').value)?$('language').value:'en';
  try{localStorage.setItem(languageKey,locale);}catch{}
  applyLanguage();
  if(profile&&!edit)renderDaily();else status('');
});
let library, profile = null, current = null, edit = false, renderedDay = '', revision = 0;
const status = text => { $('status').textContent = t(text); $('status').hidden = !text; };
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
  $('today').textContent=''; $('message').textContent='';
  showField('attribution',''); showField('reflection','');
  $('source').hidden=true; $('details-body').replaceChildren();
  if($('details').open)$('details').close();
  $('welcome').hidden=false; $('daily').hidden=true; $('settings-button').hidden=true;
  $('birthday').max=civilDate();
  $('birthday').value=isEdit?profile.birth:'';
  $('cancel-edit').hidden=!isEdit;
  status('');
}
function showField(id,value) {
  $(id).textContent=value||''; $(id).hidden=!value;
}
async function renderDaily(note='') {
  if(!profile || edit) return;
  const token=++revision, day=civilDate();
  $('welcome').hidden=true; $('daily').hidden=true; $('settings-button').hidden=false;
  status('Preparing your daily wisdom…');
  try {
    const message=await library.daily(profile.birth,day,profile.seed,locale);
    if(token!==revision)return;
    current=message; renderedDay=day;
    $('today').textContent=new Intl.DateTimeFormat(locale,{dateStyle:'full'}).format(new Date());
    $('message').textContent=message.quote?formatQuote(message.quote,locale):message.text;
    showField('attribution',message.source?(message.quote?'':t('Inspired by')+' ')+t(message.source.author)+' · '+t(message.source.title)+(message.translatedQuote?' · '+t('Translated from the recorded English edition by BabuniVibez / ChatGPT.'):''):'');
    showField('reflection',message.reflection);
    $('source').hidden=!message.source;
    $('daily').hidden=false; status(note);
  } catch {
    if(token===revision) status('Your daily message could not be calculated. Check the date or local profile.');
  }
}
function showDetails(title,sources,locator='') {
  $('details-title').textContent=t(title);
  $('details-body').replaceChildren();
  for(const s of sources){
    const article=document.createElement('article');
    const heading=document.createElement('h3');
    heading.textContent=t(s.title);
    article.append(heading);
    for(const text of [t(s.author),t(s.tradition),t(s.edition),t(locator),t(s.rights),s.url, ...(t(s.title)!==s.title?[t('Original source title')+': '+s.title]:[])]){
      if(!text)continue;
      const p=document.createElement('p'); p.textContent=text; article.append(p);
    }
    if(current?.translatedQuote && sources.length===1 && current.source?.id===s.id){
      const p=document.createElement('p');p.textContent=t('Translated from the recorded English edition by BabuniVibez / ChatGPT.');article.append(p);
      const original=document.createElement('p');original.textContent=t('Recorded source wording')+': ';const wording=document.createElement('span');wording.lang='en';wording.textContent=data.texts.find(r=>r.id===current.ids[0]).text;original.append(wording);article.append(original);
    }
    $('details-body').append(article);
  }
  $('details').showModal();
}
$('birthday-form').addEventListener('submit',async e=>{
  e.preventDefault();
  try{
    const candidate={birth:$('birthday').value,seed:profile?.seed||newSeed()};
    if(!validProfile(candidate)){
      status('Enter a valid birthday from 1901 to today.'); return;
    }
    const saved=persist(candidate);
    profile=candidate; edit=false;
    await renderDaily(saved?'':'Browser storage is unavailable. This profile will last only for this session.');
  }catch{status('Secure local calculation is unavailable. Use HTTPS or localhost.');}
});
$('settings-button').addEventListener('click',()=>$('settings').showModal());
$('edit').addEventListener('click',()=>{$('settings').close();showWelcome(true);$('birthday').focus();});
$('cancel-edit').addEventListener('click',()=>{edit=false;renderDaily();});
$('erase').addEventListener('click',()=>{
  try{
    localStorage.removeItem(key);
    if(localStorage.getItem(key)!==null)throw new Error('Storage not cleared');
  }catch{
    $('settings').close(); status('The saved profile could not be erased. Clear this site’s data in your browser.'); return;
  }
  profile=null; $('settings').close(); showWelcome(); status('Local profile erased.');
});
$('copy').addEventListener('click',async()=>{
  if(!current)return;
  try {
    const text=current.text+(current.source?(current.quote?'\n— ':'\n'+t('Inspired by')+' ')+t(current.source.author)+(current.translatedQuote?'\n'+t('Translated from the recorded English edition by BabuniVibez / ChatGPT.'):''):'');
    await navigator.clipboard.writeText(text);
    status('Copied.');
  }catch{status('Clipboard unavailable. You can select and copy the message.');}
});
$('source').addEventListener('click',()=>{if(current?.source)showDetails('Source',[current.source],current.locator);});
$('credits').addEventListener('click',()=>showDetails('About & sources',data.sources));
document.querySelectorAll('dialog .close').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
function refresh(){
  if(profile&&!edit&&renderedDay!==civilDate()&&!document.hidden)renderDaily();
}
document.addEventListener('visibilitychange',refresh);
window.addEventListener('focus',refresh);
window.addEventListener('storage',e=>{
  if(e.key!==key&&e.key!==null)return;
  profile=readProfile();edit=false;
  if($('settings').open)$('settings').close();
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
