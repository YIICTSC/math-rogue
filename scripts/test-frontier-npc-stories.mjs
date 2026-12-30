import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
const req=createRequire(resolve('package.json')),dir=resolve('src/mini-games/school-trpg/adventure');
const {build}=req('esbuild'),overlay=process.env.FRONTIER_RESIDENT_STORY_OVERLAY;
const plugin={name:'resident-story-overlay',setup(b){
 b.onResolve({filter:/^\.\/residentVoice$/},()=>overlay&&existsSync(overlay)?{path:resolve(dir,'residentVoice.ts'),namespace:'resident-story-overlay'}:undefined);
 b.onLoad({filter:/./,namespace:'resident-story-overlay'},()=>({contents:readFileSync(overlay,'utf8'),loader:'ts',resolveDir:dir}));
}};
const source=`
import {BIOME_IDS} from './content';
import {INDIVIDUAL_RESIDENT_ART} from './residentIndividualArt';
import {frontierResidentLines,frontierResidentReading,frontierResidentVoice} from './residentVoice';
import {ACADEMY_WORLD,residentsAt,townAt,addressKey,dayAt,weatherIndexAt,atOffset} from './world';
import {residentDialogue,residentMoment,MOMENTS} from './residentJournal';
import {marketGuestAt,marketGuest,guestView} from './marketGuests';
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as play} from './engine';
import {marketPrice} from './life';
import {saveAdventure,loadAdventures} from './save';
const check=(b,m)=>{if(!b)throw Error(m)};
const state=startAdventure({...defaultCharacter(),name:'Story QA'},'w104-story');
check(state,'real new character');
let cases=0;const newLines=new Set(),topics=new Set(),regions=new Set(),seasonTopics=new Set(),weatherTopics=new Set();
const coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
const town=(x,y)=>({world:ACADEMY_WORLD,x,y});
const byDay=(s,day,h)=>({...s,time:(day-1)*24+h});
const seasonDays=[1,9,17,25],seasonWords=['芽吹きの週','雨巡りの週','実り市の週','霜の週'];
function validate(s,r,event,origin){
 const before=JSON.stringify(s),lines=frontierResidentLines(s,r,event,origin);
 check(lines.length===(event==='guest-talk'&&origin?4:3),'unchanged page count '+event);
 check(lines.every(a=>a.length===3&&a.every(x=>typeof x==='string'&&x.length>1)&&!/[\\p{Script=Han}]/u.test(a[2])),'fully localized kana '+JSON.stringify(lines));
 check(lines.every(a=>frontierResidentReading(a)===a[0].normalize('NFKC').trim()),'unchanged Japanese reading');
 check(JSON.stringify(lines)===JSON.stringify(frontierResidentLines(s,r,event,origin)),'stable replay');
 check(JSON.stringify(s)===before,'words never mutate state');
 check(new Set(lines.map(a=>a[0])).size===lines.length,'no repeated sentence on page '+event+' '+r.id+' '+JSON.stringify(lines));
 lines.forEach(a=>newLines.add(a[0]));cases++;return lines;
}
for(const a of INDIVIDUAL_RESIDENT_ART){
 const i=a.id.indexOf('/'),[world,x,y]=JSON.parse(a.id.slice(0,i)),location={world,x,y};
 const suffix=a.id.slice(i+1),guest=suffix.startsWith('market-guest/');
 const g=guest?marketGuestAt(location,Number(suffix.slice('market-guest/'.length))):undefined;
 const r=g?.resident??residentsAt(location).find(r=>r.id===a.id);
 check(r&&r.role===a.role&&r.id===a.id,'exact individual '+a.file);
 const h=guest?9:Array.from({length:24},(_,i)=>i).find(h=>residentMoment(r,h)==='work');
 const base={...state,location};
 const personal=new Set();
 for(let day=1;day<=4;day++){
  const lines=validate(byDay(base,day,h),r,guest?'guest-talk':'talk',g?.origin);
  personal.add(lines[1][0]);
 }
 check(personal.size===4,'four actual individual topics '+a.file);
 for(const text of personal){check(!topics.has(text),'exclusive individual topic '+a.file);topics.add(text);}
 for(const day of seasonDays){
  const lines=validate(byDay(base,day,h),r,guest?'guest-talk':'talk',g?.origin);
  check(lines[2][0].includes(seasonWords[seasonDays.indexOf(day)]),'actual season context '+a.file);
 }
 if(guest){
  const before=byDay(base,4,h),contact={first:33,lastTalk:33,talks:1,trades:0};
  const later={...before,guestContacts:{[r.id]:contact}};
  check(validate(later,r,'guest-talk',g.origin)[0][0].includes('前にも話した'),'repeat guest recognizes real last talk');
  const traded={...before,guestContacts:{[r.id]:{first:33,lastTrade:33,talks:0,trades:1}}};
  check(validate(traded,r,'guest-talk',g.origin)[0][0].includes('前に手に取った'),'prior trade acknowledged');
 }else{
  const first=byDay(base,4,h);
  const friend={resident:r,trust:5,visitedDay:3,offeredDay:0,dailyMoments:7};
  const known={...first,friends:{[r.id]:friend}};
  check(validate(known,r,'talk')[2][0].includes('いろいろな時間'),'real completed journal context');
  check(validate(known,r,'talk')[0][0]===residentDialogue(known,r)[0],'journal first kept');
  // Same file/profile voice with additional words.
  check(JSON.stringify(frontierResidentVoice(r))===JSON.stringify(frontierResidentVoice(known.friends[r.id].resident)),'voice stable');
 }
}
check(topics.size===INDIVIDUAL_RESIDENT_ART.length*4,'each registered individual has four exclusive topics');
for(const [x,y] of coords){
 const location=town(x,y),biome=townAt(location).biome;regions.add(biome);
 for(const r of residentsAt(location)){
  const base={...state,location};
  for(const m of MOMENTS){
   const h=Array.from({length:24},(_,i)=>i).find(h=>residentMoment(r,h)===m);
   for(const day of seasonDays){
    const s=byDay(base,day,h),lines=validate(s,r,'talk');
    check(lines[0][0]===residentDialogue(s,r)[0],'old everyday journal line preserved');
    check(lines[2][0].includes(seasonWords[seasonDays.indexOf(day)]),'real week at region '+biome);
    seasonTopics.add(lines[2][0]);
   }
   const momentDay=Array.from({length:28},(_,i)=>i+1).filter(d=>(d-1)%4===1);
   for(const day of momentDay){
    const s=byDay(base,day,h),lines=validate(s,r,'talk');weatherTopics.add(biome+'/'+weatherIndexAt(location,s.time)+'/'+lines[2][0]);
   }
  }
  for(const event of ['gift','assist','recruit','travel','visit'])validate(byDay(base,5,8),r,event);
  // Unknown art IDs retain role context without inferring an individual's
  // art/voice from names or appearance labels.
  const unknown={...r,id:r.id+'/future'};
  check(validate(byDay(base,4,8),unknown,'talk').length===3,'future ID fallback');
 }
}
check(regions.size===6&&seasonTopics.size===24,'six regions x four seasons');
const weatherKinds=new Set([...weatherTopics].map(a=>a.split('/').slice(0,2).join('/')));
check(weatherKinds.size===18&&weatherTopics.size===18,'six regions x three distinct actual weather contexts '+weatherKinds.size+' '+weatherTopics.size+' '+JSON.stringify([...weatherTopics]));
// Actual accepted town events change time/trust only once. Narration before
// and after acceptance is pure, and the original daily lock rejects repetition.
const person=residentsAt(state.location).find(r=>r.role==='host');
const before={...state,time:8,lastMealAt:8},action={type:'social',id:person.id,verb:'talk'};
validate(before,person,'talk');const accepted=play(before,action);
check(accepted!==before&&accepted.time===before.time+1&&accepted.friends[person.id].trust>0,'real social action accepted once');
const stored=JSON.stringify(accepted);validate(accepted,person,'talk');
check(play(accepted,action)===accepted&&JSON.stringify(accepted)===stored,'daily lock and replay unchanged');
let guestState={...state,time:33,lastMealAt:33,gold:200};const adjacent=atOffset(guestState.location,0);
guestState.knownTowns={...guestState.knownTowns,[addressKey(adjacent)]:adjacent};
const guest=marketGuest(guestState);check(guest,'real available visiting guest');
const old=JSON.stringify(guestState);validate(guestState,guest.resident,'guest-talk',guest.origin);
const met=play(guestState,{type:'market-guest',id:guest.id,operation:'talk',revision:guestState.revision});
check(met!==guestState&&met.time===guestState.time+1&&met.guestContacts[guest.id].talks===1&&JSON.stringify(guestState)===old,'real guest contact only once');
const view=guestView(met,marketPrice);check(view&&!view.canTalk&&view.canTrade,'same-day talk rejected, trade remains available');
const bought=play(met,{type:'market-guest',id:guest.id,operation:'trade',revision:met.revision,quote:view.price});
check(bought.guestContacts[guest.id].trades===1&&bought.gold===met.gold-view.price&&bought.goods[guest.good]===met.goods[guest.good]+1,'one genuine purchase');
validate(bought,guest.resident,'guest-talk',guest.origin);
// Use the project's real checksummed save/load with in-memory Storage only
// for this model run. No new state or persistent fields are introduced.
const disk=new Map();globalThis.window={localStorage:{getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,String(v)),removeItem:k=>disk.delete(k)}};
check(saveAdventure(accepted,null)==='saved','save the actual accepted social event');
let restored=loadAdventures()[0];
check(restored&&restored.friends[person.id].trust===accepted.friends[person.id].trust,'restore actual social relationship');
const sceneBefore=frontierResidentLines(accepted,person,'talk');
check(JSON.stringify(frontierResidentLines(restored,person,'talk'))===JSON.stringify(sceneBefore),'same context after save reload');
disk.clear();
check(saveAdventure(bought,null)==='saved','save the actual accepted guest trade');
restored=loadAdventures()[0];
check(restored&&restored.guestContacts[guest.id].talks===1&&restored.guestContacts[guest.id].trades===1,'restore guest history');
check(JSON.stringify(frontierResidentLines(restored,guest.resident,'guest-talk',guest.origin))===JSON.stringify(frontierResidentLines(bought,guest.resident,'guest-talk',guest.origin)),'same guest reunion after reload');
delete globalThis.window;
console.log('PASS contextual resident stories',cases,'deterministic scenes;',newLines.size,'unique Japanese utterances;',topics.size,'exclusive individual topics;',seasonTopics.size,'season topics;',weatherTopics.size,'weather topics; actual trust/trade one-shot preserved');
`;
const {outputFiles}=await build({plugins:overlay?[plugin]:[],stdin:{resolveDir:dir,loader:'ts',contents:source},bundle:true,write:false,platform:'node',format:'cjs',resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],define:{'import.meta.env':'{"BASE_URL":"/"}'}});
new Function('require','module','exports',outputFiles[0].text)(req,{exports:{}},{});
