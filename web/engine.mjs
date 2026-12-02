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
  async daily(birth, day, seed) {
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
