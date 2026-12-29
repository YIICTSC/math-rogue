import {BIOMES,FOES,type Biome,type Text} from './content';
import {grid,landscape,neighbors,worldCell} from './landscape';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {landmarkCell} from './landmarks';
import {terrainPatch} from './subregions';
import {riverSite} from './riverCrossing';
import {freightHere} from './trailFreight';
import {advance,awardExperience,note,type Adventure} from './state';
import {changeStanding} from './factions';
import {addressKey,dayAt,hourAt,hash,residentsAt,residentRoutine,townAt,type Address,type Resident} from './world';

type Species={artKey?:string;image?:number;habitat:'open'|'woods'|'bank';active:'day'|'twilight';behavior:Text};
const SPECIES={
 academy:[{image:0,habitat:'open',active:'day',behavior:['紙の羽を広げて日向で羽ばたく。','It spreads its paper wings in the sunshine.','かみの はねを ひろげて ひなたで はばたく。']},{artKey:'vellum-wasp',habitat:'woods',active:'day',behavior:['小さな花の周りを静かに巡る。','It circles small flowers quietly.','ちいさな はなの まわりを めぐる。']}],
 grove:[{artKey:'bramble-hare',habitat:'woods',active:'twilight',behavior:['茂みの中から辺りをうかがう。','It watches from the undergrowth.','くさむらから あたりを みている。']},{image:3,habitat:'woods',active:'twilight',behavior:['落ち葉の間で淡い光を放つ。','It glows softly between fallen leaves.','おちばの あいだで ひかる。']}],
 coast:[{image:4,habitat:'bank',active:'day',behavior:['岸辺の貝殻の間をゆっくり動く。','It moves slowly between shells on the bank.','きしべの かいがらの あいだを うごく。']},{artKey:'brine-eel',habitat:'bank',active:'twilight',behavior:['水際の影を縫うように移動する。','It threads between shadows at the waterside.','みずぎわの かげを ぬうように うごく。']}],
 alpine:[{image:6,habitat:'open',active:'day',behavior:['岩の隙間から出て日光を浴びる。','It emerges from rocks to bask in sunlight.','いわから でて ひかりを あびる。']},{artKey:'rime-lynx',habitat:'woods',active:'twilight',behavior:['雪の上に静かな足跡を残す。','It leaves quiet tracks in the snow.','ゆきの うえに あしあとを のこす。']}],
 ember:[{artKey:'slag-salamander',habitat:'open',active:'twilight',behavior:['冷え始めた岩の間を巡る。','It explores rocks as they begin to cool.','ひえはじめた いわの あいだを めぐる。']},{image:9,habitat:'woods',active:'day',behavior:['木陰から石の小片を並べる。','It arranges small stones in the shade.','こかげで ちいさな いしを ならべる。']}],
 sky:[{artKey:'cloud-ray',habitat:'open',active:'day',behavior:['風に乗ってゆるやかに向きを変える。','It turns gently on the wind.','かぜに のって むきを かえる。']},{artKey:'star-kite',habitat:'open',active:'twilight',behavior:['夕空に伸びた長い影を追う。','It follows long shadows in the evening sky.','ゆうぞらの ながい かげを おう。']}]
} satisfies Record<Biome,readonly [Species,Species]>;
export type WatchMode='brief'|'patient';
type WatchGeometry={sign:number;lookout:number;creature:number;template:number};
export type WildlifeRecord=WatchGeometry&{place:Address;day:number;through:number;trackedAt:number;observedAt?:number;mode?:WatchMode;filedAt?:number;reporter?:string;gold?:number;standing?:number};
export type WildlifeAction={type:'wildlife-track';time:number;cell:number}|{type:'wildlife-observe';time:number;cell:number;mode:WatchMode}|{type:'wildlife-file';time:number;reporter:string;observedAt:number};
export const WILDLIFE_NAME:Text=['野生の魔物観察','Wild creature watch','やせいの まもの かんさつ'];
export const wildlifeRecord=(s:Adventure)=>s.fieldwork.wildlife?.[townAt(s.location).biome];
const speciesAt=(place:Address,day:number):Species=>SPECIES[townAt(place).biome][(Math.floor((day-1)/7)+hash(addressKey(place)))%2];
const speciesTemplate=(biome:Biome,sp:Species)=>FOES.findIndex(f=>!f.warden&&f.theme===biome&&(sp.artKey?f.artKey===sp.artKey:!f.artKey&&f.image===sp.image));
const templateAt=(place:Address,day:number)=>speciesTemplate(townAt(place).biome,speciesAt(place,day));
export const WILDLIFE_ATLAS=(Object.keys(SPECIES) as Biome[]).flatMap(biome=>SPECIES[biome].map(sp=>({biome,template:speciesTemplate(biome,sp)})));
export type WildlifeAtlas=Record<string,WildlifeRecord>;
const recordBetter=(a:WildlifeRecord,b?:WildlifeRecord)=>!b||a.mode==='patient'&&b.mode==='brief';
/** Old saves held only the last local report. Include it without mutating a
 * save on read, and promote it before a later observation overwrites it. */
