import {translate} from './engine.mjs';
// Optional browser installation and versioned offline readiness.
const $ = id=>document.getElementById(id);
let lastState='Preparing offline access…';
const state = text=>{ lastState=text; $('offline-state').textContent=translate(text,document.documentElement.lang); };
window.addEventListener('vibez-language',()=>state(lastState));
let promptEvent=null, registration=null, requestId=0;
const installed=()=>matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
function installVisibility(){
  $('install-button').hidden=installed();
}
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault(); promptEvent=event; installVisibility();
});
window.addEventListener('appinstalled',()=>{promptEvent=null;installVisibility();});
$('install-button').addEventListener('click',async()=>{
  if(promptEvent){
    const event=promptEvent;promptEvent=null;
    try{await event.prompt();await event.userChoice;installVisibility();return;}catch{}
  }
  $('install-help').showModal();
});
$('close-install').addEventListener('click',()=>$('install-help').close());
// Update available: a full-screen overlay. Tapping it activates the waiting worker; every open
// window then reloads on controllerchange, so no window keeps running the old release.
const hadController=!!navigator.serviceWorker?.controller;
let updating=false, reloading=false;
const dialog=$('update-dialog');
dialog.addEventListener('cancel',event=>event.preventDefault());
function checkUpdate(){
  if(!registration?.waiting||!registration.active||dialog.open)return;
  for(const open of document.querySelectorAll('dialog[open]'))if(open!==dialog)open.close();
  dialog.showModal();
  $('update-now').focus();
}
function reloadOnce(){
  if(reloading)return;
  reloading=true; location.reload();
}
$('update-now').addEventListener('click',()=>{
  updating=true;
  const button=$('update-now');
  button.disabled=true; button.textContent=translate('Updating…',document.documentElement.lang);
  const waiting=registration?.waiting;
  if(!waiting){reloadOnce();return;}
  waiting.postMessage({type:'SKIP_WAITING'});
  // Fallback if activation is not reported (for example a browser that drops the event).
  setTimeout(reloadOnce,10000);
});
async function checkOffline(){
  const id=++requestId;
  const controller=navigator.serviceWorker.controller;
  if(!controller){state('Preparing offline access…');return;}
  const channel=new MessageChannel();
  const finish=text=>{clearTimeout(timer);channel.port1.close();if(id===requestId)state(text);};
  const timer=setTimeout(()=>finish('Offline readiness could not be confirmed.'),5000);
  channel.port1.onmessage=event=>{
    finish(event.data?.ready===true?'Offline ready':'Offline files are incomplete. Reconnect and reopen.');
  };
  try{controller.postMessage({type:'OFFLINE_STATUS'},[channel.port2]);}catch{finish('Offline readiness could not be confirmed.');}
}
installVisibility();
if(!('serviceWorker' in navigator)){
  state('Offline installation is unavailable in this browser.');
}else{
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(hadController||updating){reloadOnce();return;}
    checkOffline();checkUpdate();
  });
  // Already-controlled offline pages can report readiness without an update check.
  if(navigator.serviceWorker.controller)checkOffline();
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
    registration=reg;
    checkUpdate();checkOffline();
    reg.addEventListener('updatefound',()=>{
      const worker=reg.installing;
      worker?.addEventListener('statechange',()=>{
        checkUpdate();
        if(worker.state==='redundant'&&!navigator.serviceWorker.controller)
          state('Offline setup failed. Reconnect and reopen.');
      });
    });
    const initialWorker=reg.installing;
    if(initialWorker)initialWorker.addEventListener('statechange',()=>{
      checkUpdate();
      if(initialWorker.state==='redundant'&&!navigator.serviceWorker.controller)
        state('Offline setup failed. Reconnect and reopen.');
    });
  }).catch(()=>{
    if(navigator.serviceWorker.controller)checkOffline();
    else state('Offline setup is unavailable. Use HTTPS or localhost.');
  });
  window.addEventListener('focus',()=>{installVisibility();checkOffline();checkUpdate();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){installVisibility();checkOffline();checkUpdate();}});
}
