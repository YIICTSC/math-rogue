import assert from 'node:assert/strict';
import {build} from 'esbuild';
const dir=process.cwd()+'/src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:dir,loader:'ts',contents:`
import {cityLayout,cityRoute,CITY_EXTENT,cityDistance} from './cityLayout';
import {ACADEMY_WORLD,pointKey} from './world';
export function audit(){
 let count=0;const biomes=new Set<string>();
 for(let x=-10;x<=10;x++)for(let y=-10;y<=10;y++){
  const map=cityLayout({world:ACADEMY_WORLD,x,y});biomes.add(map.biome);
  if(map.sites.length!==10||new Set(map.sites.map(s=>s.id)).size!==10)throw Error('district identity');
  const from={x:0,y:0};
  for(const site of map.sites){
   if(site.footprint.some(p=>map.can(p)))throw Error('building collision');
   const path=cityRoute(map,from,site.door);
   if(!path.length||pointKey(path.at(-1)!)!==pointKey(site.door)||path.some((p,i)=>!map.can(p)||i>0&&cityDistance(path[i-1],p)!==1))throw Error('route');
   count++;
  }
  if(map.can({x:CITY_EXTENT+1,y:0}))throw Error('boundary');
 }
 return {count,biomes:[...biomes]};
}
`},bundle:true,write:false,format:'esm'});
const {audit}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const result=audit();assert.equal(result.count,4410);assert.equal(result.biomes.length,6);console.log('city model:',result);
