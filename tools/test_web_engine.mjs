// Node.js 22+ development smoke test with native Web Crypto and the current data module.
import assert from 'node:assert/strict';
import { WisdomLibrary, parseCivil, validProfile, newSeed } from '../web/engine.mjs';
import data from '../web/wisdom-data.mjs';

const library = new WisdomLibrary(data);
const modes = {}, texts = new Set(), ids = new Set(data.texts.map(r => r.id));
for (let i=0; i<1000; i++) {
  const birth = `${1901+i%125}-03-15`;
  const day = `2026-12-${String(1+i%28).padStart(2,'0')}`;
  const seed = i.toString(16).padStart(32,'0');
  const a = await library.daily(birth,day,seed);
  assert.deepEqual(a,await library.daily(birth,day,seed));
  assert.ok(a.text && a.ids.every(id=>ids.has(id)));
  if (a.mode==='quote') assert.ok(a.source && a.quote && a.reflection);
  modes[a.mode] = (modes[a.mode]||0)+1;
  texts.add(a.text);
}
assert.equal(parseCivil('2000-02-29').weekday,1);
assert.equal(library.profile('2026-02-17').chinese,'horse');
assert.equal(validProfile({birth:'2027-01-01',seed:'0'.repeat(32)},'2026-12-02'),false);
assert.match(newSeed(),/^[0-9a-f]{32}$/);
console.log(JSON.stringify({runtime:process.version,records:data.texts.length,profiles:1000,distinct:texts.size,modes}));

for(const locale of ['de','sv']){
  const themes=new Set(), ids=new Set();
  for(let i=0;i<1000;i++){
    const seed=i.toString(16).padStart(32,'0');
    const a=await library.daily('1990-03-15','2026-12-02',seed,locale);
    assert.deepEqual(a,await library.daily('1990-03-15','2026-12-02',seed,locale));
    assert.equal(a.text,data.translations[locale][a.ids[0]]);
    assert.equal(a.mode,'complete');
    themes.add(a.theme);ids.add(a.ids[0]);
  }
  assert.equal(themes.size,40);
  assert.equal(Object.keys(data.translations[locale]).length,80);
  console.log('PASS: '+locale+' localized complete messages across '+themes.size+' themes ('+ids.size+' distinct IDs)');
}
