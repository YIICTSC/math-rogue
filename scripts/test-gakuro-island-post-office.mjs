import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/residentMail';
export * from './src/mini-games/gakuro-island/home';
export {RESIDENT_IDS} from './src/mini-games/gakuro-island/friendshipCatalog';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const mode of ['real','play'])for(let i=0;i<12;i++){
 const time=new Date(2026,11,5,9).valueOf();
 const original=m.createIsland({seed:'island-post-'+i,name:'おたより島',playerName:'試験',mode},time);
 const world=m.getIslandForState(original),hall=world.entities.find(p=>p.id==='hall');
 const at=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const state={...original,energy:12,clockMinutes:mode==='real'?original.clockMinutes:540,position:{x:at.x,z:at.z}};
 const home=m.homeEntrance(state),id=m.RESIDENT_IDS[i%m.RESIDENT_IDS.length];
 assert(m.postOfficeAvailable(state));assert(m.mailboxAvailable({...state,position:home}));
 const closed={...state,clockMinutes:state.clockMinutes-1},evening={...state,clockMinutes:state.clockMinutes+540};
 assert.equal(m.sendResidentMail(closed,id,'thanks','post').code,'post-closed');
 assert.equal(m.sendResidentMail(evening,id,'thanks','post').code,'post-closed');
 assert.equal(m.sendResidentMail({...state,bambooExpedition:{...state.bambooExpedition,active:{}}},id,'thanks','post').code,'need-mailbox');
 assert.equal(m.sendResidentMail({...state,position:{x:hall.x,z:hall.z}},id,'thanks','post').code,'need-mailbox');
 assert.equal(m.sendResidentMail({...state,position:home},id,'thanks','post').code,'need-mailbox');
 assert.equal(m.sendResidentMail({...state,energy:0},id,'thanks','post').code,'need-energy');
 const result=m.sendResidentMail(state,id,'thanks','post');assert.equal(result.code,'sent');
 assert.equal(result.state.energy,11);assert.equal(result.state.coins,state.coins);
 assert.equal(m.readResidentReply(result.state,id,undefined,'post').code,'not-arrived');
 const loaded=m.readIslandSave(m.writeIslandSave(result.state));
 assert(m.sameResidentMail(loaded,result.state));
 assert.equal(m.sendResidentMail({...loaded,position:home},id,'greeting').code,'already-sent');
 const next={...loaded,clockMinutes:state.clockMinutes+1440};
 assert.equal(m.residentMailbox(next).find(r=>r.residentId===id).unread,1);
 const fromHome=m.readResidentReply({...next,position:home},id);
 assert.equal(fromHome.code,'read');assert.equal(fromHome.state.energy,11);
 const fromPost=m.readResidentReply({...fromHome.state,position:at},id,undefined,'post');
 assert.equal(fromPost.code,'already-read');assert.equal(fromPost.letter.reply,'thanks');
 assert(!m.sameResidentMail(next,fromPost.state));
 assert.equal(m.residentMailbox(fromPost.state).find(r=>r.residentId===id).unread,0);
}
console.log('PASS post in 24 islands / both modes: hours, location, shared mail quota/next-day contents and read receipts after save.');
