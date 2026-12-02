// Deterministic reference port. No storage, network or DOM access.
const mod = (n, m) => ((n % m) + m) % m;
const byId = (a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const encoder = new TextEncoder();

export function civilDate(date = new Date()) {
  return [String(date.getFullYear()).padStart(4,'0'), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}

export function parseCivil(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new RangeError('Invalid date');
  const [year, month, day] = value.split('-').map(Number);
  const utc = new Date(Date.UTC(year,month-1,day));
  if (year < 1901 || year > 2100 || utc.getUTCFullYear() !== year ||
      utc.getUTCMonth()+1 !== month || utc.getUTCDate() !== day) throw new RangeError('Unsupported date');
  return {year,month,day,weekday:mod(utc.getUTCDay()+6,7)};
}

export function validProfile(profile, today = civilDate()) {
  try {
    parseCivil(profile.birth);
    parseCivil(today);
    return profile.birth <= today && typeof profile.seed === 'string' &&
      /^[0-9a-f]{32}$/.test(profile.seed);
  } catch { return false; }
}

export function newSeed() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),
    n=>n.toString(16).padStart(2,'0')).join('');
}

async function hash(bytes) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
}

class Draw {
  constructor(digest) { this.digest = digest; this.counter = 0; }
  async choose(items, weights = items.map(()=>1)) {
    const total = weights.reduce((sum,n)=>sum+n,0);
    if (!items.length || weights.length !== items.length || !Number.isSafeInteger(total) ||
        total <= 0 || weights.some(n=>!Number.isSafeInteger(n)||n<0)) throw new Error('Empty or invalid selection');
    const size = BigInt(total), bound = 1n << 64n, limit = bound - bound % size;
    let n;
    do {
      if (this.counter > 0xffffffff) throw new Error('Draw counter exhausted');
      const payload = new Uint8Array(36);
      payload.set(this.digest);
      new DataView(payload.buffer).setUint32(32,this.counter++,false);
      const bytes = await hash(payload);
      n = 0n;
      for (const b of bytes.slice(0,8)) n = (n << 8n) | BigInt(b);
    } while (n >= limit);
    let index = Number(n % size);
    for (let i=0;i<items.length;i++) {
      if (index < weights[i]) return items[i];
      index -= weights[i];
    }
    throw new Error('Invalid selection');
  }
}

