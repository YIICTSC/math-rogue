import {build} from 'esbuild';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/src/mini-games/school-trpg/adventure',loader:'ts',contents:`
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as play} from './engine';
import {validMuseum,grantValue} from './specimenMuseum';
import {validJourney} from './journeyState';
import {townAt,addressKey} from './world';
import {saveAdventure,loadAdventures} from './save';
import {canopyBridgeOpen,canopyRoute,canopyHarvestPlan,validRegionState} from './expeditionRegions';
import {SEASONS,seasonAt} from './journeyContent';
const check=(ok,label)=>{if(!ok)throw Error(label)};
const fresh=(calling='scholar')=>startAdventure({...defaultCharacter(),calling,name:'Sora'},'8feb957a-c6f6-4b4b-87f2-1c47b85a7942');
const exhibit=(a,id,mode,revision=a.revision)=>play(a,{type:'museum-exhibit',id,mode,revision});
let a=fresh();check(a&&!a.journey.museum,'legacy shape');
check(validJourney(a.journey,a.time,()=>true),'old valid journey');
const bought=play(a,{type:'trade',good:'ore',sell:false});
check(bought!==a&&!bought.journey.museum,'purchase not provenance');
check(exhibit(bought,'ore','grant')===bought,'starting/purchased stock cannot exhibit');
const non=fresh('vanguard'),nonGather=play(non,{type:'life',activity:'gather'});
check(nonGather!==non&&!nonGather.journey.museum,'other character unaffected');
const gather=play(a,{type:'life',activity:'gather'});check(gather!==a,'legal gather');
const samples=Object.keys(gather.journey.museum.samples);check(samples.length>=2,'distinct actual materials');
for(const id of samples){
 const p=gather.journey.museum.samples[id];check(gather.goods[id]>a.goods[id]&&p.kind==='field'&&p.at===gather.time&&addressKey(p.place)===addressKey(a.location),'real field provenance');
}
check(validMuseum(gather.journey.museum,gather.time,()=>true,[]),'strict actual sample record');
let again=gather;
while(again.time-gather.time<4){const next=play(again,{type:'life',activity:'work'});check(next!==again,'ordinary passage of time');again=next;}
again=play(again,{type:'life',activity:'gather'});check(again.time>gather.time&&samples.every(id=>JSON.stringify(again.journey.museum.samples[id])===JSON.stringify(gather.journey.museum.samples[id])),'repeated real gather keeps original specimen provenance');
const id=samples[0],other=samples[1];
check(exhibit(gather,id,'research')===gather,'research requires actual proof');
check(exhibit(gather,id,'grant',gather.revision+1)===gather,'stale click');
const none=structuredClone(gather);none.goods[id]=0;check(exhibit(none,id,'grant')===none,'real donated inventory');
const remote=structuredClone(gather);remote.surfaceTrip={};check(exhibit(remote,id,'grant')===remote,'no distant exhibit');
const old=JSON.stringify(gather),funded=exhibit(gather,id,'grant');
check(funded!==gather&&JSON.stringify(gather)===old,'atomic');
check(funded.goods[id]===gather.goods[id]-1&&funded.gold===gather.gold+grantValue(id)&&funded.time===gather.time+2&&funded.journey.museum.exhibits[id].mode==='grant','exact grant costs');
check(exhibit(funded,id,'grant')===funded&&exhibit(funded,id,'research')===funded,'no repeat or switching');
// Model fixture isolates the comparison and strict validation. Browser route
// separately earns this record through a real victory.
funded.journey.combatResearch={insight:[0]};funded.journey.bestiary[0]={encounters:1,victories:1,accords:0};
const research=exhibit(funded,other,'research');
check(research!==funded&&research.goods[other]===funded.goods[other]-1&&research.gold===funded.gold&&research.time===funded.time+2&&research.inspiration===Math.min(5,funded.inspiration+1)&&research.journey.museum.exhibits[other].comparison===0,'comparison reward');
check(research.xp===funded.xp+3||research.level>funded.level,'actual XP');
check(validMuseum(research.journey.museum,research.time,()=>true,[0]),'saved exhibit valid');
for(const bad of [
 {...research.journey.museum,bonus:true},
 {...research.journey.museum,samples:{fake:research.journey.museum.samples[id]}},
 {...research.journey.museum,exhibits:{...research.journey.museum.exhibits,[other]:{at:research.time+1,mode:'research',comparison:0}}},
 {...research.journey.museum,exhibits:{...research.journey.museum.exhibits,[other]:{at:research.time,mode:'research',comparison:999}}},
 {...research.journey.museum,exhibits:{...research.journey.museum.exhibits,[id]:{at:research.time,mode:'grant',comparison:0}}},
 {...research.journey.museum,samples:{...research.journey.museum.samples,[other]:{place:a.location,at:research.time,kind:'region',region:'invalid'}}}
])check(!validMuseum(bad,research.time,()=>true,[0]),'reject forged museum');
let trip=play(a,{type:'region-enter',kind:'desert'});check(trip!==a,'ordinary coastal departure');
for(const cell of [38,31,32,25,18,11,4]){const next=play(trip,{type:'region-step',from:trip.regionExpedition.cell,cell});check(next!==trip,'real region path');trip=next;}
const pre=trip.goods.seed,seed=play(trip,{type:'region-gather'});check(seed.goods.seed===pre+3&&seed.journey.museum.samples.seed.kind==='region'&&seed.journey.museum.samples.seed.region==='desert','real regional origin');
check(play(seed,{type:'region-gather'})===seed&&exhibit(seed,'seed','grant')===seed,'no repeat resource or remote exhibit');
const memory=new Map();globalThis.window={localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}};
for(const state of [a,gather,research,seed]){memory.clear();check(saveAdventure(state,null)==='saved'&&JSON.stringify(loadAdventures()[0])===JSON.stringify(state),'actual save/load with optional or filled museum');}
memory.clear();const forged=structuredClone(seed);delete forged.regionHistory;check(saveAdventure(forged,null)==='unavailable','regional record must have real regional history');
const unknownTown=structuredClone(gather);unknownTown.journey.museum.samples[id].place.x+=100;check(saveAdventure(unknownTown,null)==='unavailable','unknown specimen town rejected');
// Seasonal model matrix: actual reducer walks to every habitat from both
// eligible biomes, then isolates calendar conditions at that real cell.
let cases=0;const materials=new Set();
for(const biome of ['grove','sky']){
 for(const target of [170,49,86]){
  let origin=fresh();let known;
  for(let x=-6;x<=6&&!known;x++)for(let y=-6;y<=6&&!known;y++){const p={world:origin.location.world,x,y};if(townAt(p).biome===biome)known=p;}
  check(known,'canopy eligible town');origin.location=known;origin.knownTowns[addressKey(known)]={...known};origin.homeGate={...known};origin.frontier.anchor={...known};origin.time=9;origin.lastMealAt=9;origin.frontier.hydration=9;origin.goods.ration=5;
  let reached=play(origin,{type:'region-enter',kind:'canopy'});check(reached!==origin,'actual canopy entrance');
  for(let n=0;reached.regionExpedition.cell!==target&&n<80;n++){
    const route=canopyRoute(reached.regionExpedition.cell,target,canopyBridgeOpen(reached,reached.time));check(route?.length,'canopy route');
    const next=play(reached,{type:'region-step',from:reached.regionExpedition.cell,cell:route[0]});check(next!==reached,'real habitat walk');reached=next;
  }
  check(reached.regionExpedition.cell===target,'real habitat reached');
  for(let season=0;season<4;season++){
    const start=(28+season*7)*24;let eligible=null;
    for(let time=start;time<start+7*24;time++){const plan=canopyHarvestPlan(reached,target,time);if(plan.quantity>0&&!plan.reason){eligible=time;break;}}
    const sample=structuredClone(reached);sample.time=eligible??start+12;sample.lastMealAt=sample.time;sample.frontier.hydration=sample.time;sample.regionHistory={};
    check(validRegionState(sample),'seasonal isolated valid fixture');
    const plan=canopyHarvestPlan(sample,target,sample.time),next=play(sample,{type:'region-gather'});
    cases++;
    if(eligible===null){check(next===sample&&!sample.journey.museum,'dormant site no provenance');continue;}
    materials.add(plan.good);
    check(next!==sample&&next.goods[plan.good]===sample.goods[plan.good]+plan.quantity,'actual seasonal quantity');
    const proof=next.journey.museum.samples[plan.good];
    check(proof.region==='canopy'&&proof.kind==='region'&&proof.canopy.cell===target&&proof.canopy.quantity===plan.quantity&&proof.at===sample.time+1&&addressKey(proof.place)===addressKey(sample.location)&&SEASONS.indexOf(seasonAt(proof.at-1))===season,'actual seasonal specimen locality');
    check(Object.keys(next.journey.museum.samples).length===1,'no phantom static herb provenance');
    memory.clear();check(saveAdventure(next,null)==='saved'&&JSON.stringify(loadAdventures()[0])===JSON.stringify(next),'seasonal provenance exact save');
    const bad=(edit)=>{const forged=structuredClone(next);edit(forged.journey.museum.samples[plan.good],forged);check(!validMuseum(forged.journey.museum,forged.time,()=>true,[])&&saveAdventure(forged,forged.revision)==='unavailable','invalid canopy proof rejected');};
    bad(proof=>proof.canopy.cell=217);
    bad(proof=>proof.canopy.quantity++);
    bad(proof=>proof.at=start+1);
    bad(proof=>delete proof.canopy);
    bad((proof,forged)=>{delete forged.journey.museum.samples[plan.good];forged.journey.museum.samples.relic=proof;});
    check(play(next,{type:'region-gather'})===next,'daily quota still blocks duplicate provenance');
  }
 }
}
check(cases===24&&['herb','seed','fish','berry'].every(good=>materials.has(good))&&materials.size===4,'all seasonal yields in both origins');
console.log('PASS old save, exact provenance, purchases excluded, actual regional gather, choice costs, one-time grants, research comparisons, strict forged record rejection, 24 canopy habitat-season models / all four real yields');
`},bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
try{await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));}catch(e){console.error(e.message);process.exitCode=1;}
