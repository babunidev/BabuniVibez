// Node.js 22+ development smoke test with native Web Crypto and the current data module.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { WisdomLibrary, LOCALES, parseCivil, validProfile, newSeed, formatQuote, translate } from '../web/engine.mjs';
import data from '../web/wisdom-data.mjs';

const library = new WisdomLibrary(data);
const ids = new Set(data.quotes.map(q => q.id)), seen = new Set(), themes = new Set();
for (let i=0; i<1000; i++) {
  const birth = `${1901+i%125}-03-15`;
  const day = `2026-12-${String(1+i%28).padStart(2,'0')}`;
  const seed = i.toString(16).padStart(32,'0');
  const a = await library.daily(birth,day,seed);
  assert.deepEqual(a,await library.daily(birth,day,seed));
  assert.ok(ids.has(a.id) && a.source && a.locator && a.quote);
  assert.equal(a.text, formatQuote(a.quote,'en'));
  seen.add(a.id); themes.add(a.theme);
}
// Every language shows the same quotation; each version is either a sourced wording or a marked AI translation.
for (const locale of LOCALES) {
  for (let i=0; i<300; i++) {
    const seed=i.toString(16).padStart(32,'0');
    const en=await library.daily('1990-03-15','2026-12-02',seed,'en');
    const a=await library.daily('1990-03-15','2026-12-02',seed,locale);
    assert.equal(a.id,en.id); assert.equal(a.theme,en.theme); assert.deepEqual(a.source,en.source);
    const v=data.quotes.find(q=>q.id===a.id).versions[locale];
    assert.equal(a.quote,v.text); assert.equal(a.text,formatQuote(v.text,locale));
    if(v.ai){assert.equal(a.ai,v.ai);assert.equal(a.wording,null);assert.ok(a.from.text);}
    else{assert.equal(a.ai,null);assert.equal(a.wording.id,v.source);}
  }
}
// The Python reference chooses the same quotation.
for (const [birth,day,seed] of [['1990-03-15','2027-01-01','0123456789abcdef0123456789abcdef'],
    ['1901-01-01','2100-12-31','f'.repeat(32)],['2000-02-29','2026-12-02','0'.repeat(32)]]) {
  const py=JSON.parse(execFileSync('python3',['tools/library.py','--birth',birth,'--day',day,'--seed',seed,'--locale','de'],{encoding:'utf8'}));
  const js=await library.daily(birth,day,seed,'de');
  assert.equal(js.id,py.id); assert.equal(js.quote,py.quote); assert.equal(js.ai,py.ai);
}
assert.equal(parseCivil('2000-02-29').weekday,1);
assert.equal(library.profile('2026-02-17').chinese,'horse');
assert.equal(validProfile({birth:'2027-01-01',seed:'0'.repeat(32)},'2026-12-02'),false);
assert.match(newSeed(),/^[0-9a-f]{32}$/);
assert.throws(()=>new WisdomLibrary({...data,quotes:[{...data.quotes[0],versions:{...data.quotes[0].versions,de:{text:'x'}}}]}),/Invalid bundled library/);
assert.equal(formatQuote('texte','fr'),'«\u202ftexte\u202f»');
assert.equal(formatQuote('tekstas','lt'),'„tekstas“');
assert.equal(formatQuote('texto','es'),'«texto»');
assert.equal(translate('Offline ready','fr'),'Prêt hors ligne');
assert.equal(translate('Update available','lt'),'Galimas atnaujinimas');
assert.equal(translate('Original source title','es'),'Título original de la fuente');
assert.equal(translate('AI translation','de'),'KI-Übersetzung');
console.log(JSON.stringify({runtime:process.version,quotations:data.quotes.length,profiles:1000,distinct:seen.size,themes:themes.size}));
console.log('PASS: quotation engine deterministic, identical in all '+LOCALES.length+' languages and in the Python reference');
