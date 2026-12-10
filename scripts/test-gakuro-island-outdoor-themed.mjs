import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[module]}=await build({stdin:{contents:[
 'islandOutdoorThemeCatalog','islandOutdoorTopology','islandOutdoorVisual'
].map(name=>`export * from './src/mini-games/gakuro-island/${name}';`).join('\n'),resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(module.text).toString('base64'));
assert.equal(m.OUTDOOR_THEME_IDS.length,20);
assert.equal(Object.keys(m.OUTDOOR_FIXTURE_COSTS).length,25);
const silhouettes=new Set();
for(const id of m.OUTDOOR_THEME_IDS){
 const row=m.OUTDOOR_THEME_FIXTURES[id];assert(m.isIslandOutdoorFixtureId(id));
 assert(row.name.every(v=>v.length>0)&&row.boxes.length>=6);
 assert(row.cost.wood>=0&&row.cost.stone>=0);
 const key=row.boxes.map(box=>box.slice(0,6).join(',')).sort().join(';');
 silhouettes.add(key);
 for(const [x,y,z,w,h,d,color] of row.boxes){
  assert(Math.abs(x)+w/2<=.5&&Math.abs(z)+d/2<=.5,id+' one tile');
  assert(y>=h/2-.001&&y+h/2<1.3&&w>0&&h>0&&d>0&&/^#[a-f0-9]{6}$/.test(color));
 }
 const fixture={x:1,z:1,fixture:id,rotation:1};
 const world={width:3,height:3,tiles:Array.from({length:9},()=>({terrain:'grass'}))};
 assert.equal(m.outdoorVisualFixtures(world,[fixture])[0],fixture);
 let paints=0;
 m.drawOutdoorFixture2d({save(){},translate(){},rotate(){},scale(){},restore(){},fillRect(){paints++;}},fixture,0,0,20,false);
 assert.equal(paints,row.boxes.length,id+' fallback has its own authored layers');
}
assert.equal(silhouettes.size,20,'Not color swaps');
console.log('PASS twenty unique outdoor meshes and 2D layer sets, every part bounded to its existing collision tile');
