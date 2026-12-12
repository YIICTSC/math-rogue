import assert from 'node:assert/strict';
import {ARDUBOY_CATALOG,ARDUBOY_CATEGORIES,ARDUBOY_CART_BUILDER_URL,arduboyCatalogAssetUrl} from '../src/mini-games/arduboy/arduboyCatalog.ts';

assert.equal(ARDUBOY_CART_BUILDER_URL,'https://www.bloggingadeadhorse.com/cart/CartBuilder.html?file=flashcart-index&list=BigFX');
assert.equal(ARDUBOY_CATALOG.length,534);
assert.equal(new Set(ARDUBOY_CATALOG.map(x=>x.hexUrl)).size,534);
assert.ok(ARDUBOY_CATALOG.every(x=>x.title&&x.id&&x.hexUrl.endsWith('.hex')));
assert.equal(ARDUBOY_CATALOG[0].title,'Hopper');
assert.equal(ARDUBOY_CATALOG[86].title,"Chaos Pendulums World");
assert.equal(ARDUBOY_CATALOG[87].title,'Prince of Arabia');
assert.equal(ARDUBOY_CATALOG[115].title,'Euchre');
assert.equal(ARDUBOY_CATALOG.at(-1).title,'FractalBernsly');
assert.deepEqual(ARDUBOY_CATEGORIES.map(c=>ARDUBOY_CATALOG.filter(g=>g.categoryId===c.id).length), [87,29,12,35,16,14,22,16,67,38,19,13,28,50,14,7,7,41,17,2]);
assert.equal(ARDUBOY_CATALOG.filter(x=>x.isFx).length,49);
assert.equal(ARDUBOY_CATALOG.filter(x=>x.dataUrl).length,49);
assert.equal(ARDUBOY_CATALOG.filter(x=>x.saveUrl).length,32);
assert.ok(ARDUBOY_CATALOG.every(x=>x.imageUrl?.endsWith('.png')));
assert.ok(ARDUBOY_CATALOG.slice(87,116).every(x=>x.isFx&&x.dataUrl?.endsWith('.bin')));
assert.equal(ARDUBOY_CATALOG.slice(87,116).filter(x=>x.title==='Pokedex').length,2);
assert.equal(ARDUBOY_CATALOG[87].saveUrl,'https://www.bloggingadeadhorse.com/cart/Action/PrinceOfArabiaFX-save.bin');

for(const game of ARDUBOY_CATALOG){
 for(const u of [game.hexUrl,game.dataUrl,game.saveUrl,game.imageUrl,game.packageUrl].filter(Boolean)){
  const parsed=new URL(u);
  assert.equal(parsed.origin,'https://www.bloggingadeadhorse.com');
  assert.ok(parsed.pathname.startsWith('/cart/'));
  assert.equal(parsed.search,'');
  assert.equal(parsed.hash,'');
 }
}
for (const path of ['', '../escape.hex','Action/../escape.hex','Action/%2e%2e/escape.hex','/Action/Hopper.hex','//localhost/Hopper.hex','https://example.com/a.hex','Action\\hopper.hex','Action/hopper.hex?x=1','Action/hopper#abc.hex','Action/hopper.exe','Action//hopper.hex']){
 assert.equal(arduboyCatalogAssetUrl(path,'.hex'),undefined,path);
}
assert.equal(arduboyCatalogAssetUrl('Action/test (demo).hex','.hex'),'https://www.bloggingadeadhorse.com/cart/Action/test%20(demo).hex');
console.log('PASS: 19 Cart Builder categories (505) plus BigFX (29), thumbnails and 49 FX entries, order, distinct releases and origin/path boundaries');
