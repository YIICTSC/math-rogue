// Independent, executable specification for the authored synthetic card puzzle.
export const glimmerFields=["phase","age","trial","stage","variant","count","goal","seals","records","mask","score","row","symbol","clue","cycle","kind","seenrow","seenmark","epoch","pending","pendingrow","pendingmark","pendingid","accepted","resolved","misses","duplicates","blocked","waits","prev","outcome","notice","reason","period","row0","row1","row2","row3","mark0","mark1","mark2","mark3"];
export function initialGlimmer(trial,stage,variant){
 const s=Object.fromEntries(glimmerFields.map(k=>[k,0]));Object.assign(s,{trial:+!!trial,stage:stage%8,variant:variant%8,pendingrow:-1,pendingmark:-1,pendingid:-1});
 const count=trial?2:stage<4?3:4;
 s.count=s.goal=count;s.seals=trial?3:4;s.period=260+12*((stage+variant)%3);
 const spread=(stage+variant)%2===0?3:2, rowOrder=(stage%2===variant%2)?[0,3,2,1]:[0,1,2,3];
 for(let i=0;i<4;i++){s['row'+i]=i<count?(stage+variant+rowOrder[i])%4:-1;s['mark'+i]=i<count?(2*stage+variant+3*Number(!!trial)+spread*i)%5:-1;}
 return s;
}
export const snapshot=s=>glimmerFields.map(k=>s[k]);
const live=(s,i)=>i>=0&&i<s.count&&!(s.mask&(2**i));
function newClue(s,from){
 const ids=Array.from({length:s.count},(_,i)=>i).filter(i=>live(s,i));
 s.clue=ids.find(i=>i>from)??ids[0]??-1;s.cycle=0;s.kind=0;
}
function clock(s){
 if(!live(s,s.clue)){newClue(s,s.clue);return;}
 s.cycle++;
 if(s.cycle===s.period){newClue(s,s.clue);return;}
 s.kind=s.cycle>=18&&s.cycle<=107?1:s.cycle>=130&&s.cycle<=225?2:0;
 if(s.kind===1)s.seenrow|=2**s.clue;
 if(s.kind===2)s.seenmark|=2**s.clue;
}
function finalize(s){
 const id=s.pendingid;s.resolved++;s.pendingid=s.pendingrow=s.pendingmark=-1;s.notice=95;
 if(live(s,id)){
  s.mask|=2**id;s.records++;s.score+=100+20*s.seals+(s.trial?0:7*s.stage);s.outcome=1;
  if(s.records===s.goal){s.phase=1;s.kind=0;return;}
 }else{
  s.misses++;s.seals--;s.epoch++;s.outcome=2;s.seenrow=s.seenmark=0;
  const delta=s.epoch%2?1:3;
  for(let i=0;i<s.count;i++)if(live(s,i))s['row'+i]=(s['row'+i]+delta)%4;
  if(s.seals===0){s.phase=2;s.reason=1;s.kind=0;return;}
 }
 newClue(s,s.clue);
}
export function advanceGlimmer(before,input,cut=0){
 const s={...before};if(s.phase)return s;
 if(cut){s.phase=3;s.reason=cut===1?2:3;s.kind=0;return s;}
 s.age++;const rising=input&~s.prev;s.prev=input;s.notice=Math.max(0,s.notice-1);
 if(s.pending>0){if(rising&16)s.blocked++;s.pending--;if(s.pending===0)finalize(s);else clock(s);return s;}
 const horizontal=(rising&1)?-1:(rising&2)?1:0,vertical=(rising&4)?-1:(rising&8)?1:0;
 s.symbol=(s.symbol+5+horizontal)%5;s.row=(s.row+4+vertical)%4;
 if(rising&32)s.waits++;
 if(rising&16){
  const matching=Array.from({length:s.count},(_,i)=>i).find(i=>s['mark'+i]===s.symbol);
  if(matching!==undefined&&!live(s,matching)){s.duplicates++;s.outcome=3;s.notice=72;}
  else{
   const eligible=matching!==undefined&&s['row'+matching]===s.row&&(s.seenrow&(2**matching))&&(s.seenmark&(2**matching));
   Object.assign(s,{pending:30,pendingrow:s.row,pendingmark:s.symbol,pendingid:eligible?matching:-1,accepted:s.accepted+1,outcome:0,notice:0});
  }
 }
 clock(s);return s;
}
export const actualClue=s=>({id:s.clue,epoch:s.epoch,row:s.kind===1?s['row'+s.clue]:-1,mark:s.kind===2?s['mark'+s.clue]:-1});
export function planSurvey(trial,stage,variant,{late=0,wrongFirst=false,duplicate=false}={}){
 let s=initialGlimmer(trial,stage,variant),seq=[];
 const send=(mask,n=1)=>{for(let i=0;i<n&&!s.phase;i++){s=advanceGlimmer(s,mask);seq.push(mask);}};
 const tap=k=>{send(k);send(0);};
 const choose=(row,mark)=>{while(s.row!==row)tap(8);while(s.symbol!==mark)tap(2);};
 const observe=()=>{const seen=new Map();for(let i=0;i<2000&&!s.phase;i++){
  const cue=actualClue(s);if(cue.id>=0){const o=seen.get(cue.id)??{row:-1,mark:-1};if(cue.row>=0)o.row=cue.row;if(cue.mark>=0)o.mark=cue.mark;seen.set(cue.id,o);if(o.row>=0&&o.mark>=0)return o;}
  send(0);
 }throw Error('No complete actual pair of clues');};
 send(0,late);
 if(wrongFirst){const p=observe();choose((p.row+1)%4,p.mark);tap(16);send(0,32);}
 while(!s.phase){const p=observe();choose(p.row,p.mark);tap(16);send(0,32);
  if(duplicate&&!s.phase){choose(p.row,p.mark);const before=s.records;tap(16);if(s.records!==before||!s.duplicates)throw Error('Duplicate recorded');}
 }
 const commands=[];for(const mask of seq){const prev=commands.at(-1);if(prev?.[0]===mask)prev[1]++;else commands.push([mask,1]);}
 return {state:s,commands};
}
