import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const scripts=JSON.parse(await readFile('src/mini-games/school-clash/pairDialogue.json','utf8')),imgPaths=new Set(),hashes=new Set(),voiceHashes=new Set();
for(const [pair,script] of Object.entries(scripts)){
 const [a,b]=pair.split('-');assert.notEqual(a,b);
 for(const scene of ['opening','ending']){
  const path='public/sprites/school-clash/pair-stories/'+[a,b].sort().join('-')+'-'+scene+'.webp';
  if(!imgPaths.has(path)){imgPaths.add(path);const buf=await readFile(path),m=await sharp(buf).metadata();assert.equal(m.format,'webp');assert.ok(m.width>=600&&m.height>=300&&m.width/m.height>1.15);assert.ok(buf.length>10000);hashes.add(createHash('sha256').update(buf).digest('hex'));}
  for(let i=1;i<=2;i++){
   const file='public/sfx/school-clash-pair-stories/'+pair+'-'+scene+'-'+i+'.ogg',voice=await readFile(file);
   assert.equal(voice.subarray(0,4).toString(),'OggS',file);assert.ok(voice.length>3000,file);voiceHashes.add(createHash('sha256').update(voice).digest('hex'));assert.equal(script[scene][i-1].length,3);
  }
 }
}
assert.equal(imgPaths.size,30);assert.equal(hashes.size,30);assert.equal(voiceHashes.size,120);console.log('30 unique pair-story WebP illustrations and 120 unique Ogg audio files PASS');
