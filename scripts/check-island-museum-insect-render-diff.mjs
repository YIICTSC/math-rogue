import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';

const [before,after,profile]=process.argv.slice(2);
const read=dir=>readFile(join(dir,'museum-culling-candidate.json'),'utf8').then(JSON.parse);
const [a,b]=await Promise.all([read(before),read(after)]);
assert.equal(a.commit,b.commit);
assert.equal(a.previousInsects,true);
assert.equal(b.previousInsects,false);
for(const stage of ['entry','near']){
 const old=a.metrics[profile].insect[stage],next=b.metrics[profile].insect[stage];
 assert.equal(old.modelCount,100);
 assert.equal(next.modelCount,100);
 assert(old.drawsPerFrame>0&&next.drawsPerFrame>0);
 console.log('Insect draw calls per frame',profile,stage,old.drawsPerFrame,'→',next.drawsPerFrame);
 assert(next.drawsPerFrame<old.drawsPerFrame*.70,'Expected at least 30% fewer draw calls at '+stage);
 // At entry the exact same distance-selected cases and the same hero are rendered.
 if(stage==='entry')assert.equal(next.cases,old.cases);
 assert.equal(next.protagonist,old.protagonist);
}
const decode=async dir=>sharp(join(dir,'insects-entry-'+profile+'.png')).removeAlpha().raw().toBuffer({resolveWithObject:true});
const [old,next]=await Promise.all([decode(before),decode(after)]);
assert.deepEqual(next.info,old.info);
assert.equal(old.info.width,profile==='low'?360:1000);
assert.equal(old.info.height,profile==='low'?640:720);
let total=0,changed=0;
for(let i=0;i<old.data.length;i+=3){
 let max=0;
 for(let c=0;c<3;c++){const d=Math.abs(old.data[i+c]-next.data[i+c]);total+=d;max=Math.max(max,d);}
 if(max>16)changed++;
}
const mean=total/old.data.length,significant=changed/(old.data.length/3);
console.log('Insect entry screenshot match',profile,{meanChannelDistance:mean,fractionAbove16:significant});
assert(mean<.4&&significant<.01,'The same static camera and model pose should look unchanged');
