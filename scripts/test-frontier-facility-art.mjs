import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',
  define:{'process.env.NODE_ENV':'"production"'},
  plugins:[{name:'standalone-art',setup(b){
    b.onResolve({filter:/\/utils\/assetPaths$/},()=>({path:'paths',namespace:'test'}));
    b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:'export const assetUrl=path=>path'}));
  }}],
  stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
    import {renderToStaticMarkup} from 'react-dom/server';
    import {islandSheets,districtSheets,FacilityArt,DistrictArt,facilityFacing} from './FacilityArt';
    import {cityLayout,cityRoute} from './cityLayout';
    import {BIOMES} from './content';
    export {islandSheets,districtSheets,facilityFacing,BIOMES};
    export function frame(sheet:number,facing:number){
      return renderToStaticMarkup(<FacilityArt sheet={sheet} size={82} facing={facing}/>);
    }
    export function city(x:number,y:number){
      const map=cityLayout({world:'bellreach',x,y});
      return map.sites.filter(s=>s.id.startsWith('site-')).map(s=>{
        const sheet=districtSheets[map.biome][Number(s.id.slice(5))];
        const html=renderToStaticMarkup(<>{s.footprint.map(p=><DistrictArt {...s} p={p} key={p.x+','+p.y} sheet={sheet} night={false}/>)}</>);
        return {html,sheet,route:cityRoute(map,{x:0,y:0},s.door).length,biome:map.biome};
      });
    }
  `}});
const {createRequire}=await import('node:module');
const exports={};
new Function('module','require',outputFiles[0].text)(exports,createRequire(import.meta.url));
const {islandSheets,districtSheets,facilityFacing,BIOMES,frame,city}=exports.exports;
assert.deepEqual([[1,0],[0,1],[-1,0],[0,-1]].map(p=>facilityFacing(...p)),[0,1,2,3]);
const ids=[...Object.values(islandSheets),...Object.values(districtSheets).flat()];
assert.equal(new Set(ids).size,32);
const seen=new Set(),images=new Set();
for(const sheet of ids){
  const id='cx-'+String(sheet).padStart(6,'0');
  const path='sprites/frontier-quarter/integrated/'+id+'-v1.webp';
  const bytes=await readFile('public/'+path);
  const img=sharp(bytes);
  const {width,height,hasAlpha,format}=await img.metadata();
  assert.deepEqual([width,height,hasAlpha,format],[512,512,true,'webp']);
  for(let i=0;i<4;i++){
    const html=frame(sheet,i);
    assert(html.includes(path)&&html.includes('viewBox="'+(i%2)+' '+(i>>1)+' 1 1"'));
    const data=await img.clone().extract({left:i%2*256,top:(i>>1)*256,width:256,height:256}).raw().toBuffer();
    images.add(createHash('sha256').update(data).digest('hex'));
    let area=0,bottom=0;
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const alpha=data[(256*y+x)*4+3];
      if(x<5||x>250||y<4||y>235)assert.equal(alpha,0,id);
      if(alpha>48){area++;bottom=y}
    }
    assert(area>4500&&bottom>=222&&bottom<=230,id);
  }
}
assert.equal(images.size,128);
for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++){
  const sites=city(x,y);
  assert.equal(sites.length,4);
  for(const site of sites){
    assert.equal((site.html.match(/data-facility-art=/g)??[]).length,1);
    assert(site.html.includes('cx-'+String(site.sheet).padStart(6,'0')));
    assert(site.route>0);
    seen.add(site.biome);
  }
}
assert.equal(seen.size,Object.keys(BIOMES).length);
console.log('PASS 32 WebP sheets, 128 unique directions, 484 reachable district entrances');
