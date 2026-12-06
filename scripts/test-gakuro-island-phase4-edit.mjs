// Repeatable Phase 4 editing gate. These prove editing and continued access,
// not the unrelated museum, farming, or venue requirements.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const unit=['terrain-plan','paths','path-history','bridge-topology','bridge-save','highland-ramp','outdoor','outdoor-history','civic-district','lodge-move','channel','checkup'];
const browser=[
 ['terrain-plan-browser',{TERRAIN_OUTDOOR:'1',CIVIC_FALLBACK:'1'}],
 ['bridge-ramps-browser',{ISLAND_RAMP_MODE:'2d'}],
 ['highland-ramp-browser',{ISLAND_RAMP_2D:'1',ISLAND_STAIRS:'0'}],
 ['highland-ramp-browser',{ISLAND_RAMP_2D:'1',ISLAND_STAIRS:'1'}],
 ['channel-browser',{ISLAND_CHANNEL_2D:'1',ISLAND_CHANNEL_FALLS:'1'}],
 ['district-browser',{DISTRICT_CASE:'ja'}],
 ['lodge-move-browser',{LODGE_MOVE_CASE:'ja'}],
];
const access=['ja','en','hi'].map(lang=>['terrain-plan-browser',{
 TERRAIN_OUTDOOR:'1',TERRAIN_ACCESS_PROOF:'1',TERRAIN_CASE:lang,CIVIC_FALLBACK:'1',
}]);
const pure=unit.map(n=>[n,{}]);
const mode=process.env.ISLAND_EDIT_BROWSER;
const all=mode==='access'?access:mode==='only'?browser:mode==='1'?[...pure,...browser]:pure;
let failures=0;
for(const [name,mode] of all){
 const env={...process.env};
 for(const key of ['TERRAIN_CASE','TERRAIN_FRAME_PROOF','TERRAIN_ACCESS_PROOF','DISTRICT_ADVANCED'])delete env[key];
 Object.assign(env,mode);
 const result=spawnSync(process.execPath,[`scripts/test-gakuro-island-${name}.mjs`],{cwd:root,env,stdio:'inherit',timeout:350_000});
 if(result.status!==0){failures++;console.error('FAIL EDIT',name,mode,result.error??result.signal??result.status);}
}
console.log('Phase 4 editing checks:',all.length-failures+'/'+all.length,'(does not imply roadmap completion)');
process.exitCode=failures?1:0;
