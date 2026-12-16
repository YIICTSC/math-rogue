import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const {outputFiles:[bundle]}=await build({
 stdin:{resolveDir:process.cwd(),contents:`
 export {createElement} from 'react';
 export {renderToStaticMarkup} from 'react-dom/server';
 export {IslandMuseumSpecimenCard} from './src/mini-games/gakuro-island/IslandMuseumSpecimenCard';
 export {MUSEUM_ROOM_STATIONS} from './src/mini-games/gakuro-island/museumHabitatLayouts';
 export {specimenObservation} from './src/mini-games/gakuro-island/museumSpecimenCards';
 `},bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic'
});
const dir=await mkdtemp(join(tmpdir(),'p8-museum-announcement-'));
try{
 const file=join(dir,'verify.cjs');await writeFile(file,bundle.contents);
 const m=createRequire(import.meta.url)(file);
 const ids=[...new Set(Object.values(m.MUSEUM_ROOM_STATIONS).flatMap(stations=>stations.flatMap(s=>s.ids)))].filter(id=>id!=='seaStar');
 assert(ids.length>=28,'preserve the legacy observation catalog');
 for(const id of ids)for(const lang of [0,1,2]){
  const before=m.renderToStaticMarkup(m.createElement(m.IslandMuseumSpecimenCard,{id,lang}));
  const status=before.match(/<p class="island-specimen-feedback"[^>]*><\/p>/)?.[0];
  assert(status?.includes('role="status"')&&status.includes('aria-live="polite"')&&status.includes('aria-atomic="true"'),id+' has an empty, accessible live node before answering');
  assert(!status.includes('hidden')&&!status.includes('data-museum-specimen-result'),id+' stays mounted, without inventing an answer');
  assert.equal((before.match(/data-museum-specimen-choice=/g)||[]).length,m.specimenObservation(id).choices.length);
 }
 console.log(`PASS ${ids.length} live specimen cards × 3 languages: live region already present before answer, no unsolicited result or option-count changes.`);
}finally{await rm(dir,{force:true,recursive:true});}
