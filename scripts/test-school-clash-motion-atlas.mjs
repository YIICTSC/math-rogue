import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const ids=['warrior','assassin','mage','dodgeball','caretaker','bard'];
for(const id of ids){const image=sharp('public/sprites/school-clash/'+id+'-dash-throw.webp');const m=await image.metadata();assert.equal(m.width,1024);assert.equal(m.height,512);assert.equal(m.hasAlpha,true);const {data,info}=await image.ensureAlpha().raw().toBuffer({resolveWithObject:true});const hashes=new Set(),bboxes=[];
 for(let r=0;r<2;r++)for(let col=0;col<4;col++){let area=0,x0=256,y0=256,x1=-1,y1=-1,transparent=0;const cell=Buffer.alloc(256*256*4);
 for(let y=0;y<256;y++){const offset=((r*256+y)*info.width+col*256)*4;data.copy(cell,y*1024,offset,offset+1024);for(let x=0;x<256;x++){const a=data[offset+4*x+3];if(a>=24){area++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}else if(a===0)transparent++;}}
 assert.ok(area>2500&&area<48000,id+' frame '+r+':'+col+' '+area);assert.ok(transparent>13000,id+' transparency');assert.ok(x0>=3&&x1<=252&&y0>=2&&y1>=240&&y1<=250,JSON.stringify({id,r,col,x0,y0,x1,y1}));hashes.add(createHash('sha256').update(cell).digest('hex'));bboxes.push([x0,y0,x1,y1]);
 }
 assert.equal(hashes.size,8,id+' all 8 cels unique');console.log('MOTION ATLAS',id,8,'unique anchored alpha cels',bboxes);
}
console.log('All 48 unique dash/throw cels: dimensions, alpha, separated borders, shared foot anchor PASS');
