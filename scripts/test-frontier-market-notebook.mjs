import {build} from 'esbuild';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
import assert from 'node:assert/strict';
import {startAdventure} from './src/mini-games/school-trpg/adventure/state';
import {observeMarket,recordMarketTrade,validMarketJournal,marketCashflow} from './src/mini-games/school-trpg/adventure/marketJournal';
import {GOOD_IDS} from './src/mini-games/school-trpg/adventure/content';
import {addressKey,atOffset} from './src/mini-games/school-trpg/adventure/world';
import {marketPrice} from './src/mini-games/school-trpg/adventure/life';
import {adventureTransition} from './src/mini-games/school-trpg/adventure/engine';
const s=startAdventure({name:'Market model',portrait:'f1',calling:'captain',origin:'harbor',ideal:'discovery',stats:{might:2,finesse:2,insight:2,presence:3},world:'bellreach',deathRule:'return-town'},'market-model',false)!;
assert(validMarketJournal(s));
const action=(s)=>({type:'market-journal',town:addressKey(s.location),revision:s.revision} as const);
const initial=adventureTransition(s,action(s));
assert.equal(initial.time,s.time);assert.equal(initial.gold,s.gold);assert.deepEqual(initial.goods,s.goods);
assert.deepEqual(initial.marketJournal!.quotes[0].prices,Object.fromEntries(GOOD_IDS.map(g=>[g,{buy:marketPrice(s,g,false),sell:marketPrice(s,g,true)}])));
for(const mode of ['surfaceTrip','landmarkTrail','ecologyTrail','travelerTrail','shelterTrail','riverTrail','outpostVisit','regionExpedition','delve']){
 const v={...s,[mode]:{}};assert.equal(observeMarket(v as any,action(s),marketPrice),false,mode);
}
assert.equal(adventureTransition(initial,action(initial)),initial);
assert.equal(adventureTransition(s,{...action(s),town:'remote'}),s);assert.equal(adventureTransition(s,{...action(s),revision:-1}),s);
let model=structuredClone(initial);
// Unit test the bounded history independently from travel simulation. Each
// synthetic visited address is a distinct legal key; actual roads are exercised
// by the separate real browser journey.
let checked=0;
for(let n=0;n<11;n++){
 model.location=atOffset(model.location,1);model.knownTowns[addressKey(model.location)]=model.location;model.time+=24;
 assert(observeMarket(model,action(model),marketPrice));assert(validMarketJournal(model));assert(model.marketJournal!.quotes.length<=8);checked++;
 for(let i=0;i<3;i++){recordMarketTrade(model,'grain',i===2,marketPrice(model,'grain',i===2));assert(validMarketJournal(model));checked++;}
}
assert.equal(model.marketJournal!.quotes.length,8);assert.equal(model.marketJournal!.receipts.length,24);
const ledger=model.marketJournal!.receipts, cash=marketCashflow(ledger);
assert.equal(cash.spent,ledger.filter(x=>!x.sell).reduce((n,x)=>n+x.price,0));assert.equal(cash.received,ledger.filter(x=>x.sell).reduce((n,x)=>n+x.price,0));
const invalid=[
 j=>j.quotes[0].town='unknown',j=>j.quotes[0].at=model.time+1,j=>j.quotes[0].prices.grain.buy=0,j=>j.quotes[0].prices.grain.sell=j.quotes[0].prices.grain.buy,j=>j.quotes.push(j.quotes[0]),j=>j.receipts[0].price=-1,j=>j.receipts[0].sell='yes',j=>j.receipts[0].good='unknown',j=>j.receipts.push(j.receipts[0]),j=>j.receipts[0].town='not-known'
];
for(const corrupt of invalid){let v=structuredClone(model);corrupt(v.marketJournal);assert(!validMarketJournal(v));}
console.log('PASS market notebook model',checked,'bounded towns',model.marketJournal!.quotes.length,'bounded receipts',ledger.length,'corrupt rejects',invalid.length);
`},bundle:true,platform:'node',format:'esm',write:false,define:{'import.meta.env':'{}'}});
await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
