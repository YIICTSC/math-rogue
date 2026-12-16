import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url));
const manifest=JSON.parse(read('docs/mahjong/irodori-voice-manifest.json'));
const service=read('src/services/audioService.ts').toString();
const match=service.match(/const RECORDED_MAHJONG_DECLARATIONS = new Set<string>\(\[([\s\S]*?)\]\);/);
assert(match);
const keys=[...match[1].matchAll(/'([a-z0-9-]+\/(?:pon|riichi|chi|kan|ron|tsumo))'/g)].map(x=>x[1]);
assert.deepEqual(keys,Object.keys(manifest));
const heroSource=read('src/data/cardClubVoices.ts').toString();
const roster=JSON.parse(heroSource.match(/CARD_CLUB_VOICE_HEROES\s*=\s*(\[[^\]]+\])/)[1]);
assert.equal(roster.length,26);
const declarations=['pon','riichi','chi','kan','ron','tsumo'];
assert.equal(keys.length,roster.length*declarations.length,'All characters and all six declarations ship together');
for(const hero of roster)for(const declaration of declarations){
  assert(Object.hasOwn(manifest,hero+'/'+declaration),hero+'/'+declaration);
}
const hashes=new Set();
for(const [key,digest] of Object.entries(manifest)){
  const [hero,action]=key.split('/');
  assert(roster.includes(hero),key);
  assert(declarations.includes(action));
  assert.match(digest,/^[0-9a-f]{64}$/);assert(!hashes.has(digest),key);hashes.add(digest);
  const ogg=read('public/sfx/mahjong/'+key+'.ogg');
  assert.equal(ogg.subarray(0,4).toString(),'OggS',key);
  assert.equal(createHash('sha256').update(ogg).digest('hex'),digest,key);
}
assert.equal(manifest['high-school-warrior/pon'],'0b6ba5b5c5f130c0cbd66f86dfe6f350238fa7e43662b32a92dffdd8c3116954');
console.log(`PASS: ${keys.length} exact, unique recorded declaration slots`);
