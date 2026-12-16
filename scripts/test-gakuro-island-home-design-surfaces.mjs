import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const {outputFiles:[bundle]}=await build({stdin:{contents:[
 'islandDesignCanvasData','islandHomeDesignData','islandHomeDesign3d','islandHomeFinishCatalog'
].map(n=>`export * from './src/mini-games/gakuro-island/${n}';`).join('\n'),resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.text).toString('base64'));
const id={mode:'real',seed:'ribbon-river',createdAt:123},key=m.homeDesignKey(id),editor=m.islandDesignCanvasKey(id);
const map=new Map(),data={getItem:k=>map.get(k)??null,setItem(k,v){if(locked)throw Error('quota');map.set(k,v);}};
let locked=false;
const a='2'+m.EMPTY_DESIGN.slice(1),b=m.enlargeDesign('5'+m.EMPTY_DESIGN.slice(1));
const r1=m.serializeIslandDesign(a),r2=m.serializeIslandDesign(b);
assert.deepEqual(m.loadHomeDesigns(data,id),{code:'empty',raw:null,designs:{}});
assert.equal(m.updateHomeDesigns(data,id,null,{kind:'apply',target:'wall',expectedDesign:null}).code,'no-design');
data.setItem(editor,r1);
assert.equal(m.updateHomeDesigns(data,id,null,{kind:'apply',target:'wall',expectedDesign:null}).code,'stale');
let ledger=m.updateHomeDesigns(data,id,null,{kind:'apply',target:'wall',expectedDesign:r1});
assert.equal(ledger.code,'applied');assert.equal(ledger.record.designs.wall,a);
data.setItem(editor,r2);
locked=true;
assert.equal(m.updateHomeDesigns(data,id,ledger.record.raw,{kind:'apply',target:'floor',expectedDesign:r2}).code,'save-failed');
assert.equal(data.getItem(key),ledger.record.raw);
locked=false;
assert.equal(m.updateHomeDesigns(data,id,null,{kind:'apply',target:'floor',expectedDesign:r2}).code,'stale');
ledger=m.updateHomeDesigns(data,id,ledger.record.raw,{kind:'apply',target:'floor',expectedDesign:r2});
ledger=m.updateHomeDesigns(data,id,ledger.record.raw,{kind:'apply',target:'fabric',expectedDesign:r2});
assert.deepEqual(m.loadHomeDesigns(data,id).designs,{wall:a,floor:b,fabric:b});
assert.equal(m.loadHomeDesigns(data,{...id,mode:'play'}).code,'empty');
assert.equal(m.loadHomeDesigns(data,{...id,createdAt:124}).code,'empty');
const bad='{"version":1,"designs":{"wall":"oops"}}';
data.setItem(key,bad);
assert.equal(m.updateHomeDesigns(data,id,bad,{kind:'apply',target:'wall',expectedDesign:r2}).code,'damaged');
assert.equal(data.getItem(key),bad);
data.setItem(key,ledger.record.raw);
assert.equal(m.parseHomeDesigns(JSON.stringify({version:1,designs:{extra:a}})),null);
assert.equal(m.parseHomeDesigns(JSON.stringify({version:1,designs:{wall:'.'.repeat(4096)}})),null);
const removed=m.updateHomeDesigns(data,id,ledger.record.raw,{kind:'remove',target:'floor'});
assert.deepEqual(removed.record.designs,{wall:a,fabric:b});
assert.equal(data.getItem(editor),r2,'Never overwrite the source drawing');
globalThis.document={createElement(tag){
 assert.equal(tag,'canvas');
 const canvas={width:0,height:0,raster:new Map(),getContext(type){assert.equal(type,'2d');return {
  fillStyle:'',fillRect(x,y,w,h){assert.equal(w,1);assert.equal(h,1);canvas.raster.set(y*canvas.width+x,this.fillStyle);}
 };}};
 return canvas;
}};
const p=m.createHomeDesignPainter({width:7,depth:5,level:1});
p.update(ledger.record.designs);
assert.equal(p.surfaces.children.filter(x=>x.name==='My Design floor').length,35);
assert(p.surfaces.children.some(x=>x.name==='My Design wall'&&x.material.map.image.width===32));
assert(p.surfaces.children.some(x=>x.name==='My Design floor'&&x.material.map.image.width===64));
const bench=new p.surfaces.constructor(), bed=new p.surfaces.constructor();
p.accent(bench,'bench');p.accent(bed,'bed');
assert.equal(bench.children[0].name,'My Design fabric');assert.equal(bench.children[0].material.map.image.width,64);
assert.equal(bed.children[0].name,'My Design fabric');
const texture=bench.children[0].material.map;let disposed=false;
texture.addEventListener('dispose',()=>{disposed=true;});
p.update({});assert(disposed);
assert.equal(p.surfaces.children.length,0);
p.dispose();
console.log('PASS My Home decor: 32/64 copies, legacy/island separation and rollback; wall/floor geometry and fabric accents');

assert.equal(m.homeFinishesFor('wall').length,100);
assert.equal(m.homeFinishesFor('floor').length,100);
assert.equal(new Set(m.HOME_FINISHES.map(x=>x.id)).size,200);
const originalHash=createHash('sha256').update(JSON.stringify(m.HOME_FINISHES.slice(0,172).map(({id,target,name,theme,pixels})=>[id,target,name,theme,pixels()]))).digest('hex');
assert.equal(originalHash,'3f83f14835a79274d121d8d61250853339f0773dad02f71362be7d3c249c7dc5','original 172 IDs/labels/theme/order/texture must remain exact');
const shapes=new Set();
const newRows=m.HOME_FINISHES.slice(172);
assert.equal(newRows.length,28);
for(const t of ['wall','floor']){
 assert.equal(newRows.filter(x=>x.target===t).length,14);
 assert.equal(new Set(newRows.filter(x=>x.target===t).map(x=>x.theme[0])).size,14);
}
const formal=m.createHomeDesignPainter({width:7,depth:5,level:1});
for(const row of m.HOME_FINISHES){
 const pixels=row.pixels(),order=new Map();
 assert(row.name.every(label=>label.trim().length>=2),'All JA/EN/HI labels are present: '+row.id);
 assert(m.validDesignPixels(pixels));
 assert.equal(pixels.length,1024);
 assert.equal(new Set(pixels).size>=2,true,row.id);
 if(newRows.includes(row)){
  assert(!pixels.includes('.'),'in-room opaque decorative texture');
  const counts=[...new Set(pixels)].map(c=>[...pixels].filter(p=>p===c).length).sort((a,b)=>b-a);
  assert(counts[1]>=18,'visible secondary motif: '+row.id);
 }
 const saved=m.loadHomeDesigns(data,id);
 const next=m.updateHomeDesigns(data,id,saved.raw,{kind:'preset',target:row.target,id:row.id});
 assert.equal(next.code,'preset-applied',row.id);
 assert.equal(m.loadHomeDesigns(data,id).designs[row.target],pixels,row.id);
 assert.equal(next.record.designs.fabric,b,'Preserve existing custom fabric');
 assert.equal(next.record.designs[row.target==='wall'?'floor':'wall'],saved.designs[row.target==='wall'?'floor':'wall']);

 if(newRows.includes(row)){
  formal.update(m.loadHomeDesigns(data,id).designs);
  const surface=formal.surfaces.children.find(x=>x.name==='My Design '+row.target);
  assert(surface?.isMesh&&surface.material.map.isCanvasTexture,row.id);
  const image=surface.material.map.image;assert.equal(image.width,32);assert.equal(image.raster.size,1024);
  const surfaces=formal.surfaces.children;
  assert.equal(surfaces.filter(x=>x.name==='My Design floor').length,35);
  assert.equal(new Set(surfaces.map(x=>x.material.map)).size,2, 'same two shared textures; no per-tile mesh or texture inflation');
  for(let j=0;j<pixels.length;j++)assert.equal(image.raster.get(j),m.DESIGN_PALETTE[Number(pixels[j])],row.id);
 }
 shapes.add([...pixels].map(c=>{if(!order.has(c))order.set(c,order.size);return order.get(c);}).join(''));
}
formal.dispose();
assert.equal(shapes.size,200,'No color-only variants');
assert.equal(new Set(m.HOME_FINISHES.map(x=>x.theme[0])).size,14);
data.setItem(key,removed.record.raw);
const fresh=m.loadHomeDesigns(data,id);
const fail=m.updateHomeDesigns(data,id,fresh.raw,{kind:'preset',target:'wall',id:'tatami-weave'});
assert.equal(fail.code,'no-design');assert.equal(data.getItem(key),fresh.raw);
locked=true;
assert.equal(m.updateHomeDesigns(data,id,fresh.raw,{kind:'preset',target:'wall',id:'paper-lattice'}).code,'save-failed');
assert.equal(data.getItem(key),fresh.raw);
locked=false;
const style=m.updateHomeDesigns(data,id,fresh.raw,{kind:'preset',target:'wall',id:'paper-lattice'});
assert.equal(style.code,'preset-applied');
assert.deepEqual(m.loadHomeDesigns(data,id).designs,{wall:m.homeFinish('paper-lattice').pixels(),fabric:b});
assert.equal(m.updateHomeDesigns(data,id,fresh.raw,{kind:'preset',target:'floor',id:'tatami-weave'}).code,'stale');
assert.equal(data.getItem(editor),r2);
console.log('PASS 100 walls + 100 floors across 14 themes, no palette-only variants, reload, legacy design, stale-tab, and quota protection');
