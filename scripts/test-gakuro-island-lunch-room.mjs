import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandLunchMenu';
export * from './src/mini-games/gakuro-island/islandLunchActions';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const mode of ['real','play'])for(let i=0;i<8;i++){
 const s=m.createIsland({seed:'lunch-'+i,name:'給食島',playerName:'旅人',mode},new Date(2026,11,5,12).valueOf()),w=m.getIslandForState(s),h=w.entities.find(e=>e.id==='hall');
 const p=w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1),at={x:3,z:2};
 s.position={x:p.x,z:p.z};s.energy=17;s.coins=20;if(mode==='play')s.clockMinutes=720;
 assert(!m.lunchWalkable(m.LUNCH_COUNTER));assert.equal(m.reviewIslandLunch(s,m.LUNCH_ENTRY).code,'too-far');
 const seen=new Set();
 for(let j=0;j<4;j++){
  const base={...s,clockMinutes:s.clockMinutes+j*1440},v=m.lunchMenu(base);seen.add(v.index);
  const {tray,extra,guests}=v.menu;
  assert.equal(m.reviewIslandLunch(base,at).code,'stock');
  base.inventory={...base.inventory,[tray]:guests+1,[extra]:guests+1};const t=m.reviewIslandLunch(base,at).ticket;assert(t);
  assert.equal(m.serveIslandLunch({...base,clockMinutes:base.clockMinutes+1440},at,t).code,'stale');
  assert.equal(m.serveIslandLunch({...base,inventory:{...base.inventory,[extra]:guests}},at,t).code,'stale');
  assert.equal(m.reviewIslandLunch({...base,coins:m.MAX_COINS},at).code,'wallet-full');
  assert.equal(m.reviewIslandLunch({...base,clockMinutes:base.clockMinutes+480},at).code,'closed');
  const r=m.serveIslandLunch(base,at,t);assert.equal(r.code,'served');
  assert.equal(r.next.inventory[tray],1);assert.equal(r.next.inventory[extra],1);
  assert.equal(r.next.energy,base.energy);assert.deepEqual(r.next.position,base.position);assert.equal(r.next.coins,base.coins+v.reward);
  const reload=m.readIslandSave(m.writeIslandSave(r.next));assert.equal(m.reviewIslandLunch(reload,at).code,'already');
  assert.equal(m.serveIslandLunch(reload,at,t).code,'stale');
  if(j>0)assert.equal(m.reviewIslandLunch({...reload,clockMinutes:reload.clockMinutes-1440},at).code,'clock');
 }
 assert.equal(seen.size,4);
}
console.log('PASS lunch room 16 slots × four menus: serving adjacency, portions, one receipt per day, atomic money/stock, rollback, capacity and reload.');
