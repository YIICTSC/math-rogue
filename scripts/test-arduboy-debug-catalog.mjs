import assert from 'node:assert/strict';
import {ARDUBOY_CATALOG,ARDUBOY_CATEGORIES,ARDUBOY_CART_BUILDER_URL,arduboyCatalogAssetUrl} from '../src/mini-games/arduboy/arduboyCatalog.ts';

assert.equal(ARDUBOY_CART_BUILDER_URL,'https://www.bloggingadeadhorse.com/cart/CartBuilder.html?file=flashcart-index&list=BigFX');
assert.equal(ARDUBOY_CATALOG.length,525);
assert.equal(ARDUBOY_CATEGORIES[0].id,'20');
assert.equal(new Set(ARDUBOY_CATALOG.map(x=>x.hexUrl)).size,525);
assert.ok(ARDUBOY_CATALOG.every(x=>x.title&&x.id&&x.hexUrl.endsWith('.hex')));
assert.equal(ARDUBOY_CATALOG[27].title,'Hopper');
assert.equal(ARDUBOY_CATALOG[113].title,"Peg-El");
assert.equal(ARDUBOY_CATALOG[0].title,'Prince of Arabia');
assert.equal(ARDUBOY_CATALOG[26].title,'Euchre');
assert.equal(ARDUBOY_CATALOG.at(-1).title,'FractalBernsly');
assert.deepEqual(ARDUBOY_CATEGORIES.map(c=>ARDUBOY_CATALOG.filter(g=>g.categoryId===c.id).length), [27,87,12,35,16,14,21,15,66,37,19,12,28,48,14,7,7,41,17,2]);
assert.equal(ARDUBOY_CATALOG.filter(x=>x.isFx).length,47);
assert.equal(ARDUBOY_CATALOG.filter(x=>x.dataUrl).length,47);
assert.equal(ARDUBOY_CATALOG.filter(x=>x.saveUrl).length,31);
assert.ok(ARDUBOY_CATALOG.every(x=>x.imageUrl?.endsWith('.png')));
assert.ok(ARDUBOY_CATALOG.slice(0,27).every(x=>x.isFx&&x.dataUrl?.endsWith('.bin')));
assert.equal(ARDUBOY_CATALOG.slice(0,27).filter(x=>x.title==='Pokedex').length,2);
assert.equal(ARDUBOY_CATALOG[0].saveUrl,'https://www.bloggingadeadhorse.com/cart/Action/PrinceOfArabiaFX-save.bin');

const excludedPaths=[
 "RPG/DarkAndUnderII.hex",
 "Shooter/Starduino.hex",
 "Shooter/starduino-turbo.hex",
 "Puzzle/CircuitDude.hex",
 "Misc/MidnightWild.hex",
 "Action/Ether_EchoesFX.hex",
 "Racing/CrazyKart.hex",
 "Puzzle/timinoo.hex",
 "Puzzle/Minesweeper.hex"
];
for(const path of excludedPaths){
 assert.ok(!ARDUBOY_CATALOG.some(game=>new URL(game.hexUrl).pathname===`/cart/${path}`),`excluded from catalog: ${path}`);
}
assert.ok(ARDUBOY_CATALOG.some(game=>game.title==='Dark and Under'&&!game.hexUrl.endsWith('DarkAndUnderII.hex')));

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
console.log('PASS: curated Cart Builder catalog (525), thumbnails and 47 FX entries, order, distinct releases and origin/path boundaries');
