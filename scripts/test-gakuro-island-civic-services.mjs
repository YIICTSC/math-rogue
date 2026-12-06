import assert from 'node:assert/strict';
import {build} from 'esbuild';

const files=['engine','museum','greenhouseActions','islandBakeryActions','islandLunchActions','islandLunchMenu','islandBankActions','islandCafeActions','residentMail'];
const out=await build({stdin:{contents:files.map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const present=(target,p)=>Math.abs(p.x-target.x)+Math.abs(p.z-target.z);
for(const seed of ['sunrise-mile','ribbon-river','clover-shores',...Array.from({length:12},(_,i)=>'civic-services-'+i)]){
 const state=m.createIsland({mode:'real',name:'東の島',playerName:'旅人',seed,avatar:'magic-minato'},new Date(2026,11,5,11).valueOf());
 Object.assign(state.inventory,{wood:20,stone:20,wheatFlour:1,'fossil-ammonite':1});
 state.coins=140;
 const world=m.getIslandForState(state);
 const outside=id=>m.islandFacilityDoor(world,id);
 const here=id=>({...state,position:outside(id)});
 const check=(result,id)=>{
  assert(result);
  assert.equal(result.avatar,'magic-minato');
  assert.equal(present(outside(id),result.position),0);
  assert.deepEqual(m.readIslandSave(m.writeIslandSave(result)).position,result.position);
 };
 const museum=m.donateFossil(here('facility-museum'),'fossil-ammonite');
 assert.equal(museum.code,'donated');assert(museum.state.fossilDonations['fossil-ammonite']);check(museum.state,'facility-museum');
 assert.equal(m.donateFossil(here('facility-cafe'),'fossil-ammonite').code,'need-hall');
 const greenhouse=m.buildIslandGreenhouse(here('facility-greenhouse'));
 assert.equal(greenhouse.code,'greenhouse-built');assert(greenhouse.state.greenhouse);check(greenhouse.state,'facility-greenhouse');
 assert.equal(m.buildIslandGreenhouse(here('facility-museum')).code,'need-hall');
 const bakery=m.workBakery(here('facility-bakery'),{x:1,z:2},{kind:'buy',item:'wheatFlour',serial:0});
 assert.equal(bakery.code,'bought');assert.equal(bakery.next.inventory.wheatFlour,2);check(bakery.next,'facility-bakery');
 assert.equal(m.workBakery(here('facility-lunch'),{x:1,z:2},{kind:'buy',item:'wheatFlour',serial:0}).code,'unavailable');
 const lunch=here('facility-lunch'),meal=m.lunchMenu(lunch).menu,lunchStock={...lunch,inventory:{...lunch.inventory,[meal.tray]:meal.guests,[meal.extra]:meal.guests}};
 const lunchTicket=m.reviewIslandLunch(lunchStock,{x:3,z:2}).ticket;
 assert(lunchTicket);const mealResult=m.serveIslandLunch(lunchStock,{x:3,z:2},lunchTicket);assert.equal(mealResult.code,'served');check(mealResult.next,'facility-lunch');
 assert.equal(m.reviewIslandLunch(here('facility-bakery'),{x:3,z:2}).code,'too-far');
 const bank=here('facility-bank'),ticket=m.prepareIslandBankTransfer(bank,'deposit',7).ticket;
 assert(ticket);const tx=m.applyIslandBankTransfer(bank,ticket);
 assert.equal(tx.state.bank.balance,7);check(tx.state,'facility-bank');
 assert.equal(m.prepareIslandBankTransfer(here('facility-post'),'deposit',7).code,'unavailable');
 const post=m.sendResidentMail(here('facility-post'),m.getResidents(state)[0].id,'thanks','post');
 assert.equal(post.code,'sent');check(post.state,'facility-post');
 assert.equal(m.sendResidentMail(here('facility-bank'),m.getResidents(state)[0].id,'thanks','post').code,'need-mailbox');
 const cafe=here('facility-cafe'),order=m.cafeMenu(cafe).orders[0],stock={...cafe,inventory:{...cafe.inventory,[order.dish]:order.servings+1}};
 const cafeTicket=m.prepareCafeServing(stock,{x:3,z:2},0).ticket;
 assert(cafeTicket);const served=m.applyCafeServing(stock,{x:3,z:2},cafeTicket);assert.equal(served.state.inventory[order.dish],1);check(served.state,'facility-cafe');
 assert.equal(m.prepareCafeServing(here('facility-museum'),{x:3,z:2},0).code,'too-far');
}
console.log('PASS 15 islands: seven real-door actions, wrong-door rejection, immutable selected avatar, outside coordinates and v1 round-trip.');
