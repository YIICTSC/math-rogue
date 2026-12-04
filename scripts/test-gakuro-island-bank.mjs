import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandBankActions';
export * from './src/mini-games/gakuro-island/islandBankData';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const mode of ['real','play'])for(let i=0;i<12;i++){
 const time=new Date(2026,11,5,8).valueOf();
 const original=m.createIsland({seed:'island-bank-'+i,name:'こはく島',playerName:'試験',mode},time);
 const world=m.getIslandForState(original),hall=world.entities.find(p=>p.id==='hall');
 const at=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const start={...original,clockMinutes:mode==='real'?original.clockMinutes:480,coins:100,position:{x:at.x,z:at.z}};
 const save=s=>m.readIslandSave(m.writeIslandSave(s));
 assert.equal(save(start).bank,undefined);assert.equal(save(start).coins,100);
 assert(m.isAtIslandBank(start));
 assert.equal(m.prepareIslandBankTransfer({...start,position:{x:hall.x,z:hall.z}},'deposit',1).code,'unavailable');
 assert.equal(m.prepareIslandBankTransfer({...start,clockMinutes:start.clockMinutes-1},'deposit',1).code,'closed');
 assert.equal(m.prepareIslandBankTransfer({...start,clockMinutes:start.clockMinutes+720},'deposit',1).code,'closed');
 for(const amount of ['', '1',0,-1,1.5,101,NaN,Infinity])assert.equal(m.prepareIslandBankTransfer(start,'deposit',amount).code,'amount');
 assert.equal(m.prepareIslandBankTransfer(start,'withdraw',1).code,'amount');
 const {ticket}=m.prepareIslandBankTransfer(start,'deposit',70);
 assert.equal(m.applyIslandBankTransfer({...start,coins:61},ticket).code,'stale');
 assert.equal(m.applyIslandBankTransfer({...start,mode:mode==='real'?'play':'real'},ticket).code,'stale');
 assert.equal(m.applyIslandBankTransfer({...start,clockMinutes:start.clockMinutes+720},ticket).code,'closed');
 let {state}=m.applyIslandBankTransfer(start,ticket);
 assert.equal(state.coins,30);assert.equal(state.bank.balance,70);assert.equal(state.bank.revision,1);assert.equal(state.bank.receipts[0].minute,480);
 assert.equal(m.applyIslandBankTransfer(state,ticket).code,'stale');
 assert.equal(m.islandBankLimit({...state,coins:m.MAX_COINS},'withdraw'),0);
 assert.equal(m.prepareIslandBankTransfer({...state,clockMinutes:start.clockMinutes+20},'withdraw',71).code,'amount');
 for(let j=0;j<21;j++){
  const day={...state,clockMinutes:start.clockMinutes+j+1};
  const t=m.prepareIslandBankTransfer(day,j%2===0?'withdraw':'deposit',5).ticket;
  state=m.applyIslandBankTransfer(day,t).state;assert(state);
  assert.equal(state.coins+state.bank.balance,100);
 }
 assert.equal(state.bank.revision,22);assert.equal(state.bank.receipts.length,m.ISLAND_BANK_RECEIPTS);
 assert(m.sameIslandBank(save(state).bank,state.bank));assert.deepEqual(save(state).position,state.position);
 assert.deepEqual(save(state).inventory,start.inventory);assert.equal(save(state).energy,start.energy);
 assert.equal(m.prepareIslandBankTransfer({...state,clockMinutes:start.clockMinutes+2},'withdraw',1).code,'unavailable');
 const corrupt=JSON.parse(m.writeIslandSave(state));corrupt.state.bank.receipts[1].balance++;
 assert.equal(m.readIslandSave(JSON.stringify(corrupt)),null);assert.throws(()=>m.writeIslandSave(corrupt.state));
 const empty=m.applyIslandBankTransfer(state,m.prepareIslandBankTransfer(state,'withdraw',state.bank.balance).ticket).state;
 assert.equal(save(empty).bank.balance,0);assert.equal(save(empty).bank.revision,23);
 const nearCap={...start,coins:m.MAX_COINS};
 const full=m.applyIslandBankTransfer(nearCap,m.prepareIslandBankTransfer(nearCap,'deposit',m.MAX_COINS).ticket).state;
 assert.equal(m.islandBankLimit({...full,coins:100},'deposit'),0);assert.equal(save(full).bank.balance,m.MAX_COINS);
}
console.log('PASS bank in 24 islands / both modes: conservation, caps, opening hours, range, replay, clock rollback, v1 corruption and ordered receipt rollover.');
