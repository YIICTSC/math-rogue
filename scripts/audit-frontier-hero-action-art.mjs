import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const {outputFiles}=await build({entryPoints:['src/mini-games/school-trpg/adventure/heroActionArt.ts'],bundle:true,write:false,format:'esm'});
const {HERO_ACTIONS,HERO_ACTION_ATLASES,validHeroActionAtlas,heroActionDirectionAvailable,heroActionPhysicalRow}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const root='public/sprites/frontier-quarter/hero-actions';
const files=new Set();let frames=0,accepted=0,visiblePoses=0;
for(const [portrait,actions] of Object.entries(HERO_ACTION_ATLASES)){
 assert(Object.keys(actions).length,portrait+' empty registration');
 for(const [action,atlas] of Object.entries(actions)){
  assert(HERO_ACTIONS.includes(action)&&validHeroActionAtlas(portrait,action,atlas),portrait+'/'+action);
  const path='public/'+atlas.file,data=readFileSync(path);
  assert(data.length>=12&&data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP',path+' invalid RIFF/WebP header');
  assert.equal(data.readUInt32LE(4)+8,data.length,path+' truncated or trailing RIFF bytes');
  assert.equal(createHash('sha256').update(data).digest('hex'),atlas.sha256,path+' checksum');
  assert(!files.has(path));files.add(path);
  const source=sharp(data),meta=await source.metadata(),decoded=await source.ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(meta.format,'webp');assert(meta.hasAlpha,path+' must retain original alpha');
  const n=atlas.frames.length,c=atlas.cell,w=n*c;
  visiblePoses+=(atlas.directions?.length??4)*(['strike','cast','special','evade','hurt','down'].includes(action)?1:n);
  assert.equal(meta.width,w);assert.equal(meta.height,4*c);
  for(let row=0;row<4;row++)for(let col=0;col<n;col++){
   let count=0,left=c,right=-1,top=c,bottom=-1,maxEdge=0;
   for(let y=0;y<c;y++)for(let x=0;x<c;x++){
    const alpha=decoded.data[((row*c+y)*w+col*c+x)*4+3];
    if(x===0||y===0||x===c-1||y===c-1)maxEdge=Math.max(maxEdge,alpha);
    if(alpha>=32){count++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
   }
   const label=path+' row '+row+' col '+col;
   assert(count>=100,label+' empty sprite');assert(maxEdge<=8,label+' clipped/intersecting cell edge');
   const direction=[0,1,2,3].find(d=>heroActionPhysicalRow(atlas,d)===row);assert.notEqual(direction,undefined);
   const foot=atlas.feet[row][col],base=atlas.standingFeet[direction];
   const dx=(base[0]-foot[0])*c,dy=(base[1]-foot[1])*c;
   assert(left+dx>=0&&right+dx<c&&top+dy>=0&&bottom+dy<c,label+' image clips after ground anchoring');
   frames++;if(heroActionDirectionAvailable(atlas,direction))accepted++;
  }
 }
}
function walk(dir){return existsSync(dir)?readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]):[];}
for(const path of walk(root))assert(files.has(path),path+' requires audited registry entry before production delivery');
console.log('Frontier hero action artwork: '+files.size+' physical atlases, '+frames+' physical directional cells, '+accepted+' registered directional frames, '+(frames-accepted)+' held directional frames; '+visiblePoses+' registered runtime directional poses (physical image audit retains every original cell); fallback is not completed artwork.');
