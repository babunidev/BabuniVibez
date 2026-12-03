// Node.js 22+ development smoke test with native Web Crypto and the current data module.
import assert from 'node:assert/strict';
import { WisdomLibrary, parseCivil, validProfile, newSeed, formatQuote, translate } from '../web/engine.mjs';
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

assert.equal(formatQuote('texte','fr'),'«\u202ftexte\u202f»');
assert.equal(translate('Offline ready','fr'),'Prêt hors ligne');
assert.equal(translate('Update available','fr'),'Mise à jour disponible');
assert.equal(translate('Original source title','fr'),'Titre original de la source');
assert.equal(formatQuote('tekstas','lt'),'„tekstas“');
assert.equal(translate('Offline ready','lt'),'Paruošta naudoti be interneto');
assert.equal(translate('Update available','lt'),'Galimas atnaujinimas');
assert.equal(translate('Original source title','lt'),'Originalus šaltinio pavadinimas');
assert.equal(formatQuote('texto','es'),'«texto»');
assert.equal(translate('Offline ready','es'),'Listo sin conexión');
assert.equal(translate('Update available','es'),'Actualización disponible');
assert.equal(translate('Original source title','es'),'Título original de la fuente');
for(const locale of ['de','sv','fr','lt','es']){
  const themes=new Set(), modes=new Set(), used=new Set();
  assert.equal(Object.keys(data.translations[locale]).length,data.texts.length);
  assert.ok(data.texts.every(r=>data.translations[locale][r.id]?.trim()));
  for(let i=0;i<1000;i++){
    const seed=i.toString(16).padStart(32,'0');
    const en=await library.daily('1990-03-15','2026-12-02',seed,'en');
    const a=await library.daily('1990-03-15','2026-12-02',seed,locale);
    assert.deepEqual(a,await library.daily('1990-03-15','2026-12-02',seed,locale));
    assert.deepEqual(a.ids,en.ids);
    assert.equal(a.theme,en.theme);
    assert.equal(a.mode,en.mode);
    assert.deepEqual(a.source,en.source);
    assert.equal(a.locator,en.locator);
    const parts=a.ids.map(id=>data.translations[locale][id]);
    if(a.mode==='quote'){
      assert.equal(a.quote,parts[0]);assert.equal(a.reflection,parts[1]);
      assert.equal(a.translatedQuote,true);
      assert.equal(a.text,formatQuote(parts[0],locale)+' '+parts[1]);
    }else{
      assert.equal(a.text,parts.join(' '));
    }
    themes.add(a.theme);modes.add(a.mode);a.ids.forEach(id=>used.add(id));
  }
  assert.equal(themes.size,40);assert.equal(modes.size,3);
  console.log('PASS: '+locale+' full translation coverage, all 3 modes, identical daily IDs, '+used.size+' IDs exercised');
}
