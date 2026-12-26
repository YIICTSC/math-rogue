// Independent FIFO paper-pair transaction oracle, no source game code.
export const fields=["phase","stage","age","tray","state","remaining","window","goal","lane","head0","head1","slot","moduleA","moduleB","op","mark","markedSlot","accepted","correct","wrong","missed","seals","integrity","loads","duplicate","late","preview","score","reason","host","completed","overflow","autoLoads","passLoads","rejectLoads","lastSlot","lastLane","lastResult","lastA","lastB","lastValid","corruption","position","capacity","count","pageCount","valid","bad","net","valid0","valid1","h0_0Id","h0_0Lane","h0_0Mark","h0_0Result","h0_0Compatible","h0_0Page","h0_0At","h0_0Goal","h0_1Id","h0_1Lane","h0_1Mark","h0_1Result","h0_1Compatible","h0_1Page","h0_1At","h0_1Goal","h0_2Id","h0_2Lane","h0_2Mark","h0_2Result","h0_2Compatible","h0_2Page","h0_2At","h0_2Goal","h0_3Id","h0_3Lane","h0_3Mark","h0_3Result","h0_3Compatible","h0_3Page","h0_3At","h0_3Goal","h0_4Id","h0_4Lane","h0_4Mark","h0_4Result","h0_4Compatible","h0_4Page","h0_4At","h0_4Goal","h0_5Id","h0_5Lane","h0_5Mark","h0_5Result","h0_5Compatible","h0_5Page","h0_5At","h0_5Goal","h1_0Id","h1_0Lane","h1_0Mark","h1_0Result","h1_0Compatible","h1_0Page","h1_0At","h1_0Goal","h1_1Id","h1_1Lane","h1_1Mark","h1_1Result","h1_1Compatible","h1_1Page","h1_1At","h1_1Goal","h1_2Id","h1_2Lane","h1_2Mark","h1_2Result","h1_2Compatible","h1_2Page","h1_2At","h1_2Goal","h1_3Id","h1_3Lane","h1_3Mark","h1_3Result","h1_3Compatible","h1_3Page","h1_3At","h1_3Goal","h1_4Id","h1_4Lane","h1_4Mark","h1_4Result","h1_4Compatible","h1_4Page","h1_4At","h1_4Goal","h1_5Id","h1_5Lane","h1_5Mark","h1_5Result","h1_5Compatible","h1_5Page","h1_5At","h1_5Goal","p0_0Id","p0_0A","p0_0B","p0_0Valid","p0_0Kind","p0_1Id","p0_1A","p0_1B","p0_1Valid","p0_1Kind","p0_2Id","p0_2A","p0_2B","p0_2Valid","p0_2Kind","p0_3Id","p0_3A","p0_3B","p0_3Valid","p0_3Kind","p1_0Id","p1_0A","p1_0B","p1_0Valid","p1_0Kind","p1_1Id","p1_1A","p1_1B","p1_1Valid","p1_1Kind","p1_2Id","p1_2A","p1_2B","p1_2Valid","p1_2Kind","p1_3Id","p1_3A","p1_3B","p1_3Valid","p1_3Kind"];
const configs=[
 [6,52,7,4,3,5,[0,1,1,0,0,1]],[6,50,7,4,3,5,[1,0,0,1,1,0]],
 [6,48,7,4,3,5,[0,0,1,1,0,1]],[6,46,7,4,3,5,[1,1,0,0,1,0]],
 [6,44,6,4,3,5,[0,1,0,1,1,0]],[6,42,6,4,3,5,[1,0,1,0,0,1]],
 [6,40,6,4,3,5,[0,1,1,0,1,0]],[6,38,5,4,3,5,[1,0,0,1,0,1]],
 [4,52,8,3,2,3,[0,1,1,0,0,1]]
];
export function module(stage,id){
 if(stage<0||stage>8||id<0||id>=configs[stage][0])return [-1,-1,-1,-1,-1];
 const a=(stage*3+id*2)%8+1,b0=(stage*5+id*3+3)%8+1,b=a===b0?b0%8+1:b0;
 const order=(id+stage)%2===0?[Math.min(a,b),Math.max(a,b)]:[Math.max(a,b),Math.min(a,b)],op=(id+Math.floor(stage/2))%2;
 const input=op?[order[1],order[0]]:order;return [...input,op,...order];
}
const emptyLog=()=>[-1,-1,0,0,0,-1,0,0],emptyPage=()=>[-1,0,0,0,0];
export class DeskReference{
 constructor(){this.begin(0,0,1);}
 begin(lev,short,host){
  this.short=!!short;const stage=short?8:Math.max(0,Math.min(7,lev)),[count,window,gap,capacity,need,net,lanes]=configs[stage];
  this.cfg={count,window,gap,capacity,need,net,lanes};this.s=Object.fromEntries(fields.slice(0,51).map(k=>[k,0]));
  Object.assign(this.s,{stage,host:+!!host,window,count,capacity,seals:4,integrity:3,markedSlot:-1,lastSlot:-1,lastLane:-1});
  this.logs=Array.from({length:2},()=>Array.from({length:6},emptyLog));
  this.pages=Array.from({length:2},()=>Array.from({length:4},emptyPage));this.nets=[0,0];this.beginTray(0);
 }
 beginTray(tray){Object.assign(this.s,{tray,head0:0,head1:0,position:0,goal:+((this.s.stage+tray)%2===0)});this.startSeals=this.s.seals;this.select();}
 select(){
  const s=this.s,lane=this.cfg.lanes[s.position]^(s.tray&1),slot=lane+2*s['head'+lane],[a,b,op]=module(s.stage,slot);
  Object.assign(s,{lane,slot,moduleA:a,moduleB:b,op,window:this.cfg.window+(s.position===0?8:0),remaining:this.cfg.window+(s.position===0?8:0),mark:0,markedSlot:-1,state:0});
 }
 counts(t){const written=this.pages[t].filter(p=>p[0]>=0),valid=written.filter(p=>p[3]===1).length;return {written:written.length,valid,bad:written.length-valid};}
 observe(){
  const s=this.s,c=this.counts(s.tray);Object.assign(s,{pageCount:c.written,valid:c.valid,bad:c.bad,net:this.nets[s.tray],valid0:this.counts(0).valid,valid1:this.counts(1).valid});return s;
 }
 write(id,a,b,good,kind){
  const s=this.s,c=this.counts(s.tray);let ix=c.written;
  if(ix>=this.cfg.capacity){s.overflow++;if(kind<3)return -1;ix=c.written-1;}
  this.pages[s.tray][ix]=[id,a,b,+!!good,kind];return ix;
 }
 load(){
  const s=this.s,actual=s.op?[s.moduleB,s.moduleA]:[s.moduleA,s.moduleB],compatible=s.goal?actual[0]<actual[1]:actual[0]>actual[1],want=compatible?1:-1;
  let result,index=-1;
  if(s.mark===0){s.missed++;s.seals--;s.autoLoads++;result=3;index=this.write(s.slot,...actual,compatible,2);}
  else if(s.mark===want){
   s.correct++;s.seals+=2;
   if(s.mark>0){s.passLoads++;result=1;index=this.write(s.slot,...actual,true,1);}else{s.rejectLoads++;result=2;}
  }else{
   s.wrong++;s.integrity--;s.corruption++;
   if(s.mark>0){s.passLoads++;result=4;index=this.write(s.slot,...actual,false,3);}else{s.rejectLoads++;result=5;index=this.write(s.slot,0,0,false,4);}
  }
  this.logs[s.tray][s.position]=[s.slot,s.lane,s.mark,result,+compatible,index,s.age,s.goal];
  Object.assign(s,{lastSlot:s.slot,lastLane:s.lane,lastResult:result,lastA:actual[0],lastB:actual[1],lastValid:+compatible});
  s.loads++;s['head'+s.lane]++;s.position++;this.nets[s.tray]=s.seals-this.startSeals;
  Object.assign(s,{mark:0,markedSlot:-1,slot:-1,lane:-1,moduleA:-1,moduleB:-1,op:-1});const count=this.counts(s.tray);
  if(s.integrity<=0){Object.assign(s,{phase:2,reason:1,state:3,remaining:0});}
  else if(s.position===this.cfg.count){
   if(count.valid<this.cfg.need||count.bad>1||this.nets[s.tray]<this.cfg.net)Object.assign(s,{phase:2,reason:2,state:3,remaining:0});
   else{s.completed++;if(s.tray===0)Object.assign(s,{state:2,remaining:0});else Object.assign(s,{phase:1,state:3,remaining:0,score:20*s.seals+30*s.integrity+10*(this.counts(0).valid+this.counts(1).valid)});}
  }else Object.assign(s,{state:1,remaining:this.cfg.gap});
 }
 tick(held=0,edge=0){
  const s=this.s;if(s.phase||edge===64)return;
  s.age++;if(edge&32)s.preview=1-s.preview;
  const c=edge&12,choice=c===4?1:c===8?-1:0;
  if(s.state===2){if(choice)s.late++;if(edge&16)this.beginTray(1);}
  else if(s.state===1){if(choice)s.late++;if(--s.remaining<=0)this.select();}
  else if(s.state===0){
   if(choice){if(!s.mark){s.mark=choice;s.markedSlot=s.slot;s.accepted++;}else s.duplicate++;}
   if(--s.remaining<=0)this.load();
  }
  if(!s.phase&&this.short&&!s.host&&s.age>=1200)Object.assign(s,{phase:2,reason:3,state:3});
  this.observe();
 }
 values(){const s=this.observe();return [...fields.slice(0,51).map(k=>s[k]),...this.logs.flat(2),...this.pages.flat(2)];}
 // Build an oracle from a rendered observation for the actual browser fixture.
 restore(observed){
  this.begin(observed.stage,+(observed.stage===8),observed.host);
  for(const k of fields.slice(0,51))this.s[k]=observed[k];
  this.logs=Array.from({length:2},(_,t)=>Array.from({length:6},(_,i)=>['Id','Lane','Mark','Result','Compatible','Page','At','Goal'].map(k=>observed['h'+t+'_'+i+k])));
  this.pages=Array.from({length:2},(_,t)=>Array.from({length:4},(_,i)=>['Id','A','B','Valid','Kind'].map(k=>observed['p'+t+'_'+i+k])));
  this.nets=this.logs.map(a=>a.reduce((sum,l)=>sum+(l[3]===1||l[3]===2?2:l[3]===3?-1:0),0));
  this.startSeals=this.s.seals-this.nets[this.s.tray];
 }
}
