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

export const LOCALES = ['en','de','sv','fr','lt','es'];

// Quotation library (D017): every message is a quotation from a recorded edition, shown in the
// wording of a published edition where one exists and otherwise as a marked AI translation.
export class WisdomLibrary {
  constructor(data) {
    this.meta = Object.fromEntries(data.metadata.map(r=>[r.key,r.value]));
    if(this.meta.schema_version !== '3' || !/^[1-9]\d*$/.test(this.meta.rules_version) ||
      !/^[1-9]\d*$/.test(this.meta.content_version)) throw new Error('Unsupported content version');
    this.symbolism = data.symbolism;
    this.sources = new Map(data.sources.map(s=>[s.id,s]));
    this.boundaries = new Map(data.chinese_new_year.map(r=>[r.year,r.month_day]));
    this.quotes = [...data.quotes].sort(byId);
    const known = new Set(this.symbolism.all_themes);
    // An AI translation is made from a verified version, or from the verified original (original_text).
    const verified = v => v && typeof v.text==='string' && v.text.trim() && this.sources.has(v.source);
    const ok = (q,v) => v && typeof v.text==='string' && v.text.trim() &&
      (v.source ? this.sources.has(v.source) : typeof v.ai==='string' && v.ai &&
        (LOCALES.includes(v.from) || (v.from===q.original && verified(q.original_text))));
    if(!this.quotes.length || new Set(this.quotes.map(q=>q.id)).size!==this.quotes.length ||
      this.quotes.some(q=>!known.has(q.theme)||!this.sources.has(q.work)||!LOCALES.every(l=>ok(q,q.versions?.[l]))))
      throw new Error('Invalid bundled library');
    this.themes = [...new Set(this.quotes.map(q=>q.theme))].sort();
    this.byTheme = new Map(this.themes.map(t=>[t,this.quotes.filter(q=>q.theme===t)]));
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
  // The choice never depends on the language: every language shows the same quotation.
  async daily(birth, day, seed, locale='en') {
    const q=await this.selectDaily(birth,day,seed);
    if(!LOCALES.includes(locale))locale='en';
    const v=q.versions[locale];
    return {id:q.id,theme:q.theme,locale,quote:v.text,text:formatQuote(v.text,locale),
      source:this.sources.get(q.work),locator:q.locator,
      wording:v.source?this.sources.get(v.source):null,ai:v.ai??null,
      from:v.ai?{locale:v.from,text:(q.versions[v.from]??q.original_text).text}:null};
  }
  async selectDaily(birth, day, seed) {
    if(!validProfile({birth,seed},day)) throw new RangeError('Invalid profile');
    const rng=new Draw(await hash(encoder.encode(['BV1',birth,day,seed,this.meta.rules_version,this.meta.content_version].join('|'))));
    const b=this.profile(birth).themes,d=this.profile(day).themes;
    const theme=await rng.choose(this.themes,this.themes.map(t=>2+(b.has(t)?4:0)+(d.has(t)?3:0)));
    return rng.choose(this.byTheme.get(theme));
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
    "Source": "Quelle",
    "About & sources": "Über die App & Quellen",
    "Install app": "App installieren",
    "Preparing offline access…": "Offline-Zugriff wird vorbereitet …",
    "Update available": "Aktualisierung verfügbar",
    "A new version of BabuniVibez is ready. Your birthday and settings stay as they are.": "Eine neue Version von BabuniVibez ist bereit. Dein Geburtsdatum und deine Einstellungen bleiben erhalten.",
    "Update now": "Jetzt aktualisieren",
    "It is a Babuni project: an installable web app without an account, advertising or tracking, which works offline once installed.": "Sie ist ein Babuni-Projekt: eine installierbare Web-App ohne Konto, Werbung oder Tracking, die nach der Installation auch offline funktioniert.",
    "Share": "Teilen",
    "Your own daily thought:": "Dein eigener Tagesgedanke:",
    "Share unavailable. Message and link copied.": "Teilen ist hier nicht möglich. Nachricht und Link wurden kopiert.",
    "How it works": "So funktioniert es",
    "How BabuniVibez works": "Wie BabuniVibez funktioniert",
    "Your birthday is read symbolically: weekday, month, Western zodiac sign, Chinese zodiac animal and element, and a numerology number. Each points to a few themes, such as patience or courage. Today's date is read the same way.": "Dein Geburtsdatum wird symbolisch gelesen: Wochentag, Monat, westliches Sternzeichen, chinesisches Tierkreiszeichen und Element sowie eine Zahl aus der Numerologie. Jedes davon weist auf einige Themen, etwa Geduld oder Mut. Das heutige Datum wird genauso gelesen.",
    "Themes that match your birthday or today's date become more likely, but every theme stays possible.": "Themen, die zu deinem Geburtsdatum oder zum heutigen Tag passen, werden wahrscheinlicher, aber jedes Thema bleibt möglich.",
    "Then chance decides, but reproducibly: your birthday, today's date and a random number created once on this device always lead to the same message on the same day. Tomorrow brings a new one, and two people with the same birthday still get different messages.": "Dann entscheidet der Zufall, aber nachvollziehbar: Dein Geburtsdatum, das heutige Datum und eine Zufallszahl, die einmal auf diesem Gerät erzeugt wurde, führen am selben Tag immer zur selben Nachricht. Morgen kommt eine neue, und zwei Menschen mit demselben Geburtstag bekommen trotzdem verschiedene Nachrichten.",
    "Everything is calculated on your device; your birthday never leaves it. Every language shows the same message.": "Alles wird auf deinem Gerät berechnet; dein Geburtsdatum verlässt es nie. Jede Sprache zeigt dieselbe Nachricht.",
    "The traditions are symbolic inspiration, not predictions or a personality test. You can find every source under “About & sources”.": "Die Traditionen sind symbolische Anregung, keine Vorhersage und kein Persönlichkeitstest. Alle Quellen findest du unter „Über die App & Quellen“.",
    "The traditions are symbolic inspiration, not predictions or a personality test.": "Die Traditionen sind symbolische Anregung, keine Vorhersage und kein Persönlichkeitstest.",
    "Would you like a daily reminder?": "Möchtest du jeden Tag erinnert werden?",
    "At a time you choose, your phone shows the day's message as a notification.": "Zu einer Uhrzeit deiner Wahl zeigt dein Handy den Gedanken des Tages als Mitteilung.",
    "Yes, remind me": "Ja, erinnere mich",
    "No, thanks": "Nein, danke",
    "Reminder time": "Uhrzeit der Erinnerung",
    "Turn on reminder": "Erinnerung einschalten",
    "For reminders, the server stores only an anonymous push address, the time and your time zone. Never your birthday or the message.": "Für Erinnerungen speichert der Server nur eine anonyme Push-Adresse, die Uhrzeit und deine Zeitzone. Nie dein Geburtsdatum oder den Text.",
    "Daily reminder": "Tägliche Erinnerung",
    "Install the app to get a daily reminder.": "Installiere die App, um eine tägliche Erinnerung zu bekommen.",
    "Reminders are not supported on this device.": "Erinnerungen werden auf diesem Gerät nicht unterstützt.",
    "Notifications are blocked. Allow them for BabuniVibez in your device settings.": "Mitteilungen sind blockiert. Erlaube sie für BabuniVibez in den Einstellungen deines Geräts.",
    "The reminder could not be set up. Check your connection and try again.": "Die Erinnerung konnte nicht eingerichtet werden. Prüfe deine Verbindung und versuche es noch einmal.",
    "Reminder saved.": "Erinnerung gespeichert.",
    "Reminder turned off.": "Erinnerung ausgeschaltet.",
    "Your daily wisdom is waiting.": "Dein Gedanke für heute wartet auf dich.",
    "Setting up reminder…": "Erinnerung wird eingerichtet …",
    "Previous language": "Vorherige Sprache",
    "Next language": "Nächste Sprache",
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
    "Clipboard unavailable. You can select and copy the message.": "Die Zwischenablage ist nicht verfügbar. Du kannst den Text markieren und kopieren.",
    "The local wisdom library could not be opened. Use HTTPS or localhost.": "Die lokale Wissensbibliothek konnte nicht geöffnet werden. Verwende HTTPS oder localhost.",
    "Offline ready": "Offline bereit",
    "Language": "Sprache",
    "BabuniVibez — A little wisdom for every day": "BabuniVibez – Ein wenig Weisheit für jeden Tag",
    "BabuniVibez needs local JavaScript to calculate your daily message.": "BabuniVibez benötigt lokales JavaScript zur Berechnung deines Tagesgedankens.",
    "Original source title": "Originaltitel der Quelle",
    "Every day, BabuniVibez chooses one quotation for you from its library: real words from literature, philosophy and the sayings of many cultures, sorted by theme.": "Jeden Tag wählt BabuniVibez ein Zitat für dich aus seiner Bibliothek: echte Worte aus Literatur, Philosophie und Sprichwörtern vieler Kulturen, nach Themen geordnet.",
    "Every quotation is taken word for word from a recorded public-domain edition, with its source. Where no published translation into your language is used, the quotation is translated by AI and marked as such.": "Jedes Zitat stammt wörtlich aus einer nachgewiesenen gemeinfreien Ausgabe und wird mit Quelle angegeben. Wo für deine Sprache keine veröffentlichte Übersetzung verwendet wird, ist das Zitat von einer KI übersetzt und so gekennzeichnet.",
    "BabuniVibez gives you one quiet, positive quotation every day: words from literature, philosophy and the sayings of many cultures, chosen to fit your birthday and the day.": "BabuniVibez schenkt dir jeden Tag ein ruhiges, positives Zitat: Worte aus Literatur, Philosophie und Sprichwörtern vieler Kulturen, ausgewählt passend zu deinem Geburtsdatum und zum Tag.",
    "AI translation": "KI-Übersetzung",
    "AI translation ({model}) of this wording:": "KI-Übersetzung ({model}) dieses Wortlauts:",
    "Translation used": "Verwendete Übersetzung"
  },
  "sv": {
    "A little wisdom for every day.": "Lite visdom för varje dag.",
    "A personal daily thought, inspired by the wisdom of the world.": "En personlig tanke varje dag, inspirerad av världens visdom.",
    "Your birthday": "Ditt födelsedatum",
    "Begin": "Börja",
    "Cancel": "Avbryt",
    "Your birthday and random personal seed stay in this browser. No account is needed.": "Ditt födelsedatum och ditt personliga slumpvärde stannar i den här webbläsaren. Inget konto behövs.",
    "Today's wisdom": "Dagens visdom",
    "Source": "Källa",
    "About & sources": "Om appen och källorna",
    "Install app": "Installera appen",
    "Preparing offline access…": "Förbereder offlineåtkomst …",
    "Update available": "Uppdatering tillgänglig",
    "A new version of BabuniVibez is ready. Your birthday and settings stay as they are.": "En ny version av BabuniVibez är klar. Ditt födelsedatum och dina inställningar finns kvar.",
    "Update now": "Uppdatera nu",
    "It is a Babuni project: an installable web app without an account, advertising or tracking, which works offline once installed.": "Det är ett Babuni-projekt: en installerbar webbapp utan konto, reklam eller spårning, som fungerar offline när den har installerats.",
    "Share": "Dela",
    "Your own daily thought:": "Din egen dagliga tanke:",
    "Share unavailable. Message and link copied.": "Delning är inte tillgänglig. Budskapet och länken har kopierats.",
    "How it works": "Så fungerar det",
    "How BabuniVibez works": "Så fungerar BabuniVibez",
    "Your birthday is read symbolically: weekday, month, Western zodiac sign, Chinese zodiac animal and element, and a numerology number. Each points to a few themes, such as patience or courage. Today's date is read the same way.": "Ditt födelsedatum läses symboliskt: veckodag, månad, västerländskt stjärntecken, kinesiskt djurtecken och element samt ett tal ur numerologin. Vart och ett pekar mot några teman, till exempel tålamod eller mod. Dagens datum läses på samma sätt.",
    "Themes that match your birthday or today's date become more likely, but every theme stays possible.": "Teman som passar ditt födelsedatum eller dagens datum blir mer sannolika, men alla teman är fortfarande möjliga.",
    "Then chance decides, but reproducibly: your birthday, today's date and a random number created once on this device always lead to the same message on the same day. Tomorrow brings a new one, and two people with the same birthday still get different messages.": "Sedan avgör slumpen, men på ett upprepbart sätt: ditt födelsedatum, dagens datum och ett slumptal som skapats en gång på den här enheten ger alltid samma budskap samma dag. I morgon kommer ett nytt, och två personer med samma födelsedag får ändå olika budskap.",
    "Everything is calculated on your device; your birthday never leaves it. Every language shows the same message.": "Allt beräknas på din enhet; ditt födelsedatum lämnar den aldrig. Alla språk visar samma budskap.",
    "The traditions are symbolic inspiration, not predictions or a personality test. You can find every source under “About & sources”.": "Traditionerna är symbolisk inspiration, inte förutsägelser eller ett personlighetstest. Alla källor finns under ”Om appen och källorna”.",
    "The traditions are symbolic inspiration, not predictions or a personality test.": "Traditionerna är symbolisk inspiration, inte förutsägelser eller ett personlighetstest.",
    "Would you like a daily reminder?": "Vill du få en daglig påminnelse?",
    "At a time you choose, your phone shows the day's message as a notification.": "Vid en tid du väljer visar din telefon dagens tanke som en notis.",
    "Yes, remind me": "Ja, påminn mig",
    "No, thanks": "Nej tack",
    "Reminder time": "Tid för påminnelse",
    "Turn on reminder": "Slå på påminnelse",
    "For reminders, the server stores only an anonymous push address, the time and your time zone. Never your birthday or the message.": "För påminnelser sparar servern bara en anonym push-adress, tiden och din tidszon. Aldrig ditt födelsedatum eller texten.",
    "Daily reminder": "Daglig påminnelse",
    "Install the app to get a daily reminder.": "Installera appen för att få en daglig påminnelse.",
    "Reminders are not supported on this device.": "Påminnelser stöds inte på den här enheten.",
    "Notifications are blocked. Allow them for BabuniVibez in your device settings.": "Notiser är blockerade. Tillåt dem för BabuniVibez i enhetens inställningar.",
    "The reminder could not be set up. Check your connection and try again.": "Påminnelsen kunde inte ställas in. Kontrollera anslutningen och försök igen.",
    "Reminder saved.": "Påminnelsen har sparats.",
    "Reminder turned off.": "Påminnelsen är avstängd.",
    "Your daily wisdom is waiting.": "Dagens tanke väntar på dig.",
    "Setting up reminder…": "Ställer in påminnelse …",
    "Previous language": "Föregående språk",
    "Next language": "Nästa språk",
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
    "Clipboard unavailable. You can select and copy the message.": "Urklipp är inte tillgängligt. Du kan markera och kopiera texten.",
    "The local wisdom library could not be opened. Use HTTPS or localhost.": "Det lokala visdomsbiblioteket kunde inte öppnas. Använd HTTPS eller localhost.",
    "Offline ready": "Redo offline",
    "Language": "Språk",
    "BabuniVibez — A little wisdom for every day": "BabuniVibez – Lite visdom för varje dag",
    "BabuniVibez needs local JavaScript to calculate your daily message.": "BabuniVibez behöver lokalt JavaScript för att beräkna dagens tanke.",
    "Original source title": "Källans originaltitel",
    "Every day, BabuniVibez chooses one quotation for you from its library: real words from literature, philosophy and the sayings of many cultures, sorted by theme.": "Varje dag väljer BabuniVibez ett citat åt dig ur sitt bibliotek: verkliga ord ur litteratur, filosofi och ordspråk från många kulturer, ordnade efter tema.",
    "Every quotation is taken word for word from a recorded public-domain edition, with its source. Where no published translation into your language is used, the quotation is translated by AI and marked as such.": "Varje citat är hämtat ordagrant ur en belagd utgåva som är allmän egendom och anges med sin källa. Där ingen publicerad översättning till ditt språk används är citatet översatt av AI och märkt som sådant.",
    "BabuniVibez gives you one quiet, positive quotation every day: words from literature, philosophy and the sayings of many cultures, chosen to fit your birthday and the day.": "BabuniVibez ger dig ett lugnt, positivt citat varje dag: ord ur litteratur, filosofi och ordspråk från många kulturer, valda för att passa ditt födelsedatum och dagen.",
    "AI translation": "AI-översättning",
    "AI translation ({model}) of this wording:": "AI-översättning ({model}) av denna ordalydelse:",
    "Translation used": "Översättning som används"
  },
  "fr": {
    "A little wisdom for every day.": "Un peu de sagesse chaque jour.",
    "A personal daily thought, inspired by the wisdom of the world.": "Une pensée personnelle chaque jour, inspirée par la sagesse du monde.",
    "Your birthday": "Ta date de naissance",
    "Begin": "Commencer",
    "Cancel": "Annuler",
    "Your birthday and random personal seed stay in this browser. No account is needed.": "Ta date de naissance et ta clé aléatoire personnelle restent dans ce navigateur. Aucun compte n’est nécessaire.",
    "Today's wisdom": "La sagesse du jour",
    "Source": "Source",
    "About & sources": "À propos et sources",
    "Install app": "Installer l’application",
    "Preparing offline access…": "Préparation de l’accès hors ligne…",
    "Update available": "Mise à jour disponible",
    "A new version of BabuniVibez is ready. Your birthday and settings stay as they are.": "Une nouvelle version de BabuniVibez est prête. Ta date de naissance et tes paramètres restent inchangés.",
    "Update now": "Mettre à jour maintenant",
    "It is a Babuni project: an installable web app without an account, advertising or tracking, which works offline once installed.": "C’est un projet Babuni : une application web installable, sans compte, sans publicité ni pistage, qui fonctionne hors ligne une fois installée.",
    "Share": "Partager",
    "Your own daily thought:": "Ta propre pensée du jour :",
    "Share unavailable. Message and link copied.": "Le partage n’est pas disponible. Le message et le lien ont été copiés.",
    "How it works": "Comment ça marche",
    "How BabuniVibez works": "Comment fonctionne BabuniVibez",
    "Your birthday is read symbolically: weekday, month, Western zodiac sign, Chinese zodiac animal and element, and a numerology number. Each points to a few themes, such as patience or courage. Today's date is read the same way.": "Ta date de naissance est lue de manière symbolique : jour de la semaine, mois, signe du zodiaque occidental, animal et élément du zodiaque chinois, et un nombre issu de la numérologie. Chacun renvoie à quelques thèmes, comme la patience ou le courage. La date du jour est lue de la même façon.",
    "Themes that match your birthday or today's date become more likely, but every theme stays possible.": "Les thèmes qui correspondent à ta date de naissance ou à la date du jour deviennent plus probables, mais chaque thème reste possible.",
    "Then chance decides, but reproducibly: your birthday, today's date and a random number created once on this device always lead to the same message on the same day. Tomorrow brings a new one, and two people with the same birthday still get different messages.": "Ensuite, le hasard décide, mais de façon reproductible : ta date de naissance, la date du jour et un nombre aléatoire créé une seule fois sur cet appareil donnent toujours le même message pour le même jour. Demain en apporte un nouveau, et deux personnes nées le même jour reçoivent malgré tout des messages différents.",
    "Everything is calculated on your device; your birthday never leaves it. Every language shows the same message.": "Tout est calculé sur ton appareil ; ta date de naissance ne le quitte jamais. Chaque langue affiche le même message.",
    "The traditions are symbolic inspiration, not predictions or a personality test. You can find every source under “About & sources”.": "Les traditions sont une inspiration symbolique, ni une prédiction ni un test de personnalité. Toutes les sources se trouvent dans « À propos et sources ».",
    "The traditions are symbolic inspiration, not predictions or a personality test.": "Les traditions sont une inspiration symbolique, ni une prédiction ni un test de personnalité.",
    "Would you like a daily reminder?": "Veux-tu un rappel chaque jour ?",
    "At a time you choose, your phone shows the day's message as a notification.": "À l’heure de ton choix, ton téléphone affiche la pensée du jour sous forme de notification.",
    "Yes, remind me": "Oui, rappelle-moi",
    "No, thanks": "Non, merci",
    "Reminder time": "Heure du rappel",
    "Turn on reminder": "Activer le rappel",
    "For reminders, the server stores only an anonymous push address, the time and your time zone. Never your birthday or the message.": "Pour les rappels, le serveur enregistre seulement une adresse push anonyme, l’heure et ton fuseau horaire. Jamais ta date de naissance ni le texte.",
    "Daily reminder": "Rappel quotidien",
    "Install the app to get a daily reminder.": "Installe l’application pour recevoir un rappel quotidien.",
    "Reminders are not supported on this device.": "Les rappels ne sont pas pris en charge sur cet appareil.",
    "Notifications are blocked. Allow them for BabuniVibez in your device settings.": "Les notifications sont bloquées. Autorise-les pour BabuniVibez dans les réglages de ton appareil.",
    "The reminder could not be set up. Check your connection and try again.": "Le rappel n’a pas pu être configuré. Vérifie ta connexion et réessaie.",
    "Reminder saved.": "Rappel enregistré.",
    "Reminder turned off.": "Rappel désactivé.",
    "Your daily wisdom is waiting.": "Ta pensée du jour t’attend.",
    "Setting up reminder…": "Configuration du rappel…",
    "Previous language": "Langue précédente",
    "Next language": "Langue suivante",
    "A Babuni project": "Un projet Babuni",
    "Install BabuniVibez": "Installer BabuniVibez",
    "Install directly from your browser. No app store or account is required.": "Installe l’application directement depuis ton navigateur. Aucune boutique d’applications ni aucun compte ne sont nécessaires.",
    "Open your browser menu and look for Install app or Add to Home Screen. On iPhone or iPad, use Safari's Share menu and choose Add to Home Screen.": "Ouvre le menu de ton navigateur et cherche « Installer l’application » ou « Ajouter à l’écran d’accueil ». Sur iPhone ou iPad, utilise le menu Partager de Safari et choisis « Sur l’écran d’accueil ».",
    "After installing, open the app once while online and wait for “Offline ready”. Browser storage may be cleared or evicted. Daily messages do not need a connection after the complete package is cached.": "Après l’installation, ouvre l’application une fois en ligne et attends le message « Prêt hors ligne ». Les données du navigateur peuvent être effacées ou supprimées automatiquement. Une fois toutes les ressources mises en cache, les pensées du jour n’ont plus besoin de connexion.",
    "Close": "Fermer",
    "Your settings": "Tes paramètres",
    "This profile exists only in this browser. Clearing site data can remove it.": "Ce profil existe uniquement dans ce navigateur. Effacer les données du site peut le supprimer.",
    "Change birthday": "Modifier la date de naissance",
    "Erase local profile": "Effacer le profil local",
    "Sources": "Sources",
    "Settings": "Paramètres",
    "Opening your wisdom library…": "Ouverture de ta bibliothèque de sagesse…",
    "Preparing your daily wisdom…": "Préparation de ta pensée du jour…",
    "Your daily message could not be calculated. Check the date or local profile.": "Ta pensée du jour n’a pas pu être calculée. Vérifie la date ou le profil local.",
    "Enter a valid birthday from 1901 to today.": "Saisis une date de naissance valide, entre 1901 et aujourd’hui.",
    "Browser storage is unavailable. This profile will last only for this session.": "Le stockage du navigateur est indisponible. Ce profil ne durera que le temps de cette session.",
    "Secure local calculation is unavailable. Use HTTPS or localhost.": "Le calcul local sécurisé est indisponible. Utilise HTTPS ou localhost.",
    "The saved profile could not be erased. Clear this site’s data in your browser.": "Le profil enregistré n’a pas pu être effacé. Efface les données de ce site dans ton navigateur.",
    "Local profile erased.": "Profil local effacé.",
    "Clipboard unavailable. You can select and copy the message.": "Presse-papiers indisponible. Tu peux sélectionner et copier le message.",
    "The local wisdom library could not be opened. Use HTTPS or localhost.": "La bibliothèque locale de sagesse n’a pas pu être ouverte. Utilise HTTPS ou localhost.",
    "Offline ready": "Prêt hors ligne",
    "Language": "Langue",
    "BabuniVibez — A little wisdom for every day": "BabuniVibez — Un peu de sagesse chaque jour",
    "BabuniVibez needs local JavaScript to calculate your daily message.": "BabuniVibez a besoin de JavaScript local pour calculer ta pensée du jour.",
    "Original source title": "Titre original de la source",
    "Every day, BabuniVibez chooses one quotation for you from its library: real words from literature, philosophy and the sayings of many cultures, sorted by theme.": "Chaque jour, BabuniVibez choisit pour toi une citation dans sa bibliothèque : de vraies paroles tirées de la littérature, de la philosophie et des proverbes de nombreuses cultures, classées par thème.",
    "Every quotation is taken word for word from a recorded public-domain edition, with its source. Where no published translation into your language is used, the quotation is translated by AI and marked as such.": "Chaque citation est reprise mot pour mot d’une édition attestée du domaine public, avec sa source. Lorsqu’aucune traduction publiée dans ta langue n’est utilisée, la citation est traduite par une IA et signalée comme telle.",
    "BabuniVibez gives you one quiet, positive quotation every day: words from literature, philosophy and the sayings of many cultures, chosen to fit your birthday and the day.": "BabuniVibez t’offre chaque jour une citation calme et positive : des paroles tirées de la littérature, de la philosophie et des proverbes de nombreuses cultures, choisies selon ta date de naissance et le jour.",
    "AI translation": "Traduction par IA",
    "AI translation ({model}) of this wording:": "Traduction par IA ({model}) de ce texte :",
    "Translation used": "Traduction utilisée"
  },
  "lt": {
    "A little wisdom for every day.": "Truputis išminties kiekvienai dienai.",
    "A personal daily thought, inspired by the wisdom of the world.": "Asmeninė dienos mintis, įkvėpta pasaulio išminties.",
    "Your birthday": "Tavo gimimo data",
    "Begin": "Pradėti",
    "Cancel": "Atšaukti",
    "Your birthday and random personal seed stay in this browser. No account is needed.": "Tavo gimimo data ir atsitiktinai sugeneruotas asmeninis raktas lieka šioje naršyklėje. Paskyros nereikia.",
    "Today's wisdom": "Šiandienos išmintis",
    "Source": "Šaltinis",
    "About & sources": "Apie programėlę ir šaltinius",
    "Install app": "Įdiegti programėlę",
    "Preparing offline access…": "Ruošiama prieiga neprisijungus prie interneto…",
    "Update available": "Galimas atnaujinimas",
    "A new version of BabuniVibez is ready. Your birthday and settings stay as they are.": "Paruošta nauja „BabuniVibez“ versija. Tavo gimimo data ir nustatymai nesikeičia.",
    "Update now": "Atnaujinti dabar",
    "It is a Babuni project: an installable web app without an account, advertising or tracking, which works offline once installed.": "Tai „Babuni“ projektas: įdiegiama žiniatinklio programėlė be paskyros, reklamos ar sekimo, kuri įdiegta veikia ir be interneto.",
    "Share": "Dalintis",
    "Your own daily thought:": "Gauk savo dienos mintį:",
    "Share unavailable. Message and link copied.": "Dalintis čia negalima. Žinutė ir nuoroda nukopijuotos.",
    "How it works": "Kaip tai veikia",
    "How BabuniVibez works": "Kaip veikia „BabuniVibez“",
    "Your birthday is read symbolically: weekday, month, Western zodiac sign, Chinese zodiac animal and element, and a numerology number. Each points to a few themes, such as patience or courage. Today's date is read the same way.": "Tavo gimimo data skaitoma simboliškai: savaitės diena, mėnuo, Vakarų zodiako ženklas, kinų zodiako gyvūnas ir stichija bei numerologijos skaičius. Kiekvienas jų nurodo kelias temas, pavyzdžiui, kantrybę ar drąsą. Šiandienos data skaitoma taip pat.",
    "Themes that match your birthday or today's date become more likely, but every theme stays possible.": "Temos, atitinkančios tavo gimimo datą ar šiandienos datą, tampa labiau tikėtinos, bet kiekviena tema lieka galima.",
    "Then chance decides, but reproducibly: your birthday, today's date and a random number created once on this device always lead to the same message on the same day. Tomorrow brings a new one, and two people with the same birthday still get different messages.": "Tada lemia atsitiktinumas, tačiau atkartojamai: tavo gimimo data, šiandienos data ir atsitiktinis skaičius, vieną kartą sukurtas šiame įrenginyje, tą pačią dieną visada duoda tą pačią žinutę. Rytoj bus nauja, o du žmonės, gimę tą pačią dieną, vis tiek gauna skirtingas žinutes.",
    "Everything is calculated on your device; your birthday never leaves it. Every language shows the same message.": "Viskas apskaičiuojama tavo įrenginyje; tavo gimimo data niekada jo nepalieka. Visomis kalbomis rodoma ta pati žinutė.",
    "The traditions are symbolic inspiration, not predictions or a personality test. You can find every source under “About & sources”.": "Tradicijos yra simbolinis įkvėpimas, o ne spėjimai ar asmenybės testas. Visus šaltinius rasi skiltyje „Apie programėlę ir šaltinius“.",
    "The traditions are symbolic inspiration, not predictions or a personality test.": "Tradicijos yra simbolinis įkvėpimas, o ne spėjimai ar asmenybės testas.",
    "Would you like a daily reminder?": "Ar nori kasdien gauti priminimą?",
    "At a time you choose, your phone shows the day's message as a notification.": "Tavo pasirinktu laiku telefonas parodys dienos mintį kaip pranešimą.",
    "Yes, remind me": "Taip, priminti",
    "No, thanks": "Ne, ačiū",
    "Reminder time": "Priminimo laikas",
    "Turn on reminder": "Įjungti priminimą",
    "For reminders, the server stores only an anonymous push address, the time and your time zone. Never your birthday or the message.": "Priminimams serveris saugo tik anoniminį „push“ adresą, laiką ir tavo laiko juostą. Niekada – tavo gimimo datos ar teksto.",
    "Daily reminder": "Kasdienis priminimas",
    "Install the app to get a daily reminder.": "Įdiek programėlę, kad gautum kasdienį priminimą.",
    "Reminders are not supported on this device.": "Šiame įrenginyje priminimai nepalaikomi.",
    "Notifications are blocked. Allow them for BabuniVibez in your device settings.": "Pranešimai užblokuoti. Leisk juos „BabuniVibez“ savo įrenginio nustatymuose.",
    "The reminder could not be set up. Check your connection and try again.": "Nepavyko nustatyti priminimo. Patikrink ryšį ir bandyk dar kartą.",
    "Reminder saved.": "Priminimas išsaugotas.",
    "Reminder turned off.": "Priminimas išjungtas.",
    "Your daily wisdom is waiting.": "Tavo dienos mintis jau laukia.",
    "Setting up reminder…": "Nustatomas priminimas…",
    "Previous language": "Ankstesnė kalba",
    "Next language": "Kita kalba",
    "A Babuni project": "„Babuni“ projektas",
    "Install BabuniVibez": "Įdiegti „BabuniVibez“",
    "Install directly from your browser. No app store or account is required.": "Įdiek tiesiai iš naršyklės. Nereikia nei programėlių parduotuvės, nei paskyros.",
    "Open your browser menu and look for Install app or Add to Home Screen. On iPhone or iPad, use Safari's Share menu and choose Add to Home Screen.": "Atverk naršyklės meniu ir ieškok parinkties įdiegti programėlę arba pridėti ją prie pradžios ekrano. „iPhone“ ar „iPad“ įrenginyje naudok „Safari“ bendrinimo meniu ir pasirink pridėjimą prie pradžios ekrano.",
    "After installing, open the app once while online and wait for “Offline ready”. Browser storage may be cleared or evicted. Daily messages do not need a connection after the complete package is cached.": "Įdiegus programėlę, kartą ją atverk prisijungus prie interneto ir palauk pranešimo „Paruošta naudoti be interneto“. Naršyklės duomenys gali būti išvalyti arba automatiškai pašalinti. Išsaugojus visus programėlės failus, dienos mintims interneto ryšio nebereikia.",
    "Close": "Uždaryti",
    "Your settings": "Tavo nustatymai",
    "This profile exists only in this browser. Clearing site data can remove it.": "Šis profilis egzistuoja tik šioje naršyklėje. Išvalius svetainės duomenis, jis gali būti pašalintas.",
    "Change birthday": "Keisti gimimo datą",
    "Erase local profile": "Ištrinti vietinį profilį",
    "Sources": "Šaltiniai",
    "Settings": "Nustatymai",
    "Opening your wisdom library…": "Atveriama tavo išminties biblioteka…",
    "Preparing your daily wisdom…": "Ruošiama tavo dienos mintis…",
    "Your daily message could not be calculated. Check the date or local profile.": "Nepavyko apskaičiuoti tavo dienos minties. Patikrink datą arba vietinį profilį.",
    "Enter a valid birthday from 1901 to today.": "Įvesk galiojančią gimimo datą nuo 1901 m. iki šiandien.",
    "Browser storage is unavailable. This profile will last only for this session.": "Naršyklės duomenų saugykla nepasiekiama. Profilis išliks tik šio seanso metu.",
    "Secure local calculation is unavailable. Use HTTPS or localhost.": "Saugus vietinis skaičiavimas nepasiekiamas. Naudok HTTPS arba localhost.",
    "The saved profile could not be erased. Clear this site’s data in your browser.": "Nepavyko ištrinti išsaugoto profilio. Išvalyk šios svetainės duomenis naršyklėje.",
    "Local profile erased.": "Vietinis profilis ištrintas.",
    "Clipboard unavailable. You can select and copy the message.": "Iškarpinė nepasiekiama. Gali pažymėti ir nukopijuoti tekstą.",
    "The local wisdom library could not be opened. Use HTTPS or localhost.": "Nepavyko atverti vietinės išminties bibliotekos. Naudok HTTPS arba localhost.",
    "Offline ready": "Paruošta naudoti be interneto",
    "Language": "Kalba",
    "BabuniVibez — A little wisdom for every day": "„BabuniVibez“ – truputis išminties kiekvienai dienai",
    "BabuniVibez needs local JavaScript to calculate your daily message.": "Tavo dienos minčiai apskaičiuoti „BabuniVibez“ reikia vietoje veikiančio „JavaScript“.",
    "Original source title": "Originalus šaltinio pavadinimas",
    "Every day, BabuniVibez chooses one quotation for you from its library: real words from literature, philosophy and the sayings of many cultures, sorted by theme.": "Kasdien BabuniVibez išrenka tau vieną citatą iš savo bibliotekos: tikrus žodžius iš literatūros, filosofijos ir daugelio kultūrų patarlių, suskirstytus pagal temas.",
    "Every quotation is taken word for word from a recorded public-domain edition, with its source. Where no published translation into your language is used, the quotation is translated by AI and marked as such.": "Kiekviena citata pažodžiui paimta iš patikrinto viešojo domeno leidimo ir pateikiama su šaltiniu. Kai tavo kalba nenaudojamas joks išleistas vertimas, citatą išvertė dirbtinis intelektas, ir tai pažymėta.",
    "BabuniVibez gives you one quiet, positive quotation every day: words from literature, philosophy and the sayings of many cultures, chosen to fit your birthday and the day.": "BabuniVibez kasdien tau padovanoja vieną ramią, teigiamą citatą: žodžius iš literatūros, filosofijos ir daugelio kultūrų patarlių, parinktus pagal tavo gimimo datą ir dieną.",
    "AI translation": "DI vertimas",
    "AI translation ({model}) of this wording:": "DI vertimas ({model}) iš šio teksto:",
    "Translation used": "Naudotas vertimas"
  },
  "es": {
    "A little wisdom for every day.": "Un poco de sabiduría para cada día.",
    "A personal daily thought, inspired by the wisdom of the world.": "Un pensamiento personal diario, inspirado en la sabiduría del mundo.",
    "Your birthday": "Tu fecha de nacimiento",
    "Begin": "Comenzar",
    "Cancel": "Cancelar",
    "Your birthday and random personal seed stay in this browser. No account is needed.": "Tu fecha de nacimiento y tu semilla personal aleatoria permanecen en este navegador. No necesitas una cuenta.",
    "Today's wisdom": "La sabiduría de hoy",
    "Source": "Fuente",
    "About & sources": "Acerca de la aplicación y fuentes",
    "Install app": "Instalar aplicación",
    "Preparing offline access…": "Preparando el acceso sin conexión…",
    "Update available": "Actualización disponible",
    "A new version of BabuniVibez is ready. Your birthday and settings stay as they are.": "Hay una nueva versión de BabuniVibez disponible. Tu fecha de nacimiento y tus ajustes se mantienen.",
    "Update now": "Actualizar ahora",
    "It is a Babuni project: an installable web app without an account, advertising or tracking, which works offline once installed.": "Es un proyecto de Babuni: una aplicación web instalable, sin cuenta, publicidad ni rastreo, que funciona sin conexión una vez instalada.",
    "Share": "Compartir",
    "Your own daily thought:": "Tu propio mensaje diario:",
    "Share unavailable. Message and link copied.": "No se puede compartir aquí. El mensaje y el enlace se han copiado.",
    "How it works": "Cómo funciona",
    "How BabuniVibez works": "Cómo funciona BabuniVibez",
    "Your birthday is read symbolically: weekday, month, Western zodiac sign, Chinese zodiac animal and element, and a numerology number. Each points to a few themes, such as patience or courage. Today's date is read the same way.": "Tu fecha de nacimiento se lee de forma simbólica: día de la semana, mes, signo del zodiaco occidental, animal y elemento del zodiaco chino y un número de la numerología. Cada uno apunta a algunos temas, como la paciencia o el valor. La fecha de hoy se lee de la misma manera.",
    "Themes that match your birthday or today's date become more likely, but every theme stays possible.": "Los temas que coinciden con tu fecha de nacimiento o con la fecha de hoy se vuelven más probables, pero todos los temas siguen siendo posibles.",
    "Then chance decides, but reproducibly: your birthday, today's date and a random number created once on this device always lead to the same message on the same day. Tomorrow brings a new one, and two people with the same birthday still get different messages.": "Después decide el azar, pero de forma reproducible: tu fecha de nacimiento, la fecha de hoy y un número aleatorio creado una sola vez en este dispositivo dan siempre el mismo mensaje el mismo día. Mañana llegará uno nuevo, y dos personas con el mismo cumpleaños reciben aun así mensajes distintos.",
    "Everything is calculated on your device; your birthday never leaves it. Every language shows the same message.": "Todo se calcula en tu dispositivo; tu fecha de nacimiento nunca sale de él. Todos los idiomas muestran el mismo mensaje.",
    "The traditions are symbolic inspiration, not predictions or a personality test. You can find every source under “About & sources”.": "Las tradiciones son inspiración simbólica, no predicciones ni un test de personalidad. Encontrarás todas las fuentes en «Acerca de la aplicación y fuentes».",
    "The traditions are symbolic inspiration, not predictions or a personality test.": "Las tradiciones son inspiración simbólica, no predicciones ni un test de personalidad.",
    "Would you like a daily reminder?": "¿Quieres un recordatorio diario?",
    "At a time you choose, your phone shows the day's message as a notification.": "A la hora que elijas, tu teléfono mostrará el mensaje del día como notificación.",
    "Yes, remind me": "Sí, recuérdamelo",
    "No, thanks": "No, gracias",
    "Reminder time": "Hora del recordatorio",
    "Turn on reminder": "Activar recordatorio",
    "For reminders, the server stores only an anonymous push address, the time and your time zone. Never your birthday or the message.": "Para los recordatorios, el servidor solo guarda una dirección push anónima, la hora y tu zona horaria. Nunca tu fecha de nacimiento ni el texto.",
    "Daily reminder": "Recordatorio diario",
    "Install the app to get a daily reminder.": "Instala la aplicación para recibir un recordatorio diario.",
    "Reminders are not supported on this device.": "Los recordatorios no son compatibles con este dispositivo.",
    "Notifications are blocked. Allow them for BabuniVibez in your device settings.": "Las notificaciones están bloqueadas. Permítelas para BabuniVibez en los ajustes de tu dispositivo.",
    "The reminder could not be set up. Check your connection and try again.": "No se pudo configurar el recordatorio. Comprueba tu conexión e inténtalo de nuevo.",
    "Reminder saved.": "Recordatorio guardado.",
    "Reminder turned off.": "Recordatorio desactivado.",
    "Your daily wisdom is waiting.": "Tu mensaje del día te espera.",
    "Setting up reminder…": "Configurando el recordatorio…",
    "Previous language": "Idioma anterior",
    "Next language": "Idioma siguiente",
    "A Babuni project": "Un proyecto de Babuni",
    "Install BabuniVibez": "Instalar BabuniVibez",
    "Install directly from your browser. No app store or account is required.": "Instala directamente desde tu navegador. No necesitas una tienda de aplicaciones ni una cuenta.",
    "Open your browser menu and look for Install app or Add to Home Screen. On iPhone or iPad, use Safari's Share menu and choose Add to Home Screen.": "Abre el menú del navegador y busca la opción Instalar aplicación o Añadir a la pantalla de inicio. En iPhone o iPad, usa el menú Compartir de Safari y elige Añadir a la pantalla de inicio.",
    "After installing, open the app once while online and wait for “Offline ready”. Browser storage may be cleared or evicted. Daily messages do not need a connection after the complete package is cached.": "Después de instalar, abre la aplicación una vez con conexión y espera el mensaje «Listo sin conexión». Los datos del navegador pueden borrarse o eliminarse automáticamente. Los mensajes diarios no necesitan conexión una vez almacenados todos los archivos.",
    "Close": "Cerrar",
    "Your settings": "Tus ajustes",
    "This profile exists only in this browser. Clearing site data can remove it.": "Este perfil existe únicamente en este navegador. Al borrar los datos del sitio, puede desaparecer.",
    "Change birthday": "Cambiar fecha de nacimiento",
    "Erase local profile": "Borrar perfil local",
    "Sources": "Fuentes",
    "Settings": "Ajustes",
    "Opening your wisdom library…": "Abriendo tu biblioteca de sabiduría…",
    "Preparing your daily wisdom…": "Preparando tu pensamiento del día…",
    "Your daily message could not be calculated. Check the date or local profile.": "No se pudo calcular tu mensaje diario. Comprueba la fecha o el perfil local.",
    "Enter a valid birthday from 1901 to today.": "Introduce una fecha de nacimiento válida entre 1901 y hoy.",
    "Browser storage is unavailable. This profile will last only for this session.": "El almacenamiento del navegador no está disponible. Este perfil solo durará esta sesión.",
    "Secure local calculation is unavailable. Use HTTPS or localhost.": "El cálculo local seguro no está disponible. Usa HTTPS o localhost.",
    "The saved profile could not be erased. Clear this site’s data in your browser.": "No se pudo borrar el perfil guardado. Borra los datos de este sitio en tu navegador.",
    "Local profile erased.": "Perfil local borrado.",
    "Clipboard unavailable. You can select and copy the message.": "Portapapeles no disponible. Puedes seleccionar y copiar el mensaje.",
    "The local wisdom library could not be opened. Use HTTPS or localhost.": "No se pudo abrir la biblioteca local de sabiduría. Usa HTTPS o localhost.",
    "Offline ready": "Listo sin conexión",
    "Language": "Idioma",
    "BabuniVibez — A little wisdom for every day": "BabuniVibez — Un poco de sabiduría para cada día",
    "BabuniVibez needs local JavaScript to calculate your daily message.": "BabuniVibez necesita JavaScript local para calcular tu mensaje diario.",
    "Original source title": "Título original de la fuente",
    "Every day, BabuniVibez chooses one quotation for you from its library: real words from literature, philosophy and the sayings of many cultures, sorted by theme.": "Cada día, BabuniVibez elige para ti una cita de su biblioteca: palabras reales de la literatura, la filosofía y los refranes de muchas culturas, ordenadas por temas.",
    "Every quotation is taken word for word from a recorded public-domain edition, with its source. Where no published translation into your language is used, the quotation is translated by AI and marked as such.": "Cada cita procede palabra por palabra de una edición documentada de dominio público, con su fuente. Cuando no se usa ninguna traducción publicada a tu idioma, la cita está traducida por IA y marcada como tal.",
    "BabuniVibez gives you one quiet, positive quotation every day: words from literature, philosophy and the sayings of many cultures, chosen to fit your birthday and the day.": "BabuniVibez te ofrece cada día una cita tranquila y positiva: palabras de la literatura, la filosofía y los refranes de muchas culturas, elegidas según tu fecha de nacimiento y el día.",
    "AI translation": "Traducción por IA",
    "AI translation ({model}) of this wording:": "Traducción por IA ({model}) de este texto:",
    "Translation used": "Traducción utilizada"
  }
};
export const translate = (text,locale='en') => UI_TEXT[locale]?.[text] ?? text;

export function formatQuote(text,locale='en'){
  return (locale==='de'||locale==='lt')?'„'+text+'“':locale==='sv'?'”'+text+'”':locale==='fr'?'«\u202f'+text+'\u202f»':locale==='es'?'«'+text+'»':'“'+text+'”';
}
