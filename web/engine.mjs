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
    for(const locale of ['de','sv']){
      const entries=this.translations[locale];
      if(!entries||Object.keys(entries).length!==this.texts.length||this.texts.some(r=>typeof entries[r.id]!=='string'||!entries[r.id].trim()))
        throw new Error('Incomplete translation bundle: '+locale);
    }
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
  // Select using the English reference library, then render the same IDs in the requested language.
  async daily(birth, day, seed, locale='en') {
    const result=await this.selectDaily(birth,day,seed);
    if(locale!=='de'&&locale!=='sv')return result;
    const parts=result.ids.map(id=>this.translations[locale][id]);
    if(result.mode==='quote'){
      return {...result,quote:parts[0],reflection:parts[1],
        text:formatQuote(parts[0],locale)+' '+parts[1],translatedQuote:true};
    }
    return {...result,text:parts.join(' ')};
  }
  async selectDaily(birth, day, seed) {
    if(!validProfile({birth,seed},day)) throw new RangeError('Invalid profile');
    const rng=new Draw(await hash(encoder.encode(['BV1',birth,day,seed,this.meta.rules_version,this.meta.content_version].join('|'))));
    const b=this.profile(birth).themes,d=this.profile(day).themes;
    const weight=t=>2+(b.has(t)?4:0)+(d.has(t)?3:0);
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
    "A new version of BabuniVibez is ready. Your birthday and settings stay as they are.": "Eine neue Version von BabuniVibez ist bereit. Dein Geburtsdatum und deine Einstellungen bleiben erhalten.",
    "Update now": "Jetzt aktualisieren",
    "Updating…": "Wird aktualisiert …",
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
    "Inspired by": "Inspiriert von",
    "Translated from the recorded English edition by BabuniVibez / ChatGPT.": "Aus der angegebenen englischen Ausgabe übersetzt von BabuniVibez / ChatGPT.",
    "BabuniVibez — A little wisdom for every day": "BabuniVibez – Ein wenig Weisheit für jeden Tag",
    "BabuniVibez needs local JavaScript to calculate your daily message.": "BabuniVibez benötigt lokales JavaScript zur Berechnung deines Tagesgedankens.",
    "Chinese lunisolar calendar": "Chinesischer Lunisolarkalender",
    "Ancient Greek philosophy": "Antike griechische Philosophie",
    "Renaissance philosophy": "Philosophie der Renaissance",
    "American transcendentalism": "Amerikanischer Transzendentalismus",
    "Taoism": "Daoismus",
    "French Renaissance philosophy": "Französische Renaissancephilosophie",
    "Japanese aesthetics and tea culture": "Japanische Ästhetik und Teekultur",
    "Bengali literature": "Bengalische Literatur",
    "Greek fable tradition": "Griechische Fabeltradition",
    "Confucianism": "Konfuzianismus",
    "Buddhism": "Buddhismus",
    "Stoicism": "Stoa",
    "Hindu traditions": "Hinduistische Traditionen",
    "Old Norse literature": "Altnordische Literatur",
    "Confucian philosophy": "Konfuzianische Philosophie",
    "Jewish and Christian scriptural wisdom": "Jüdische und christliche Schriftweisheit",
    "Islam": "Islam",
    "Persian Sufi poetry": "Persische Sufi-Dichtung",
    "Persian ethical literature": "Persische ethische Literatur",
    "Taoist philosophy": "Daoistische Philosophie",
    "1901–2100 plus 1900 context": "1901–2100 mit Kontext für 1900",
    "D. P. Chase translation, first published 1847": "Übersetzung von D. P. Chase, erstmals 1847 veröffentlicht",
    "1625, historical English text": "1625, historischer englischer Text",
    "1841, historical English text": "1841, historischer englischer Text",
    "James Legge, 1891 translation": "James Legge, Übersetzung von 1891",
    "Charles Cotton translation, W. C. Hazlitt edition, 1877": "Übersetzung von Charles Cotton, Ausgabe von W. C. Hazlitt, 1877",
    "1906, original English text": "1906, englischer Originaltext",
    "1912 English rendering by the author": "Englische Fassung des Autors von 1912",
    "1854, historical English text": "1854, historischer englischer Text",
    "M2 collection": "M2-Sammlung",
    "Historical Greek work": "Historisches griechisches Werk",
    "F. Max Müller, 1881 translation": "F. Max Müller, Übersetzung von 1881",
    "Historical Chinese work": "Historisches chinesisches Werk",
    "Charles Cotton translation, 1685–1686": "Übersetzung von Charles Cotton, 1685–1686",
    "Benjamin Jowett translation": "Übersetzung von Benjamin Jowett",
    "1901 edition": "Ausgabe von 1901",
    "Historical Persian work": "Historisches persisches Werk",
    "Historical Latin work": "Historisches lateinisches Werk",
    "English edition, 1912": "Englische Ausgabe, 1912",
    "The Lion and the Mouse": "Der Löwe und die Maus",
    "Book II": "Buch II",
    "Book II (excerpt)": "Buch II (Auszug)",
    "Of Studies": "Über das Studium",
    "Book I, opening saying": "Buch I, erster Spruch",
    "Verse 5": "Vers 5",
    "Self-Reliance": "Selbstvertrauen",
    "Self-Reliance (short excerpt; footnote omitted)": "Selbstvertrauen (kurzer Auszug; Fußnote ausgelassen)",
    "Section 1": "Abschnitt 1",
    "Chapter II, passage corresponding to 2.47": "Kapitel II, Passage entsprechend 2,47",
    "Stanza 10 (excerpt; line breaks normalized)": "Strophe 10 (Auszug; Zeilenumbrüche vereinheitlicht)",
    "Chapter 64 (excerpt)": "Kapitel 64 (Auszug)",
    "Chapter 33": "Kapitel 33",
    "Book IV": "Buch IV",
    "General ethical themes": "Allgemeine ethische Themen",
    "Of Experience": "Über die Erfahrung",
    "Of Solitude": "Über die Einsamkeit",
    "I. The Cup of Humanity": "I. Die Tasse der Menschlichkeit",
    "Apology": "Apologie",
    "Proverbs 15:1": "Sprüche 15,1",
    "94:5 (English rendering)": "94,5 (englische Übertragung)",
    "Masnavi, general themes": "Masnavi, allgemeine Themen",
    "Gulistan, general ethical themes": "Gulistan, allgemeine ethische Themen",
    "On the Shortness of Life": "Über die Kürze des Lebens",
    "Poem 69": "Gedicht 69",
    "Where I Lived, and What I Lived For": "Wo ich lebte und wofür ich lebte",
    "General philosophical themes": "Allgemeine philosophische Themen",
    "original project collection": "Originalsammlung des Projekts",
    "W5 original project collection": "W5-Originalsammlung des Projekts",
    "W5 multilingual original collection": "W5-Mehrsprachigkeits-Originalsammlung",
    "Laozi (traditional attribution)": "Laozi (traditionelle Zuschreibung)",
    "Aesop (traditional attribution)": "Äsop (traditionelle Zuschreibung)",
    "Dhammapada (traditional Buddhist verses)": "Dhammapada (traditionelle buddhistische Verse)",
    "Bhagavad Gita (traditional text)": "Bhagavad Gita (traditioneller Text)",
    "Hávamál (anonymous traditional poem)": "Hávamál (anonymes überliefertes Gedicht)",
    "Chinese New Year dates": "Daten des chinesischen Neujahrs",
    "Nicomachean Ethics": "Nikomachische Ethik",
    "Essays": "Essays",
    "Essays: First Series": "Essays: Erste Reihe",
    "Tao Teh King": "Dao De Jing",
    "The Book of Tea": "Das Buch vom Tee",
    "Original daily messages": "Eigene Tagesnachrichten",
    "Aesop's Fables": "Äsops Fabeln",
    "The Sayings of Confucius": "Die Sprüche des Konfuzius",
    "Enchiridion": "Handbüchlein",
    "The Song Celestial": "Der himmlische Gesang",
    "The Elder or Poetic Edda": "Die ältere oder Lieder-Edda",
    "Meditations": "Selbstbetrachtungen",
    "American Standard Version": "American Standard Version (Bibelübersetzung)",
    "The Meaning of the Glorious Koran": "Die Bedeutung des ehrwürdigen Korans",
    "The Masnavi": "Masnavi",
    "Original project writing": "Eigene Texte des Projekts",
    "Original BabuniVibez reflections inspired by historical works; no third-party translation text reproduced.": "Eigene Reflexionen von BabuniVibez, inspiriert von historischen Werken; keine fremden Übersetzungstexte übernommen.",
    "Historical English translation, public domain in US and ordinary EU copyright terms; preserve edition and attribution.": "Historische englische Übersetzung, nach US-Recht und regulärer EU-Schutzfrist gemeinfrei; Ausgabe und Zuschreibung beibehalten.",
    "Historical work or translation published before 1931; original wording public domain in the US and ordinary Swedish/EU term (author or translator deceased more than 70 years). Only the short historical excerpt, not modern editorial notes or Gutenberg branding. Original accompanying reflections by BabuniVibez / ChatGPT.": "Historisches Werk oder Übersetzung, vor 1931 veröffentlicht; ursprünglicher Wortlaut nach US-Recht und regulärer schwedischer/EU-Schutzfrist gemeinfrei (Autor oder Übersetzer seit über 70 Jahren verstorben). Nur der kurze historische Auszug, keine modernen redaktionellen Anmerkungen oder Gutenberg-Marken. Eigene begleitende Reflexionen von BabuniVibez / ChatGPT.",
    "Chinese calendar data by chinesezodiac.com, CC BY 4.0, https://chinesezodiac.com/data/chinese-calendar. https://creativecommons.org/licenses/by/4.0/ Transcribed Gregorian month/day values only for 1901–2100. The 1900 date is listed separately by the publisher from pinyin.info; used only as factual prior-year context. Future dates may be revised.": "Chinesische Kalenderdaten von chinesezodiac.com, CC BY 4.0, https://chinesezodiac.com/data/chinese-calendar. https://creativecommons.org/licenses/by/4.0/ Nur gregorianische Monats- und Tageswerte für 1901–2100 übertragen. Das Datum von 1900 führt der Herausgeber gesondert aus pinyin.info auf; es dient nur als sachlicher Vorjahreskontext. Zukünftige Daten können revidiert werden.",
    "Original source title": "Originaltitel der Quelle",
    "Recorded source wording": "Aufgezeichneter Quellenwortlaut",
    "Lebanese-American literature": "Libanesisch-amerikanische Literatur",
    "British philosophy": "Britische Philosophie",
    "The Prophet": "Der Prophet",
    "Stray Birds": "Verirrte Vögel",
    "On Liberty": "Über die Freiheit",
    "Sadhana: The Realisation of Life": "Sadhana: Die Verwirklichung des Lebens",
    "1923, original English text": "1923, englischer Originaltext",
    "1916 English edition by the author": "Englische Ausgabe des Autors von 1916",
    "1859 work, historical English text": "Werk von 1859, historischer englischer Text",
    "1913, historical English text": "1913, historischer englischer Text",
    "On Work": "Über die Arbeit",
    "On Marriage (excerpt)": "Über die Ehe (Auszug)",
    "Poem 65": "Gedicht 65",
    "Chapter II — Of the Liberty of Thought and Discussion": "Kapitel II – Über die Gedanken- und Diskussionsfreiheit",
    "Passage beginning “This world-song”": "Passage beginnend mit „This world-song“",
    "W6 original project collection": "W6-Originalsammlung des Projekts",
    "Traditional English proverbs": "Traditionelle englische Sprichwörter",
    "American proverbial wisdom": "Amerikanische Spruchweisheit",
    "European proverbial wisdom": "Europäische Spruchweisheit",
    "Chinese proverbial wisdom": "Chinesische Spruchweisheit",
    "Yoruba proverbial wisdom": "Spruchweisheit der Yoruba",
    "Traditional saying (recorded by Honor C. Appleton)": "Überliefertes Sprichwort (aufgezeichnet von Honor C. Appleton)",
    "Traditional sayings (collected by F. Edward Hulme)": "Überlieferte Sprichwörter (gesammelt von F. Edward Hulme)",
    "Benjamin Franklin (recorded maxims)": "Benjamin Franklin (überlieferte Sinnsprüche)",
    "Traditional saying (collected by Walter K. Kelly)": "Überliefertes Sprichwort (gesammelt von Walter K. Kelly)",
    "Traditional saying (collected by Henry G. Bohn)": "Überliefertes Sprichwort (gesammelt von Henry G. Bohn)",
    "Traditional saying (collected by Thomas Preston)": "Überliefertes Sprichwort (gesammelt von Thomas Preston)",
    "Traditional sayings (recorded in The Atlantic Monthly)": "Überlieferte Sprichwörter (aufgezeichnet in The Atlantic Monthly)",
    "Chinese saying (recorded by N. B. Dennys)": "Chinesisches Sprichwort (aufgezeichnet von N. B. Dennys)",
    "Yoruba saying (as reported by Thomas Wright)": "Sprichwort der Yoruba (nach Thomas Wright)",
    "Dumpy Proverbs": "Dumpy Proverbs – Sprichwörter",
    "Proverb Lore": "Sprichwortkunde",
    "Franklin's Way to Wealth; or, Poor Richard Improved": "Franklins Weg zum Wohlstand; oder Poor Richard Improved",
    "Proverbs of All Nations": "Sprichwörter aller Nationen",
    "A Polyglot of Foreign Proverbs": "Mehrsprachige Sammlung ausländischer Sprichwörter",
    "A Dictionary of English Proverbs and Proverbial Phrases": "Wörterbuch englischer Sprichwörter und Redensarten",
    "The Atlantic Monthly, Volume 11, No. 64": "The Atlantic Monthly, Band 11, Nr. 64",
    "The Folk-Lore of China": "Chinesische Volksüberlieferung",
    "The Life of Sir Richard Burton": "Das Leben von Sir Richard Burton",
    "1903 edition": "Ausgabe von 1903",
    "Historical edition, 1902": "Historische Ausgabe von 1902",
    "1810 edition": "Ausgabe von 1810",
    "Historical nineteenth-century edition": "Historische Ausgabe des 19. Jahrhunderts",
    "1857 edition": "Ausgabe von 1857",
    "Historical edition": "Historische Ausgabe",
    "February 1863 issue": "Ausgabe vom Februar 1863",
    "1876 English-language edition": "Englischsprachige Ausgabe von 1876",
    "1906 English-language edition": "Englischsprachige Ausgabe von 1906",
    "Proverb heading": "Sprichwortüberschrift",
    "Passage beginning “A proverb still in common use”": "Abschnitt beginnend mit „A proverb still in common use“",
    "Passage beginning “Very familiar examples are these”": "Abschnitt beginnend mit „Very familiar examples are these“",
    "Passage beginning “It is true, there is much to be done” (excerpt)": "Abschnitt beginnend mit „It is true, there is much to be done“ (Auszug)",
    "Beginning and End": "Anfang und Ende",
    "English translation entry: Better late than never": "Englischer Übersetzungseintrag: Better late than never",
    "Dictionary entry: Practice": "Wörterbucheintrag: Practice",
    "Passage beginning “Notice a few examples of this sort”": "Abschnitt beginnend mit „Notice a few examples of this sort“",
    "Passage beginning “Proverbs, then, are results of observation”": "Abschnitt beginnend mit „Proverbs, then, are results of observation“",
    "Passage comparing “There’s a time for all things” with a Chinese business proverb": "Abschnitt, der „There’s a time for all things“ mit einem chinesischen Geschäftssprichwort vergleicht",
    "Passage on Burton's collection of West African proverbs; reported from Yoruba country": "Abschnitt über Burtons Sammlung westafrikanischer Sprichwörter; aus dem Gebiet der Yoruba berichtet",
    "W7 original project collection": "W7-Originalsammlung des Projekts",
    "Historical public-domain proverb or excerpt as recorded in the named edition; no modern editorial material reproduced. German and Swedish are new project translations of the recorded English text; original accompanying reflections by BabuniVibez / ChatGPT.": "Historisches gemeinfreies Sprichwort oder Auszug aus der genannten Ausgabe; kein modernes redaktionelles Material übernommen. Deutsch und Schwedisch sind neue Projektübersetzungen des aufgezeichneten englischen Textes; eigene begleitende Reflexionen von BabuniVibez / ChatGPT.",
    "W8 original project collection": "W8-Originalsammlung des Projekts",
    "Historical public-domain excerpt from the recorded edition; no modern editorial material reproduced. German and Swedish are new project translations of the recorded English text; accompanying reflections are original BabuniVibez / ChatGPT writing.": "Historischer gemeinfreier Auszug aus der angegebenen Ausgabe; kein modernes redaktionelles Material übernommen. Deutsch und Schwedisch sind neue Projektübersetzungen des angegebenen englischen Textes; die begleitenden Reflexionen sind Originaltexte von BabuniVibez / ChatGPT.",
    "Bibliographic reference only. All associated reflections are original BabuniVibez / ChatGPT writing; no passage from the cited edition is reproduced.": "Nur bibliografischer Verweis. Alle zugehörigen Reflexionen sind Originaltexte von BabuniVibez / ChatGPT; keine Passage der angegebenen Ausgabe wird wiedergegeben.",
    "Japanese ethical literature": "Japanische ethische Literatur",
    "Bushido, the Soul of Japan": "Bushido, die Seele Japans",
    "1905 revised English edition": "1905, überarbeitete englische Ausgabe",
    "Politeness": "Höflichkeit",
    "African American autobiography": "Afroamerikanische Autobiografie",
    "Up from Slavery: An Autobiography": "Aus der Sklaverei: Eine Autobiografie",
    "1901 English work": "1901, englisches Werk",
    "Passage beginning “Before the end of the year” (excerpt)": "Passage mit dem Beginn „Before the end of the year“ (Auszug)",
    "South African literature": "Südafrikanische Literatur",
    "The Story of an African Farm": "Die Geschichte einer afrikanischen Farm",
    "1883 English novel": "1883, englischsprachiger Roman",
    "Waldo's account of his journey, passage beginning “Work is good”": "Waldos Reisebericht, Passage mit dem Beginn „Work is good“",
    "North Indian Bhakti poetry": "Nordindische Bhakti-Dichtung",
    "Songs of Kabir": "Lieder Kabirs",
    "Rabindranath Tagore, 1915 English translation": "Rabindranath Tagore, englische Übersetzung von 1915",
    "Line beginning “The river and its waves” (excerpt)": "Vers mit dem Beginn „The river and its waves“ (Auszug)",
    "Tibetan folk literature": "Tibetische Volksliteratur",
    "Folk tales from Tibet": "Volksmärchen aus Tibet",
    "W. F. O’Connor, 1906 English collection": "W. F. O’Connor, englische Sammlung von 1906",
    "Dialogue beginning “This grain is in return” (excerpt)": "Dialog mit dem Beginn „This grain is in return“ (Auszug)",
    "Traditional tale (collected and translated by W. F. O’Connor)": "Traditionelle Erzählung (gesammelt und übersetzt von W. F. O’Connor)",
    "Philippine literature and social thought": "Philippinische Literatur und Sozialdenken",
    "The Indolence of the Filipino": "Die vermeintliche Trägheit der Filipinos",
    "1890 essay; Charles Derbyshire English translation": "Essay von 1890; englische Übersetzung von Charles Derbyshire",
    "Essay on circumstances and social conditions": "Essay über Umstände und soziale Bedingungen",
    "Gulistan": "Rosengarten",
    "Edward Rehatsek, 1888 English translation": "Edward Rehatsek, englische Übersetzung von 1888",
    "Chapter III — On the Excellence of Contentment": "Kapitel III – Über den Wert der Zufriedenheit",
    "American disability literature": "Amerikanische Literatur über Behinderung",
    "The Story of My Life": "Die Geschichte meines Lebens",
    "1903 English work; bibliographic reference only": "1903, englisches Werk; nur bibliografischer Verweis",
    "Autobiographical passages about learning and sensory experience": "Autobiografische Passagen über Lernen und Sinneserfahrung",
    "African American social thought": "Afroamerikanisches Sozialdenken",
    "The Souls of Black Folk": "Die Seelen des schwarzen Volkes",
    "Of the Training of Black Men": "Über die Bildung schwarzer Männer"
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
    "A new version of BabuniVibez is ready. Your birthday and settings stay as they are.": "En ny version av BabuniVibez är klar. Ditt födelsedatum och dina inställningar finns kvar.",
    "Update now": "Uppdatera nu",
    "Updating…": "Uppdaterar …",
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
    "Inspired by": "Inspirerad av",
    "Translated from the recorded English edition by BabuniVibez / ChatGPT.": "Översatt från den angivna engelska utgåvan av BabuniVibez / ChatGPT.",
    "BabuniVibez — A little wisdom for every day": "BabuniVibez – Lite visdom för varje dag",
    "BabuniVibez needs local JavaScript to calculate your daily message.": "BabuniVibez behöver lokalt JavaScript för att beräkna dagens tanke.",
    "Chinese lunisolar calendar": "Kinesisk lunisolarkalender",
    "Ancient Greek philosophy": "Antik grekisk filosofi",
    "Renaissance philosophy": "Renässansfilosofi",
    "American transcendentalism": "Amerikansk transcendentalism",
    "Taoism": "Daoism",
    "French Renaissance philosophy": "Fransk renässansfilosofi",
    "Japanese aesthetics and tea culture": "Japansk estetik och tekultur",
    "Bengali literature": "Bengalisk litteratur",
    "Greek fable tradition": "Grekisk fabeltradition",
    "Confucianism": "Konfucianism",
    "Buddhism": "Buddhism",
    "Stoicism": "Stoicism",
    "Hindu traditions": "Hinduiska traditioner",
    "Old Norse literature": "Fornnordisk litteratur",
    "Confucian philosophy": "Konfuciansk filosofi",
    "Jewish and Christian scriptural wisdom": "Judisk och kristen skriftvisdom",
    "Islam": "Islam",
    "Persian Sufi poetry": "Persisk sufipoesi",
    "Persian ethical literature": "Persisk etisk litteratur",
    "Taoist philosophy": "Daoistisk filosofi",
    "1901–2100 plus 1900 context": "1901–2100 med 1900 som bakgrund",
    "D. P. Chase translation, first published 1847": "D. P. Chases översättning, först utgiven 1847",
    "1625, historical English text": "1625, historisk engelsk text",
    "1841, historical English text": "1841, historisk engelsk text",
    "James Legge, 1891 translation": "James Legge, översättning från 1891",
    "Charles Cotton translation, W. C. Hazlitt edition, 1877": "Charles Cottons översättning, W. C. Hazlitts utgåva, 1877",
    "1906, original English text": "1906, engelsk originaltext",
    "1912 English rendering by the author": "Författarens engelska version från 1912",
    "1854, historical English text": "1854, historisk engelsk text",
    "M2 collection": "M2-samlingen",
    "Historical Greek work": "Historiskt grekiskt verk",
    "F. Max Müller, 1881 translation": "F. Max Müller, översättning från 1881",
    "Historical Chinese work": "Historiskt kinesiskt verk",
    "Charles Cotton translation, 1685–1686": "Charles Cottons översättning, 1685–1686",
    "Benjamin Jowett translation": "Benjamin Jowetts översättning",
    "1901 edition": "Utgåva från 1901",
    "Historical Persian work": "Historiskt persiskt verk",
    "Historical Latin work": "Historiskt latinskt verk",
    "English edition, 1912": "Engelsk utgåva, 1912",
    "The Lion and the Mouse": "Lejonet och musen",
    "Book II": "Bok II",
    "Book II (excerpt)": "Bok II (utdrag)",
    "Of Studies": "Om studier",
    "Book I, opening saying": "Bok I, inledande utsaga",
    "Verse 5": "Vers 5",
    "Self-Reliance": "Självtillit",
    "Self-Reliance (short excerpt; footnote omitted)": "Självtillit (kort utdrag; fotnot utelämnad)",
    "Section 1": "Avsnitt 1",
    "Chapter II, passage corresponding to 2.47": "Kapitel II, avsnitt motsvarande 2.47",
    "Stanza 10 (excerpt; line breaks normalized)": "Strof 10 (utdrag; radbrytningar normaliserade)",
    "Chapter 64 (excerpt)": "Kapitel 64 (utdrag)",
    "Chapter 33": "Kapitel 33",
    "Book IV": "Bok IV",
    "General ethical themes": "Allmänna etiska teman",
    "Of Experience": "Om erfarenhet",
    "Of Solitude": "Om ensamhet",
    "I. The Cup of Humanity": "I. Mänsklighetens kopp",
    "Apology": "Försvarstal",
    "Proverbs 15:1": "Ordspråksboken 15:1",
    "94:5 (English rendering)": "94:5 (engelsk återgivning)",
    "Masnavi, general themes": "Masnavi, allmänna teman",
    "Gulistan, general ethical themes": "Gulistan, allmänna etiska teman",
    "On the Shortness of Life": "Om livets korthet",
    "Poem 69": "Dikt 69",
    "Where I Lived, and What I Lived For": "Var jag bodde och vad jag levde för",
    "General philosophical themes": "Allmänna filosofiska teman",
    "original project collection": "Projektets originalsamling",
    "W5 original project collection": "W5-projektets originalsamling",
    "W5 multilingual original collection": "W5:s flerspråkiga originalsamling",
    "Laozi (traditional attribution)": "Laozi (traditionell tillskrivning)",
    "Aesop (traditional attribution)": "Aisopos (traditionell tillskrivning)",
    "Dhammapada (traditional Buddhist verses)": "Dhammapada (traditionella buddhistiska verser)",
    "Bhagavad Gita (traditional text)": "Bhagavad Gita (traditionell text)",
    "Hávamál (anonymous traditional poem)": "Hávamál (anonym traditionell dikt)",
    "Chinese New Year dates": "Datum för kinesiskt nyår",
    "Nicomachean Ethics": "Den nikomachiska etiken",
    "Essays": "Essäer",
    "Essays: First Series": "Essäer: första serien",
    "Tao Teh King": "Dao De Jing",
    "The Book of Tea": "Teboken",
    "Original daily messages": "Egna dagliga budskap",
    "Aesop's Fables": "Aisopos fabler",
    "The Sayings of Confucius": "Konfucius samtal",
    "Enchiridion": "Handbok",
    "The Song Celestial": "Den himmelska sången",
    "The Elder or Poetic Edda": "Den äldre eller poetiska Eddan",
    "Meditations": "Självbetraktelser",
    "American Standard Version": "American Standard Version (bibelöversättning)",
    "The Meaning of the Glorious Koran": "Den härliga Koranens innebörd",
    "The Masnavi": "Masnavi",
    "Original project writing": "Projektets egna texter",
    "Original BabuniVibez reflections inspired by historical works; no third-party translation text reproduced.": "BabuniVibez egna reflektioner inspirerade av historiska verk; inga översättningstexter från tredje part återgivna.",
    "Historical English translation, public domain in US and ordinary EU copyright terms; preserve edition and attribution.": "Historisk engelsk översättning, fri från upphovsrätt i USA och enligt ordinarie EU-skyddstid; bevara utgåva och tillskrivning.",
    "Historical work or translation published before 1931; original wording public domain in the US and ordinary Swedish/EU term (author or translator deceased more than 70 years). Only the short historical excerpt, not modern editorial notes or Gutenberg branding. Original accompanying reflections by BabuniVibez / ChatGPT.": "Historiskt verk eller översättning publicerad före 1931; ursprunglig ordalydelse fri från upphovsrätt i USA och enligt ordinarie svensk/EU-skyddstid (författaren eller översättaren avled för mer än 70 år sedan). Endast det korta historiska utdraget, inga moderna redaktionella kommentarer eller Gutenbergs varumärken. Egna medföljande reflektioner av BabuniVibez / ChatGPT.",
    "Chinese calendar data by chinesezodiac.com, CC BY 4.0, https://chinesezodiac.com/data/chinese-calendar. https://creativecommons.org/licenses/by/4.0/ Transcribed Gregorian month/day values only for 1901–2100. The 1900 date is listed separately by the publisher from pinyin.info; used only as factual prior-year context. Future dates may be revised.": "Kinesiska kalenderdata från chinesezodiac.com, CC BY 4.0, https://chinesezodiac.com/data/chinese-calendar. https://creativecommons.org/licenses/by/4.0/ Endast gregorianska månads- och dagsvärden för 1901–2100 har överförts. Datumet för 1900 anges separat av utgivaren från pinyin.info; det används endast som faktisk bakgrund för föregående år. Framtida datum kan revideras.",
    "Original source title": "Källans originaltitel",
    "Recorded source wording": "Källans angivna ordalydelse",
    "Lebanese-American literature": "Libanesisk-amerikansk litteratur",
    "British philosophy": "Brittisk filosofi",
    "The Prophet": "Profeten",
    "Stray Birds": "Strövande fåglar",
    "On Liberty": "Om friheten",
    "Sadhana: The Realisation of Life": "Sadhana: Livets förverkligande",
    "1923, original English text": "1923, engelsk originaltext",
    "1916 English edition by the author": "Författarens engelska utgåva från 1916",
    "1859 work, historical English text": "Verk från 1859, historisk engelsk text",
    "1913, historical English text": "1913, historisk engelsk text",
    "On Work": "Om arbetet",
    "On Marriage (excerpt)": "Om äktenskapet (utdrag)",
    "Poem 65": "Dikt 65",
    "Chapter II — Of the Liberty of Thought and Discussion": "Kapitel II – Om tankens och diskussionens frihet",
    "Passage beginning “This world-song”": "Avsnitt som börjar med ”This world-song”",
    "W6 original project collection": "W6-projektets originalsamling",
    "Traditional English proverbs": "Traditionella engelska ordspråk",
    "American proverbial wisdom": "Amerikansk ordspråksvisdom",
    "European proverbial wisdom": "Europeisk ordspråksvisdom",
    "Chinese proverbial wisdom": "Kinesisk ordspråksvisdom",
    "Yoruba proverbial wisdom": "Yorubafolkets ordspråksvisdom",
    "Traditional saying (recorded by Honor C. Appleton)": "Traditionellt ordspråk (återgivet av Honor C. Appleton)",
    "Traditional sayings (collected by F. Edward Hulme)": "Traditionella ordspråk (samlade av F. Edward Hulme)",
    "Benjamin Franklin (recorded maxims)": "Benjamin Franklin (återgivna tänkespråk)",
    "Traditional saying (collected by Walter K. Kelly)": "Traditionellt ordspråk (samlat av Walter K. Kelly)",
    "Traditional saying (collected by Henry G. Bohn)": "Traditionellt ordspråk (samlat av Henry G. Bohn)",
    "Traditional saying (collected by Thomas Preston)": "Traditionellt ordspråk (samlat av Thomas Preston)",
    "Traditional sayings (recorded in The Atlantic Monthly)": "Traditionella ordspråk (återgivna i The Atlantic Monthly)",
    "Chinese saying (recorded by N. B. Dennys)": "Kinesiskt ordspråk (återgivet av N. B. Dennys)",
    "Yoruba saying (as reported by Thomas Wright)": "Yorubaspråkigt ordspråk (enligt Thomas Wright)",
    "Dumpy Proverbs": "Dumpy Proverbs – ordspråk",
    "Proverb Lore": "Ordspråkskunskap",
    "Franklin's Way to Wealth; or, Poor Richard Improved": "Franklins väg till välstånd; eller Poor Richard Improved",
    "Proverbs of All Nations": "Ordspråk från alla nationer",
    "A Polyglot of Foreign Proverbs": "Flerspråkig samling utländska ordspråk",
    "A Dictionary of English Proverbs and Proverbial Phrases": "Ordbok över engelska ordspråk och talesätt",
    "The Atlantic Monthly, Volume 11, No. 64": "The Atlantic Monthly, volym 11, nr 64",
    "The Folk-Lore of China": "Kinesisk folktro och tradition",
    "The Life of Sir Richard Burton": "Sir Richard Burtons liv",
    "1903 edition": "1903 års utgåva",
    "Historical edition, 1902": "Historisk utgåva från 1902",
    "1810 edition": "1810 års utgåva",
    "Historical nineteenth-century edition": "Historisk utgåva från 1800-talet",
    "1857 edition": "1857 års utgåva",
    "Historical edition": "Historisk utgåva",
    "February 1863 issue": "Februarinumret 1863",
    "1876 English-language edition": "Engelskspråkig utgåva från 1876",
    "1906 English-language edition": "Engelskspråkig utgåva från 1906",
    "Proverb heading": "Ordspråkets rubrik",
    "Passage beginning “A proverb still in common use”": "Avsnitt som börjar med ”A proverb still in common use”",
    "Passage beginning “Very familiar examples are these”": "Avsnitt som börjar med ”Very familiar examples are these”",
    "Passage beginning “It is true, there is much to be done” (excerpt)": "Avsnitt som börjar med ”It is true, there is much to be done” (utdrag)",
    "Beginning and End": "Början och slut",
    "English translation entry: Better late than never": "Engelsk översättning: Better late than never",
    "Dictionary entry: Practice": "Ordboksuppslag: Practice",
    "Passage beginning “Notice a few examples of this sort”": "Avsnitt som börjar med ”Notice a few examples of this sort”",
    "Passage beginning “Proverbs, then, are results of observation”": "Avsnitt som börjar med ”Proverbs, then, are results of observation”",
    "Passage comparing “There’s a time for all things” with a Chinese business proverb": "Avsnitt som jämför ”There’s a time for all things” med ett kinesiskt ordspråk om arbete",
    "Passage on Burton's collection of West African proverbs; reported from Yoruba country": "Avsnitt om Burtons samling västafrikanska ordspråk; återgivet från Yorubaområdet",
    "W7 original project collection": "W7-projektets originalsamling",
    "Historical public-domain proverb or excerpt as recorded in the named edition; no modern editorial material reproduced. German and Swedish are new project translations of the recorded English text; original accompanying reflections by BabuniVibez / ChatGPT.": "Historiskt ordspråk eller utdrag i allmän ägo enligt den angivna utgåvan; inget modernt redaktionellt material återges. Tyska och svenska är nya projektöversättningar av den återgivna engelska texten; egna tillhörande reflektioner av BabuniVibez / ChatGPT.",
    "W8 original project collection": "W8-projektets originalsamling",
    "Historical public-domain excerpt from the recorded edition; no modern editorial material reproduced. German and Swedish are new project translations of the recorded English text; accompanying reflections are original BabuniVibez / ChatGPT writing.": "Historiskt utdrag i allmän ägo från den angivna utgåvan; inget modernt redaktionellt material återges. Tyska och svenska är nya projektöversättningar av den återgivna engelska texten; de tillhörande reflektionerna är originaltexter av BabuniVibez / ChatGPT.",
    "Bibliographic reference only. All associated reflections are original BabuniVibez / ChatGPT writing; no passage from the cited edition is reproduced.": "Endast bibliografisk hänvisning. Alla tillhörande reflektioner är originaltexter av BabuniVibez / ChatGPT; inga avsnitt ur den angivna utgåvan återges.",
    "Japanese ethical literature": "Japansk etisk litteratur",
    "Bushido, the Soul of Japan": "Bushido, Japans själ",
    "1905 revised English edition": "1905, reviderad engelsk utgåva",
    "Politeness": "Hövlighet",
    "African American autobiography": "Afroamerikansk självbiografi",
    "Up from Slavery: An Autobiography": "Ur slaveriet: En självbiografi",
    "1901 English work": "1901, engelskt verk",
    "Passage beginning “Before the end of the year” (excerpt)": "Avsnitt som börjar med ”Before the end of the year” (utdrag)",
    "South African literature": "Sydafrikansk litteratur",
    "The Story of an African Farm": "Berättelsen om en afrikansk farm",
    "1883 English novel": "1883, engelskspråkig roman",
    "Waldo's account of his journey, passage beginning “Work is good”": "Waldos reseskildring, avsnitt som börjar med ”Work is good”",
    "North Indian Bhakti poetry": "Nordindisk bhaktidiktning",
    "Songs of Kabir": "Kabirs sånger",
    "Rabindranath Tagore, 1915 English translation": "Rabindranath Tagore, engelsk översättning från 1915",
    "Line beginning “The river and its waves” (excerpt)": "Rad som börjar med ”The river and its waves” (utdrag)",
    "Tibetan folk literature": "Tibetansk folklitteratur",
    "Folk tales from Tibet": "Folksagor från Tibet",
    "W. F. O’Connor, 1906 English collection": "W. F. O’Connor, engelsk samling från 1906",
    "Dialogue beginning “This grain is in return” (excerpt)": "Dialog som börjar med ”This grain is in return” (utdrag)",
    "Traditional tale (collected and translated by W. F. O’Connor)": "Traditionell berättelse (samlad och översatt av W. F. O’Connor)",
    "Philippine literature and social thought": "Filippinsk litteratur och samhällstänkande",
    "The Indolence of the Filipino": "Filippinernas påstådda lättja",
    "1890 essay; Charles Derbyshire English translation": "Essä från 1890; engelsk översättning av Charles Derbyshire",
    "Essay on circumstances and social conditions": "Essä om omständigheter och samhällsvillkor",
    "Gulistan": "Rosenträdgården",
    "Edward Rehatsek, 1888 English translation": "Edward Rehatsek, engelsk översättning från 1888",
    "Chapter III — On the Excellence of Contentment": "Kapitel III – Om förnöjsamhetens värde",
    "American disability literature": "Amerikansk litteratur om funktionsnedsättning",
    "The Story of My Life": "Berättelsen om mitt liv",
    "1903 English work; bibliographic reference only": "1903, engelskt verk; endast bibliografisk hänvisning",
    "Autobiographical passages about learning and sensory experience": "Självbiografiska avsnitt om lärande och sinnesupplevelser",
    "African American social thought": "Afroamerikanskt samhällstänkande",
    "The Souls of Black Folk": "Det svarta folkets själar",
    "Of the Training of Black Men": "Om svarta mäns utbildning"
  }
};
export const translate = (text,locale='en') => UI_TEXT[locale]?.[text] ?? text;

export function formatQuote(text,locale='en'){
  return locale==='de'?'„'+text+'“':locale==='sv'?'”'+text+'”':'“'+text+'”';
}
