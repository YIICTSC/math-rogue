import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {PAIR_ASSISTS,pairPaths} from '../src/mini-games/school-clash/pairAssist.ts';
import {createHash} from 'node:crypto';
const hashes=new Set(),receipts=[];
for(const p of PAIR_ASSISTS.filter(p=>!p.composed)){const paths=pairPaths(p),files=[];
 for(const [kind,path]of Object.entries(paths)){const b=await readFile('public/'+path);assert.ok(b.length>1000,path);
  const sha=createHash('sha256').update(b).digest('hex');assert.ok(!hashes.has(sha),path+' duplicate bytes');hashes.add(sha);
  if(kind==='sheet'||kind==='cutin'){const m=await sharp(b).metadata();assert.equal(m.format,'webp');if(kind==='sheet'){assert.equal(m.width,2048);assert.equal(m.height,768);assert.equal(m.hasAlpha,true);
   const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let frame=0;frame<8;frame++){let clear=0,visible=0;const ox=(frame%4)*512,oy=Math.floor(frame/4)*384;for(let y=0;y<384;y+=3)for(let x=0;x<512;x+=3){const alpha=data[((oy+y)*info.width+ox+x)*4+3];if(alpha===0)clear++;if(alpha>120)visible++;}assert.ok(clear>100&&visible>150,path+' cell '+frame+' alpha/subject');}}else{assert.ok(m.width>=1000&&m.height>=540);assert.ok(m.width/m.height>1.3);}}
  else assert.equal(b.subarray(0,4).toString(),'OggS');
  files.push({path,sha,bytes:b.length});
 }receipts.push({id:p.id,files});
}
assert.equal(hashes.size,60);console.log(JSON.stringify({pairs:receipts.length,files:hashes.size,receipts}));
