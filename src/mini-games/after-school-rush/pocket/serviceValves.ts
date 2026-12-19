import type {Entry} from '../catalog';
import {loc as L,piece,type Clock,type Local,type Mechanic,type State,type Original} from '../originals/model.ts';

const FLOW=0, CLOG=1, RINSE=2, READY=3;
const CURSOR=0,PULSE=1,TANK=2,REPAIRS=3;
const startAt=(id:number)=>4+3*id;
const names=['A','B','C'] as const;
type Failure=readonly [milliseconds:number,valve:0|1|2];
type Shift={title:Local;summary:Local;seconds:number;pulse:number;rinse:number;capacity:number;fails:readonly Failure[]};
const shifts:readonly Shift[]=[
 {title:L('ひとしずくの合図','First Drop','ひとしずくの あいず'),summary:L('詰まったAをすすぎ、開け直して最初の花に水を。','Rinse clogged valve A, then reopen it for the first flower.','つまった Aを すすいで、もういちど あける。'),seconds:20,pulse:1100,rinse:700,capacity:3,fails:[[1000,0]]},
 {title:L('三本の花壇','Three Flower Beds','さんぼんの かだん'),summary:L('C→A→Bを順に手入れ。2本流れていれば予備水は減らない。','Service C, A and B. Two flowing lines protect the reserve.','C、A、Bを ていれ。2ほん ながれると みずは へらない。'),seconds:29,pulse:930,rinse:680,capacity:3,fails:[[1100,2],[6200,0],[11100,1]]},
 {title:L('短い当番','The Short Shift','みじかい とうばん'),summary:L('ラッシュで見た3本を復旧。準備できたバルブから回そう。','Restore the three Rush lines; reopen valves as soon as they are ready.','ラッシュの 3ほんを なおす。じゅんびが できたら あける。'),seconds:25,pulse:900,rinse:530,capacity:2,fails:[[800,0],[3100,1],[5400,2]]},
 {title:L('同時に詰まった！','Double Blockage','どうじに つまった！'),summary:L('AとCが同時に詰まる。先に開けられる方を急いで戻す。','A and C fail together. Reopen whichever finishes first.','Aと Cが つまる。はやく じゅんびが おわった ほうを あける。'),seconds:32,pulse:1020,rinse:790,capacity:4,fails:[[1200,0],[1200,2],[7900,1],[12400,0]]},
 {title:L('残った汚れ','A Second Rinse','のこった よごれ'),summary:L('同じ水路に汚れが重なる。汚れの数だけすすぎと開け直しが必要。','Deposits can stack. Each clog needs its own rinse and reopen.','おなじ すいろに よごれが たまる。かずだけ すすぐ。'),seconds:43,pulse:930,rinse:920,capacity:4,fails:[[1250,1],[1520,1],[4000,2],[8400,0],[12900,2],[13250,0]]},
 {title:L('温室の長い夕方','Greenhouse Finale','おんしつの ながい ゆうがた'),summary:L('重なる汚れと同時故障。予備タンクを保って全7件を片づける。','Manage double failures and deposits. Keep water in reserve through all seven repairs.','どうじの こしょうと よごれ。みずを のこし、7けん すべて なおす。'),seconds:50,pulse:950,rinse:1040,capacity:5,fails:[[1200,0],[1200,1],[1550,0],[6100,2],[9500,1],[9500,2],[14600,0]]},
];
function createShift(shift:Shift){
 if(shift.capacity<1||shift.pulse<=0||shift.rinse<=0||shift.fails.some((f,i)=>f[0]<0||f[0]>=shift.seconds*1000||i>0&&f[0]<shift.fails[i-1][0]))
  throw Error('Valve shift must have a positive reserve and a chronologically timed schedule.');
 const initial:State=[0,shift.pulse,shift.capacity,0,...Array.from({length:9},()=>0)];
 const flowing=(s:State)=>names.filter((_,id)=>s[startAt(id)]===FLOW).length;
 const result=(s:State)=>s[TANK]===0?'mistake' as const:s[REPAIRS]===shift.fails.length?'clear' as const:undefined;
 function sync(s:State,until:number):State|undefined{
  if(result(s)||!Number.isFinite(until))return;
  let out:number[]|undefined;
  for(;;){
   const view=out??s;
   const ready=Math.min(...names.map((_,id)=>view[startAt(id)]===RINSE?view[startAt(id)+1]:Infinity));
   const clog=shift.fails[view[CURSOR]]?.[0]??Infinity, due=Math.min(view[PULSE],ready,clog);
   if(due>until)break;
   const next=out??=[...s];
   // Tie order is deliberate: new deposits arrive, rinses become ready, then pressure is measured.
   while(shift.fails[next[CURSOR]]?.[0]===due){
    const i=startAt(shift.fails[next[CURSOR]][1]); next[CURSOR]++;
    next[i+2]++;
    if(next[i]===FLOW)next[i]=CLOG;
   }
   for(const [id] of names.entries()){
    const i=startAt(id);
    if(next[i]===RINSE&&next[i+1]<=due){next[i]=READY;next[i+1]=0;}
   }
   if(next[PULSE]===due){
    next[PULSE]+=shift.pulse;
    const good=flowing(next);
    next[TANK]=Math.max(0,Math.min(shift.capacity,next[TANK]+(good<2?-1:good===3?1:0)));
   }
   if(result(next))break;
  }
  return out;
 }
 const tag=(phase:number,name:string,mud:number)=>{
  if(phase===FLOW)return L(name+' 流水',name+' FLOW',name+' ながれる');
  if(phase===CLOG)return L(name+' すすぐ×'+mud,name+' RINSE ×'+mud,name+' すすぐ×'+mud);
  if(phase===RINSE)return L(name+' すすぎ中',name+' RINSING',name+' すすぎちゅう');
  return L(name+' 開ける',name+' REOPEN',name+' あける');
 };
 const mechanic:Mechanic={
  layout:'grid',direct:true,initial,
  display(s){
   const water=flowing(s);
   return {
    note:shift.summary,meter:s[REPAIRS]/shift.fails.length,
    props:[piece(L('流水 '+water+'/3','Flow '+water+'/3','ながれる '+water+'/3'),water>=2?'good':'warn'),
      piece(L('予備水 '+s[TANK]+'/'+shift.capacity,'Reserve '+s[TANK]+'/'+shift.capacity,'よびみず '+s[TANK]+'/'+shift.capacity),s[TANK]<2?'warn':'cool')],
    buttons:names.map((name,id)=>{
     const i=startAt(id),phase=s[i];
     return piece(tag(phase,name,s[i+2]),phase===FLOW?'cool':phase===CLOG?'warn':phase===RINSE?'muted':'good',phase===FLOW||phase===RINSE);
    }),
   };
  },
  tick:(s,c)=>sync(s,c.now),
  tap(s,id,c:Clock){
   if(id<0||id>2||!Number.isInteger(id))return;
   const live=sync(s,c.now)??s;
   if(result(live))return live===s?undefined:live;
   const i=startAt(id),phase=live[i];
   if(phase!==CLOG&&phase!==READY)return live===s?undefined:live;
   const out=[...live];
   if(phase===CLOG){
    out[i]=RINSE;out[i+1]=c.now+shift.rinse;
   }else{
    out[i+2]--;out[i]=out[i+2]>0?CLOG:FLOW;out[i+1]=0;out[REPAIRS]++;
   }
   return out;
  },
  result,
 };
 const hint=(s:State)=>{
  const staged=names.map((_,id)=>s[startAt(id)]);
  const ready=staged.indexOf(READY), clogged=staged.indexOf(CLOG);
  if(ready>=0)return {index:ready,text:L(names[ready]+'を開いて流水を戻す。','Reopen '+names[ready]+' and restore flow.',names[ready]+'を あけて みずを ながす。')};
  if(clogged>=0)return {index:clogged,text:L(names[clogged]+'を押してすすぐ。','Rinse '+names[clogged]+'.',names[clogged]+'を おして すすぐ。')};
  return {text:L('すすぎが終わるか、次の汚れが来るまで待つ。','Wait for a rinse to finish or for the next blockage.','すすぎが おわるか、つぎの よごれまで まつ。')};
 };
 return {mechanic,hint};
}

const makeRush=createShift({...shifts[2],seconds:10,
 summary:L('「すすぐ」→「開ける」を3回。','Read the labels: rinse and reopen three valves.','「すすぐ」から「あける」を 3かい。')});
export const valveRush:Original={
 id:'greenhouse-valve-shift',title:L('三しずく当番','Three-Drop Shift','みしずく とうばん'),
 cue:L('詰まった3本をすすいで開け直し、花壇に水を！','Rinse and reopen the three valves to water the beds!','つまった 3ほんを すすぎ、もういちど あけよう！'),
 genre:'simulation',icon:'slime',seconds:10,mechanic:makeRush.mechanic,
};

export const VALVE_CAMPAIGN=shifts.map(shift=>{
 const {mechanic,hint}=createShift(shift);
 return {title:shift.title,summary:shift.summary,seed:0,hint,
  configure:(base:Entry):Entry=>({...base,game:{...base.game,seconds:shift.seconds,mechanic,
   cue:L('詰まった水路を直して、花壇に水を！','Repair the clogged lines to water the flower beds!','つまった すいろを なおして、かだんに みずを！')}})};
});