export class WisdomLibrary {
  constructor(data) {
    this.meta = Object.fromEntries(data.metadata.map(r=>[r.key,r.value]));
    if(this.meta.schema_version !== '2' || !/^[1-9]\d*$/.test(this.meta.rules_version) ||
      !/^[1-9]\d*$/.test(this.meta.content_version)) throw new Error('Unsupported content version');
    this.symbolism = data.symbolism;
    this.themes = [...data.symbolism.all_themes].sort();
    this.sources = new Map(data.sources.map(s=>[s.id,s]));
    this.boundaries = new Map(data.chinese_new_year.map(r=>[r.year,r.month_day]));
    this.texts = [...data.texts].sort(byId);
    this.translations = data.translations ?? {};
    this.localized = new Map(Object.entries(this.translations).map(([locale,entries])=>[locale,this.themes.map(theme=>this.texts.filter(r=>r.theme===theme&&r.kind==='original'&&r.role===null&&typeof entries[r.id]==='string'&&entries[r.id].trim()).map(r=>({...r,text:entries[r.id]})))]));
    this.templates = [...data.templates].sort(byId).map(t=>({...t,roles:JSON.parse(t.roles_json)}));
    this.quotes = this.texts.filter(r=>r.kind==='quote');
    this.byTheme = new Map(this.themes.map(t=>[t,this.texts.filter(r=>r.theme===t && r.kind!=='quote')]));
    if(new Set(this.texts.map(r=>r.id)).size!==this.texts.length ||
      this.texts.some(r=>!this.sources.has(r.source_id)||!this.byTheme.has(r.theme)||typeof r.text!=='string'||!r.text.trim()) ||
      !this.templates.length || !this.themes.length) throw new Error('Invalid bundled library');
  }
  profile(value) {
    const {year,month,day,weekday}=parseCivil(value);
    const {base_themes:base,western,related,animals,elements}=this.symbolism;
    let westernSign='capricorn', theme='patience';
    for (const [boundary,sign,topic] of western) if(month*100+day>=boundary){westernSign=sign;theme=topic;}
    const number=1+mod([...value.replaceAll('-','')].reduce((s,c)=>s+Number(c),0)-1,9);
    const topics=[base[weekday],base[number-1],base[month-1],theme];
    let chinese=null, element=null;
    const boundary=this.boundaries.get(year);
    if(boundary){
      const lunarYear=year-(value.slice(5)<boundary?1:0);
      chinese=animals[mod(lunarYear-1984,12)];
      element=elements[Math.floor(mod(lunarYear-1984,10)/2)];
      topics.push(base[mod(lunarYear-1984,12)],base[Math.floor(mod(lunarYear-1984,10)/2)+7]);
    }
    return {western:westernSign,chinese,element,number,weekday:weekday+1,
      themes:new Set([...topics,...topics.flatMap(t=>related[t])])};
  }
  async daily(birth, day, seed, locale='en') {
    if(!validProfile({birth,seed},day)) throw new RangeError('Invalid profile');
    const rng=new Draw(await hash(encoder.encode(['BV1',birth,day,seed,this.meta.rules_version,this.meta.content_version].join('|'))));
    const b=this.profile(birth).themes,d=this.profile(day).themes;
    const weight=t=>2+(b.has(t)?4:0)+(d.has(t)?3:0);
    if(locale!=='en'&&this.localized.has(locale)){
      const pools=this.localized.get(locale);
      const themes=this.themes.filter((t,i)=>pools[i].length);
      if(themes.length){
        const theme=await rng.choose(themes,themes.map(weight));
        const entry=await rng.choose(pools[this.themes.indexOf(theme)]);
        return {mode:'complete',theme,ids:[entry.id],text:entry.text,source:null,locator:null};
      }
    }
    let mode=this.quotes.length ? await rng.choose(['quote','compose','complete'],[25,60,15])
      : await rng.choose(['compose','complete'],[60,40]);
    if(mode==='quote'){
      const q=await rng.choose(this.quotes,this.quotes.map(r=>weight(r.theme)));
      const notes=this.texts.filter(r=>r.source_id===q.source_id&&r.theme===q.theme&&r.kind==='adaptation');
      const note=await rng.choose(notes);
      return {mode,theme:q.theme,ids:[q.id,note.id],text:'“'+q.text+'” '+note.text,quote:q.text,
        reflection:note.text,source:this.sources.get(q.source_id),locator:q.locator};
    }
    const theme=await rng.choose(this.themes,this.themes.map(weight));
    const candidates=this.byTheme.get(theme),complete=candidates.filter(r=>r.role===null);
    let selected=[];
    if(mode==='compose'){
      const template=await rng.choose(this.templates);
      for(const role of template.roles) selected.push(await rng.choose(candidates.filter(r=>r.role===role)));
      if([...selected.map(r=>r.text).join(' ')].length>template.max_chars) selected=[];
    }
    if(!selected.length){selected=[await rng.choose(complete)];mode='complete';}
    const first=selected[0];
    return {mode,theme,ids:selected.map(r=>r.id),text:selected.map(r=>r.text).join(' '),
      source:first.kind==='adaptation'?this.sources.get(first.source_id):null,locator:first.kind==='adaptation'?first.locator:null};
  }
}

