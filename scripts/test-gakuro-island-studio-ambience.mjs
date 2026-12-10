import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const {outputFiles:[file]}=await build({entryPoints:['src/mini-games/gakuro-island/islandStudioAmbience.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {canPlayStudioAmbience,watchStudioAmbienceDeparture}=await import('data:text/javascript;base64,'+Buffer.from(file.text).toString('base64'));

for(const sound of [false,true])for(const indoors of [false,true]){
 for(const mode of [undefined,NaN,0,-1,4,1.5])assert.equal(canPlayStudioAmbience(sound,indoors,mode),false);
 for(const mode of [1,2,3])assert.equal(canPlayStudioAmbience(sound,indoors,mode),sound&&!indoors);
}

const doc=new EventTarget(),host=new EventTarget();
doc.hidden=false;
let current=false,stops=0,notifications=0;
const stop=()=>{notifications++;if(current){stops++;current=false;}};
const dispose=watchStudioAmbienceDeparture(doc,host,stop);
current=true;
doc.dispatchEvent(new Event('visibilitychange'));
assert(current);
doc.hidden=true;
doc.dispatchEvent(new Event('visibilitychange'));
assert.equal(stops,1);assert(!current);
doc.hidden=false;
doc.dispatchEvent(new Event('visibilitychange'));
assert.equal(stops,1);assert(!current,'foregrounding must not replay ambience');
current=true;
host.dispatchEvent(new Event('pagehide'));
assert.equal(stops,2);assert(!current);
current=true;
dispose();
assert.equal(stops,3);assert(!current);
const afterDispose=notifications;
doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));host.dispatchEvent(new Event('pagehide'));
assert.equal(notifications,afterDispose,'unmount releases both listeners');

// All three real entries must pass the same island mute/overlay condition, not independent defaults.
const read=(name)=>readFile('src/mini-games/gakuro-island/'+name,'utf8');
const island=await read('GakuroIsland.tsx');
for(const tag of ['IslandDesignStudio','IslandVacationVilla','IslandVilla'])
 assert(island.includes('<'+tag+' allowAmbience={sound&&!study&&!facilityNotesOpen}'),tag);
for(const name of ['IslandVilla.tsx','IslandVacationVilla.tsx'])
 assert((await read(name)).includes('<IslandDesignStudio allowAmbience={allowAmbience}'),name);
const studio=await read('IslandDesignStudio.tsx');
assert(studio.includes('if(!canAudition||document.hidden||ambientMode===undefined)return;'));
assert(studio.includes('useEffect(()=>{if(!canAudition)stop();}'));
assert(studio.includes('disabled={!canAudition}'));
assert(studio.includes('watchStudioAmbienceDeparture(document,window,stop)'));
console.log('PASS design-studio ambience: shared mute/overlay gating through all three entry paths, outdoors only, visibility/pagehide/disposal stop, no auto-resume.');