export function wildlifeAtlas(s:Adventure):WildlifeAtlas{
 const result={...s.fieldwork.wildlifeAtlas};
 for(const r of Object.values(s.fieldwork.wildlife??{}))if(r?.filedAt!==undefined&&recordBetter(r,result[r.template]))result[r.template]=r;
 return result;
}
function preserveWildlife(s:Adventure){
 const records=wildlifeAtlas(s);
 if(Object.keys(records).length)s.fieldwork.wildlifeAtlas=structuredClone(records);
}
export function wildlifeDiscovery(s:Adventure,r:WildlifeRecord){
 const before=wildlifeAtlas(s)[r.template];
 return !before?{xp:2,kind:'new' as const}:recordBetter(r,before)?{xp:1,kind:'upgrade' as const}:{xp:0,kind:'known' as const};
}
export function validWildlifeAtlas(value:unknown,s:Adventure,validAddress:(a:Address)=>boolean){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>WILDLIFE_ATLAS.length)return false;
 return Object.entries(value).every(([id,raw])=>{
  const entry=WILDLIFE_ATLAS.find(w=>String(w.template)===id),r=raw as WildlifeRecord;
  return Boolean(entry&&r&&r.template===entry.template&&r.filedAt!==undefined&&validWildlife(r,entry.biome,s,validAddress));
 });
}
const dist=(a:number,b:number)=>{const p=grid(a),q=grid(b);return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)};
const cache=new Map<string,WatchGeometry|null>();
// All other daily activities occupy the inner 13-tile band. Reserve even
// potential survey stations and special resource patches before placing a
// lookout, so old/new markers never need to move when another task completes.
export function wildlifeGeometry(s:Adventure,place=s.location,day=dayAt(s.time)){
 const key=addressKey(place)+'/watch/'+day;if(cache.has(key))return cache.get(key)!;
 const biome=townAt(place).biome,field=landscape(biome,place.x,place.y),sp=speciesAt(place,day);
 const hunt=dailySurface({...s,location:place,time:(day-1)*24+9,surfaceClears:undefined}),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
 const river=riverSite(place,field),landmark=landmarkCell({...s,location:place});
 const excluded=new Set([...terrainPatch(field,biome),river?.a,river?.b,landmark,worldCell(2,-10),worldCell(-10,2),worldCell(14,2),worldCell(2,14),hunt?.cell]);
 const reach=new Set([12]);for(const i of reach)for(const n of neighbors(i))if(field.available(n)&&!blocked.has(n))reach.add(n);
 const acceptable=(i:number)=>{const p=grid(i),l=grid(landmark),dx=Math.abs(p.x-l.x),dy=Math.abs(p.y-l.y);return i>=25&&dist(i,12)>=14&&!excluded.has(i)&&!(dx>=2&&dy>=2&&dx+dy>=6&&dx+dy<=11)};
 const all=[...reach].filter(acceptable),priority=(i:number)=>{const ns=neighbors(i),wood=ns.some(n=>field.trees.includes(n)),bank=ns.some(n=>field.pond.includes(n));return Number(sp.habitat==='woods'?!wood:sp.habitat==='bank'?!bank:wood||bank)};
 const candidates=all.sort((a,b)=>priority(a)-priority(b)||hash(key+'/'+a)-hash(key+'/'+b));
 let result:WatchGeometry|null=null;
 for(const creature of candidates){
  const remaining=new Set([12]);for(const i of remaining)for(const n of neighbors(i))if(field.available(n)&&!blocked.has(n)&&n!==creature)remaining.add(n);
  if(remaining.size!==reach.size-1)continue;
  const lookout=neighbors(creature).find(i=>reach.has(i)&&acceptable(i)&&surfaceTrailPath(field,12,i,new Set([...blocked,creature])).length>0);
  if(lookout===undefined)continue;
  const sign=candidates.find(i=>i!==creature&&i!==lookout&&dist(i,lookout)>=3&&dist(i,lookout)<=8&&surfaceTrailPath(field,i,lookout,new Set([...blocked,creature])).length>0);
  if(sign===undefined)continue;
  result={sign,lookout,creature,template:templateAt(place,day)};break;
 }
 if(cache.size>=128)cache.delete(cache.keys().next().value!);cache.set(key,result);return result;
}
export function wildlifeSite(s:Adventure){
 const day=dayAt(s.time),r=wildlifeRecord(s);
 if(r?.observedAt!==undefined&&r.filedAt===undefined||r?.filedAt!==undefined&&r.through>=day)return null;
 if(r?.day===day){
  return addressKey(r.place)===addressKey(s.location)&&r.observedAt===undefined?{...r,cell:r.lookout,stage:'watch' as const}:null;
 }
 const g=wildlifeGeometry(s);return g?{...g,day,cell:g.sign,stage:'track' as const}:null;
}
export function wildlifeQuote(place:Address,day:number,time:number,mode:WatchMode){
 const sp=speciesAt(place,day),hour=hourAt(time);
 const active=sp.active==='day'?hour>=8&&hour<17:hour>=5&&hour<9||hour>=16&&hour<21;
 return {hours:mode==='patient'?2:1,fatigue:mode==='patient'?2:0,gold:mode==='patient'?(active?10:8):(active?7:5),standing:mode==='patient'?2:1,xp:mode==='patient'?5:3,active,activeHours:(sp.active==='day'?['昼 8〜17時','Daylight 08–17','ひる 8〜17じ']:['朝 5〜9時・夕 16〜21時','Dawn 05–09 / dusk 16–21','あさ 5〜9じ・ゆう 16〜21じ']) as Text,behavior:sp.behavior};
}
export function wildlifeReport(s:Adventure,keeper:Resident){
 const r=wildlifeRecord(s);if(!r||r.observedAt===undefined||!r.mode||r.filedAt!==undefined||addressKey(r.place)!==addressKey(s.location)||keeper.role!=='keeper'||!residentsAt(s.location).some(v=>v.id===keeper.id))return null;
 return {record:r,discovery:wildlifeDiscovery(s,r),...wildlifeQuote(r.place,r.day,r.observedAt,r.mode),ready:residentRoutine(keeper,s.time).present&&!freightHere(s)&&s.hp>0&&!s.delve&&!s.regionExpedition&&s.fallenAt===null};
}
export function applyWildlife(s:Adventure,a:WildlifeAction){
 if(a.time!==s.time||s.delve||s.regionExpedition||s.hp<=0||s.fallenAt!==null||freightHere(s))return false;
 const biome=townAt(s.location).biome,day=dayAt(s.time),site=wildlifeSite(s);
 if(a.type==='wildlife-track'){
  if(!site||site.stage!=='track'||a.cell!==site.sign||hourAt(s.time)>=22)return false;
  preserveWildlife(s);
  const {sign,lookout,creature,template}=site;
  (s.fieldwork.wildlife??={})[biome]={sign,lookout,creature,template,place:{...s.location},day,through:day,trackedAt:s.time};advance(s,1);
  note(s,['魔物の痕跡を見つけた。離れた観察地点へ向かおう。','Found creature traces. Head to the distant lookout.'],'good');return true;
 }
 if(a.type==='wildlife-observe'){
  const r=wildlifeRecord(s);if(!r||!site||site.stage!=='watch'||a.cell!==site.lookout||!['brief','patient'].includes(a.mode))return false;
  const q=wildlifeQuote(r.place,r.day,s.time,a.mode);
  if(dayAt(s.time+q.hours)!==r.day||s.fatigue+q.fatigue>9)return false;
  r.observedAt=s.time;r.mode=a.mode;s.fatigue+=q.fatigue;advance(s,q.hours);
  note(s,['攻撃せずに行動を観察した。町の守り手に報告しよう。','Watched the creature without attacking. Report to the town keeper.'],'good');return true;
 }
 const keeper=residentsAt(s.location).find(v=>v.id===a.reporter&&v.role==='keeper');if(!keeper)return false;
 const report=wildlifeReport(s,keeper);if(!report?.ready||report.record.observedAt!==a.observedAt)return false;
 const r=report.record;r.filedAt=s.time;r.reporter=keeper.id;r.gold=report.gold;r.standing=report.standing;
 advance(s,1);r.through=dayAt(s.time);s.gold+=report.gold;awardExperience(s,report.xp+report.discovery.xp);preserveWildlife(s);changeStanding(s,biome,report.standing);
 note(s,['野生の魔物観察を報告した。 +'+report.gold+' G','Filed the wildlife watch report. +'+report.gold+' G'],'good');return true;
}
export function validWildlife(r:WildlifeRecord,biome:Biome,s:Adventure,validAddress:(a:Address)=>boolean){
 if(!r||!Object.hasOwn(BIOMES,biome)||!validAddress(r.place)||townAt(r.place).biome!==biome||!Number.isSafeInteger(r.day)||r.day<1||r.day>dayAt(s.time)||!Number.isSafeInteger(r.trackedAt)||dayAt(r.trackedAt)!==r.day||r.trackedAt<0||r.trackedAt+1>s.time||hourAt(r.trackedAt)>=22)return false;
 const g=wildlifeGeometry(s,r.place,r.day);if(!g||g.sign!==r.sign||g.lookout!==r.lookout||g.creature!==r.creature||g.template!==r.template)return false;
 if(r.observedAt===undefined)return r.through===r.day&&r.mode===undefined&&r.filedAt===undefined&&r.reporter===undefined&&r.gold===undefined&&r.standing===undefined;
 if(!Number.isSafeInteger(r.observedAt)||r.observedAt<r.trackedAt+1||dayAt(r.observedAt)!==r.day||!r.mode||!['brief','patient'].includes(r.mode))return false;
 const q=wildlifeQuote(r.place,r.day,r.observedAt,r.mode),finished=r.observedAt+q.hours;
 if(finished>s.time||dayAt(finished)!==r.day)return false;
 if(r.filedAt===undefined)return r.through===r.day&&r.reporter===undefined&&r.gold===undefined&&r.standing===undefined;
 const keeper=residentsAt(r.place).find(v=>v.id===r.reporter&&v.role==='keeper');
 return Number.isSafeInteger(r.filedAt)&&r.filedAt>=finished&&r.filedAt+1<=s.time&&r.through===dayAt(r.filedAt+1)&&Boolean(keeper&&residentRoutine(keeper,r.filedAt).present)&&r.gold===q.gold&&r.standing===q.standing;
}