// Local interface dictionary; no runtime translations or external services.
const UI_TEXT = {
  "de": {
    "A little wisdom for every day.": "Ein wenig Weisheit für jeden Tag.",
    "A personal daily thought, inspired by the wisdom of the world.": "Ein persönlicher Gedanke für jeden Tag, inspiriert von der Weisheit der Welt.",
    "Your birthday": "Dein Geburtsdatum",
    "Begin": "Beginnen",
    "Cancel": "Abbrechen",
    "Your birthday and random personal seed stay in this browser. No account is needed.": "Dein Geburtsdatum und dein persönlicher Zufallswert bleiben in diesem Browser. Ein Konto ist nicht nötig.",
    "Today's wisdom": "Heutige Weisheit",
    "Copy": "Kopieren",
    "Source": "Quelle",
    "About & sources": "Über die App & Quellen",
    "Install app": "App installieren",
    "Preparing offline access…": "Offline-Zugriff wird vorbereitet …",
    "Update available": "Aktualisierung verfügbar",
    "A Babuni project": "Ein Babuni-Projekt",
    "Install BabuniVibez": "BabuniVibez installieren",
    "Install directly from your browser. No app store or account is required.": "Installiere die App direkt aus deinem Browser. Ein App-Store oder Konto ist nicht nötig.",
    "Open your browser menu and look for Install app or Add to Home Screen. On iPhone or iPad, use Safari's Share menu and choose Add to Home Screen.": "Öffne das Browsermenü und wähle App installieren oder Zum Home-Bildschirm. Auf iPhone und iPad findest du diese Option im Teilen-Menü von Safari.",
    "After installing, open the app once while online and wait for “Offline ready”. Browser storage may be cleared or evicted. Daily messages do not need a connection after the complete package is cached.": "Öffne die installierte App einmal online und warte auf „Offline bereit“. Der Browser kann lokale Daten löschen. Nach vollständiger Speicherung benötigen Tagesnachrichten keine Verbindung.",
    "Close": "Schließen",
    "Your settings": "Deine Einstellungen",
    "This profile exists only in this browser. Clearing site data can remove it.": "Dieses Profil existiert nur in diesem Browser. Beim Löschen der Websitedaten kann es verloren gehen.",
    "Change birthday": "Geburtsdatum ändern",
    "Erase local profile": "Lokales Profil löschen",
    "Sources": "Quellen",
    "Settings": "Einstellungen",
    "Opening your wisdom library…": "Wissensbibliothek wird geöffnet …",
    "Preparing your daily wisdom…": "Dein Tagesgedanke wird vorbereitet …",
    "Your daily message could not be calculated. Check the date or local profile.": "Dein Tagesgedanke konnte nicht berechnet werden. Prüfe das Datum oder das lokale Profil.",
    "Enter a valid birthday from 1901 to today.": "Gib ein gültiges Geburtsdatum zwischen 1901 und heute ein.",
    "Browser storage is unavailable. This profile will last only for this session.": "Der Browserspeicher ist nicht verfügbar. Dieses Profil bleibt nur für diese Sitzung erhalten.",
    "Secure local calculation is unavailable. Use HTTPS or localhost.": "Die sichere lokale Berechnung ist nicht verfügbar. Verwende HTTPS oder localhost.",
    "The saved profile could not be erased. Clear this site’s data in your browser.": "Das gespeicherte Profil konnte nicht gelöscht werden. Lösche die Websitedaten in deinem Browser.",
    "Local profile erased.": "Lokales Profil gelöscht.",
    "Copied.": "Kopiert.",
    "Clipboard unavailable. You can select and copy the message.": "Die Zwischenablage ist nicht verfügbar. Du kannst den Text markieren und kopieren.",
    "The local wisdom library could not be opened. Use HTTPS or localhost.": "Die lokale Wissensbibliothek konnte nicht geöffnet werden. Verwende HTTPS oder localhost.",
    "Close all BabuniVibez windows, then reopen to use the update.": "Schließe alle BabuniVibez-Fenster und öffne die App erneut, um die Aktualisierung zu verwenden.",
    "Offline readiness could not be confirmed.": "Offline-Bereitschaft konnte nicht bestätigt werden.",
    "Offline ready": "Offline bereit",
    "Offline files are incomplete. Reconnect and reopen.": "Offline-Dateien fehlen. Stelle die Verbindung wieder her und öffne die App erneut.",
    "Offline installation is unavailable in this browser.": "Die Offline-Installation ist in diesem Browser nicht verfügbar.",
    "Offline setup failed. Reconnect and reopen.": "Offline-Einrichtung fehlgeschlagen. Stelle die Verbindung wieder her und öffne die App erneut.",
    "Offline setup is unavailable. Use HTTPS or localhost.": "Die Offline-Einrichtung ist nicht verfügbar. Verwende HTTPS oder localhost.",
    "Language": "Sprache",
    "Preview: 80 translated original messages. Historical quotations and composed messages are currently available in English.": "Vorschau: 80 übersetzte Originalnachrichten. Historische Zitate und zusammengesetzte Nachrichten sind derzeit auf Englisch verfügbar."
  },
  "sv": {
    "A little wisdom for every day.": "Lite visdom för varje dag.",
    "A personal daily thought, inspired by the wisdom of the world.": "En personlig tanke varje dag, inspirerad av världens visdom.",
    "Your birthday": "Ditt födelsedatum",
    "Begin": "Börja",
    "Cancel": "Avbryt",
    "Your birthday and random personal seed stay in this browser. No account is needed.": "Ditt födelsedatum och ditt personliga slumpvärde stannar i den här webbläsaren. Inget konto behövs.",
    "Today's wisdom": "Dagens visdom",
    "Copy": "Kopiera",
    "Source": "Källa",
    "About & sources": "Om appen och källorna",
    "Install app": "Installera appen",
    "Preparing offline access…": "Förbereder offlineåtkomst …",
    "Update available": "Uppdatering tillgänglig",
    "A Babuni project": "Ett Babuni-projekt",
    "Install BabuniVibez": "Installera BabuniVibez",
    "Install directly from your browser. No app store or account is required.": "Installera direkt från webbläsaren. Ingen appbutik eller något konto behövs.",
    "Open your browser menu and look for Install app or Add to Home Screen. On iPhone or iPad, use Safari's Share menu and choose Add to Home Screen.": "Öppna webbläsarens meny och välj Installera appen eller Lägg till på hemskärmen. På iPhone och iPad finns alternativet i Safaris delningsmeny.",
    "After installing, open the app once while online and wait for “Offline ready”. Browser storage may be cleared or evicted. Daily messages do not need a connection after the complete package is cached.": "Öppna den installerade appen en gång med internetanslutning och vänta på ”Redo offline”. Webbläsaren kan rensa lokala data. Dagens meddelanden behöver ingen anslutning när hela paketet har sparats.",
    "Close": "Stäng",
    "Your settings": "Dina inställningar",
    "This profile exists only in this browser. Clearing site data can remove it.": "Profilen finns bara i den här webbläsaren. Den kan försvinna om webbplatsdata rensas.",
    "Change birthday": "Ändra födelsedatum",
    "Erase local profile": "Radera lokal profil",
    "Sources": "Källor",
    "Settings": "Inställningar",
    "Opening your wisdom library…": "Öppnar visdomsbiblioteket …",
    "Preparing your daily wisdom…": "Förbereder dagens tanke …",
    "Your daily message could not be calculated. Check the date or local profile.": "Dagens tanke kunde inte beräknas. Kontrollera datumet eller den lokala profilen.",
    "Enter a valid birthday from 1901 to today.": "Ange ett giltigt födelsedatum från 1901 till idag.",
    "Browser storage is unavailable. This profile will last only for this session.": "Webbläsarens lagring är inte tillgänglig. Profilen sparas bara under den här sessionen.",
    "Secure local calculation is unavailable. Use HTTPS or localhost.": "Säker lokal beräkning är inte tillgänglig. Använd HTTPS eller localhost.",
    "The saved profile could not be erased. Clear this site’s data in your browser.": "Den sparade profilen kunde inte raderas. Rensa webbplatsens data i webbläsaren.",
    "Local profile erased.": "Lokal profil raderad.",
    "Copied.": "Kopierat.",
    "Clipboard unavailable. You can select and copy the message.": "Urklipp är inte tillgängligt. Du kan markera och kopiera texten.",
    "The local wisdom library could not be opened. Use HTTPS or localhost.": "Det lokala visdomsbiblioteket kunde inte öppnas. Använd HTTPS eller localhost.",
    "Close all BabuniVibez windows, then reopen to use the update.": "Stäng alla BabuniVibez-fönster och öppna appen igen för att använda uppdateringen.",
    "Offline readiness could not be confirmed.": "Offlineberedskap kunde inte bekräftas.",
    "Offline ready": "Redo offline",
    "Offline files are incomplete. Reconnect and reopen.": "Offlinefiler saknas. Anslut igen och öppna appen på nytt.",
    "Offline installation is unavailable in this browser.": "Offlineinstallation är inte tillgänglig i den här webbläsaren.",
    "Offline setup failed. Reconnect and reopen.": "Offlineinstallationen misslyckades. Anslut igen och öppna appen på nytt.",
    "Offline setup is unavailable. Use HTTPS or localhost.": "Offlineinstallationen är inte tillgänglig. Använd HTTPS eller localhost.",
    "Language": "Språk",
    "Preview: 80 translated original messages. Historical quotations and composed messages are currently available in English.": "Förhandsversion: 80 översatta originalmeddelanden. Historiska citat och sammansatta meddelanden finns för närvarande på engelska."
  }
};
export const translate = (text,locale='en') => UI_TEXT[locale]?.[text] ?? text;
