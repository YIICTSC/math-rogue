import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
export * from '${dir}/world';
export {fieldFloor,pathsFrom,pathTo,canDig} from '${dir}/frontierWorld';
export {project,unproject} from '${dir}/quarter';
export {quarterCombatFrame} from '${dir}/quarterCombat';
export {ruinLayout,ruinLayoutFor} from '${dir}/ruinSystems';
export {startAdventure,defaultCharacter} from '${dir}/state';
export {adventureTransition as go} from '${dir}/engine';
export {saveAdventure,loadAdventures} from '${dir}/save';
`},bundle:true,write:false,platform:'node',format:'esm',resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],loader:{'.css':'empty','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl'},define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}'}});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const {dungeonCell,cellPoint,neighbor,generateFloor,floorBounds,floorCells,floorContains,ENTRY_CELL,MAX_DUNGEON_SIDE,project,unproject,quarterCombatFrame,ruinLayout,fieldFloor,pathsFrom,pathTo,startAdventure,defaultCharacter,go,saveAdventure,loadAdventures,floorKey}=w;
for(let y=0;y<MAX_DUNGEON_SIDE;y++)for(let x=0;x<MAX_DUNGEON_SIDE;x++){
 const cell=dungeonCell(x,y);assert.deepEqual(cellPoint(cell),{x,y});
 if(x<9&&y<9)assert.equal(cell,y*9+x);
 for(let d=0;d<4;d++){const n=neighbor(cell,d);if(n>=0)assert.equal(neighbor(n,(d+2)%4),cell);}
 const p=project(cell);assert.equal(unproject(p.x,p.y,0,{width:19,height:19}),cell);
}
const seenStyles=new Set(),sizes=new Set(),byTier=[[],[],[],[]];let models=0,extended=0,reachableFixtures=0;
const digest=f=>createHash('sha256').update(JSON.stringify([[...f.open].sort((a,b)=>a-b),Object.entries(f.features).sort((a,b)=>Number(a[0])-Number(b[0])),f.answer,f.seal,f.stairs,f.layout])).digest('hex');
for(let i=0;i<80;i++)for(const [x,y] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]])for(const depth of [1,2,5,10]){
 const place={world:'variable-seed-'+i,x,y},f=generateFloor(place,depth,2),b=floorBounds(f),road=pathsFrom(ENTRY_CELL,n=>f.open.has(n));models++;
 assert.equal(digest(f),digest(generateFloor(place,depth,2)));assert.equal(floorCells(f).length,b.width*b.height);
 assert.equal(road.size,f.open.size,'all open cells reachable');assert(f.open.has(f.stairs)&&f.open.has(f.seal)&&f.stairs!==f.seal);
 assert.equal(f.features[f.stairs],'stairs');assert.equal(f.features[f.seal],'guardian');
 assert.equal(road.get(f.stairs).steps,Math.max(...[...road.values()].map(v=>v.steps)));
 assert(Object.values(f.features).includes('cache')&&Object.values(f.features).includes('pack')&&Object.values(f.features).includes('runes')&&Object.values(f.features).includes('trap')&&Object.values(f.features).includes('sanctum'));
 assert(Object.keys(f.features).every(c=>f.open.has(Number(c))&&Number(c)!==ENTRY_CELL));assert(f.open.size>=30);
 for(const cell of f.open){const p=cellPoint(cell);assert(floorContains(f,cell)&&p.x>0&&p.y>0&&p.x<b.width-1&&p.y<b.height-1);if(cell>=81)extended++;}
 assert([...f.open].some(c=>[0,1,2,3].filter(d=>f.open.has(neighbor(c,d,b))).length>=3),'branching');
 assert([...f.open].some(c=>[1,2].every(d=>f.open.has(neighbor(c,d,b)))&&f.open.has(neighbor(neighbor(c,1,b),2,b))),'room');
 const fixture=ruinLayout(place,depth,f),clean=pathsFrom(ENTRY_CELL,n=>f.open.has(n)&&!f.features[n]);assert(clean.has(fixture.device)&&clean.has(fixture.inscription)&&fixture.device!==fixture.inscription);reachableFixtures+=2;
 seenStyles.add(f.layout.style);sizes.add(b.width+'x'+b.height);byTier[Math.min(3,Math.floor(Math.sqrt(depth-1)))].push(f.open.size);
}
assert.equal(seenStyles.size,3);assert(sizes.size>=10);assert(extended>0);
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;assert(mean(byTier[0])<mean(byTier[1])&&mean(byTier[1])<mean(byTier[2])&&mean(byTier[2])<mean(byTier[3]));
console.log('PASS',models,'deterministic connected six-region floors',sizes.size,'dimensions',...seenStyles,'reachable fixtures',reachableFixtures,'extended cells',extended,'average open cells',byTier.map(v=>Math.round(mean(v))));
const store=new Map();globalThis.window={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
let s=startAdventure({...defaultCharacter(),name:'Dungeon proof',runKind:'wander',fieldRules:{weather:false,tactical:true,safeWalk:true}},'w140-model');
function act(a){const n=go(s,a);assert.notEqual(n,s,JSON.stringify(a));assert.equal(saveAdventure(n,s.revision),'saved',JSON.stringify(a));assert.deepEqual(loadAdventures()[0],n);s=n;}
assert.equal(saveAdventure(s,null),'saved');act({type:'enter',layoutVersion:2});let f=fieldFloor(s),key=floorKey(s.location,1);assert.equal(s.floors[key].layoutVersion,2);assert(f.layout);
const walk=(target)=>{f=fieldFloor(s);const path=pathTo(pathsFrom(s.delve.cell,n=>f.open.has(n)&&(!['runes','trap','guardian'].includes(f.features[n])||s.floors[key].cleared.includes(n))),s.delve.cell,target);for(const cell of path)act({type:'move',direction:'forward',target:cell});};
const path=pathsFrom(ENTRY_CELL,n=>f.open.has(n)&&!['runes','trap','guardian'].includes(f.features[n]));
const far=[...path.keys()].filter(c=>c>=81).at(-1);assert(far!==undefined);walk(far);assert.equal(s.delve.cell,far);const frame=quarterCombatFrame([ENTRY_CELL,far]);assert(frame.width>0&&frame.height>0);const old=structuredClone(s);act({type:'leave-delve'});act({type:'enter',layoutVersion:2});assert.deepEqual(s.floors[key],old.floors[key]);assert.equal(digest(fieldFloor(s)),digest(f));
const corrupt=structuredClone(s);corrupt.floors[key].layoutVersion=3;assert.notEqual(saveAdventure(corrupt,s.revision),'saved');const invalid=structuredClone(s);invalid.floors[key].seen.push(360);assert.notEqual(saveAdventure(invalid,s.revision),'saved');
console.log('PASS modern exact save/reload, travel away/revisit, extended-cell walking and malformed records rejected');
store.clear();s=startAdventure({...defaultCharacter(),name:'Legacy proof'},'w140-legacy');assert.equal(saveAdventure(s,null),'saved');act({type:'enter'});const legacy=structuredClone(s);key=floorKey(s.location,1);assert.equal(s.floors[key].layoutVersion,undefined);assert.equal(fieldFloor(s).layout,undefined);act({type:'leave-delve'});act({type:'enter',layoutVersion:2});assert.deepEqual(s.floors[key],legacy.floors[key]);assert.equal(fieldFloor(s).layout,undefined);
console.log('PASS legacy 9×9 geometry/IDs and exact old floor record preserved when requesting modern entry');
