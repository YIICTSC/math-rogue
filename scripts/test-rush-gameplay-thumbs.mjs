import assert from 'node:assert/strict';
import {readFile,readdir,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import sharp from 'sharp';
import {EXPECTED_RUSH_SHELVES,EXPECTED_RUSH_COUNT} from './fixtures/pocket-native-expectations.mjs';
import { legacyThumbRecipes } from './fixtures/rush-thumb-legacy.mjs';
import { recentThumbRecipes } from './fixtures/rush-thumb-recent.mjs';

const directory='public/sprites/after-school-rush/gameplay-thumbs';
const manifest=JSON.parse(await readFile('src/mini-games/after-school-rush/pocket/gameplayThumbs.json','utf8'));
const keys=Object.values(EXPECTED_RUSH_SHELVES).flat().sort();
const evidence=new Map([...legacyThumbRecipes,...recentThumbRecipes].map(r=>[r.id,r.evidence]));
assert.equal(keys.length,EXPECTED_RUSH_COUNT);
assert.deepEqual(Object.keys(manifest).sort(),keys,'full active cabinet manifest, no fallbacks');
assert.deepEqual([...evidence.keys()].sort(),keys,'every game has a dedicated real gameplay recipe');
assert.deepEqual((await readdir(directory)).sort(),keys.map(key=>key.replace('/','--')+'.webp').sort(),'only the intended WebP files');
const digests=new Set();
const montages=[];
let total=0;
for(const [index,key] of keys.entries()){
 const record=manifest[key];
 assert.equal(record.file,key.replace('/','--')+'.webp');
 assert.equal(record.evidence,evidence.get(key));
 const bytes=await readFile(join(directory,record.file));
 assert.equal(record.bytes,bytes.length);
 assert(bytes.length>240&&bytes.length<=11000,'compact non-empty image '+key);
 total+=bytes.length;
 const digest=createHash('sha256').update(bytes).digest('hex');
 assert.equal(record.digest,digest);assert(!digests.has(digest),'distinct LCD frame '+key);digests.add(digest);
 const dimensions=await sharp(bytes).metadata();
 assert(dimensions.format==='webp'&&dimensions.height*2===dimensions.width&&(key==='yard/pocket-gear-rescue'?dimensions.width===384:[224,256].includes(dimensions.width)),'2:1 gameplay frame '+key);
 if(process.env.RUSH_THUMB_PROOF_OUTPUT){
  const cols=6,tileW=174,tileH=104;
  montages.push({input:await sharp(bytes).resize(168,84,{kernel:'nearest'}).png().toBuffer(),left:index%cols*tileW+3,top:Math.floor(index/cols)*tileH+4});
  const label=String(index+1).padStart(3,'0');
  montages.push({input:Buffer.from('<svg width="168" height="14"><text x="4" y="11" fill="#D0E8C5" font-size="12" font-family="monospace">'+label+'</text></svg>'),left:index%cols*tileW+3,top:Math.floor(index/cols)*tileH+89});
 }
}
assert(total<=EXPECTED_RUSH_COUNT*7000,'all frames average <=7,000 bytes');
if(montages.length){
 await mkdir(process.env.RUSH_THUMB_PROOF_OUTPUT,{recursive:true});
 await sharp({create:{width:6*174,height:Math.ceil(keys.length/6)*104,channels:3,background:'#172933'}}).composite(montages)
 .png().toFile(join(process.env.RUSH_THUMB_PROOF_OUTPUT,'all-rush-gameplay-contact-sheet.png'));
}
console.log('Rush authored gameplay frames '+keys.length+'/'+EXPECTED_RUSH_COUNT+' with '+digests.size+' unique LCD digests, '+total+' bytes total.');
