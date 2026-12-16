import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const files=['./scripts/fixtures/gakuro-island-phase8-session','./src/mini-games/gakuro-island/engine','./src/mini-games/gakuro-island/fishing','./src/mini-games/gakuro-island/islandClothesData'];
const js=await build({stdin:{contents:files.map(f=>`export * from '${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const tmp=await mkdtemp(join(process.cwd(),'.phase8-case-')),file=join(tmp,'fixture.mjs');
let m;
try{await writeFile(file,js.outputFiles[0].contents);m=await import(pathToFileURL(file).href);}
finally{await rm(tmp,{recursive:true,force:true});}
const {KEY,BACKUP,fish,purchased,rival,stale}=m.phase8Case;
for(const fallback of [false,true]){
 const storage=new Map(),fixture=m.seedPhase8Session({setItem:(k,v)=>storage.set(k,v)},fallback);
 assert.equal(m.readIslandSave(storage.get(KEY)),null);
 const legacyText=storage.get(BACKUP),legacy=JSON.parse(legacyText).state;
 assert(!Object.hasOwn(legacy,'residentProgression'));
 const s=m.readIslandSave(legacyText);
 assert.equal(s.mode,'real');assert.equal(s.residentProgression.founding,'legacy');
 assert.equal(s.inventory.rod,1);assert(!s.fishLog[fish]&&!s.inventory[fish]&&!s.fishDonations[fish]);
 assert.equal(m.castLine(s,1000,.97,fixture.roll,'waterline').fish,fish);
 for(const id of [purchased,rival,stale])assert.equal(fixture.labels[id],m.LOOKS[id].names[0]);
 assert.equal(m.LOOK_IDS.length,500);
 assert.equal(storage.get('learning-rogue:gakuro-island:quality:v2'),fallback?'low':'normal');
 const world=m.getIslandForState(s),museum=m.islandFacilityDoor(world,'facility-museum'),shop=m.islandFacilityDoor(world,m.CLOTHES);
 assert(museum&&shop);
 function walkable(from,to){
  const h=world.entities.find(e=>e.id==='dock');
  const queue=[from],visited=new Set([from.x+','+from.z]);
  for(let j=0;j<queue.length;j++){
   const p=queue[j];if(p.x===to.x&&p.z===to.z)return true;
   for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
    if(h&&dx===1&&p.x===h.x-1&&p.z===h.z)continue;
    const n={x:p.x+dx,z:p.z+dz},key=n.x+','+n.z;
    if(visited.has(key)||!m.canStepIslandSurface(s,p,n))continue;visited.add(key);queue.push(n);
   }
  }
  return false;
 }
 assert(walkable(s.position,museum),'coastal spawn can reach museum without teleport');
 assert(walkable(museum,shop),'museum can reach built shop without teleport');
}
console.log('PASS Phase8 fixture seed on exact game logic: corrupt/valid legacy keys, both quality profiles, genuine rocky fish, routed museum + real clothes shop, 500-item labels. No Chromium, elapsed soak or performance claim.');
