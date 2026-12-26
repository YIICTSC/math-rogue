/* Independent executable rules oracle. Its state is intentionally not derived
 * from native code or observations; all transitions and tables authored here. */
export const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const L=1,R=2,U=4,D=8,A=16,B=32;
export const fullSeeds=[3,0,0,0,0,0,0,1];
export const fields='phase reason stage variant region regions choice chosen supplies rank count mark0 mark1 mark2 provisional banked extensions canrisk rerolls erased attempts score records paths age accepted qualified crossings growth gain riskvalue lastsupply rolls spent losses target exitcost target0 entry0 gain0 study0 target1 entry1 gain1 study1'.split(' ');
const rows=[
 [4,[[[2,0,2,1],[3,1,1,2],1],[[3,0,1,1],[5,1,1,1],1],[[4,0,2,1],[6,1,0,1],2]]],
 [3,[[[2,0,2,1],[3,1,0,2],1],[[4,0,1,1],[5,0,1,1],2],[[3,0,2,1],[7,1,1,1],1]]],
 [4,[[[1,0,1,1],[3,1,2,2],1],[[4,0,1,1],[5,1,0,1],1],[[3,0,1,1],[6,1,1,1],2],[[5,0,2,1],[7,1,0,1],1]]],
 [5,[[[2,0,1,1],[3,2,1,2],1],[[3,0,2,1],[5,1,0,1],2],[[5,0,1,1],[6,0,2,1],1],[[4,0,2,1],[7,1,1,1],2]]],
 [3,[[[1,0,2,1],[3,0,0,2],1],[[3,0,2,1],[5,1,1,1],2],[[4,0,2,1],[6,0,1,1],1],[[5,0,2,1],[7,2,0,1],1]]],
 [5,[[[2,0,2,1],[3,1,0,2],2],[[3,0,1,1],[5,1,2,1],1],[[4,0,2,1],[6,2,1,1],1],[[3,0,1,1],[7,1,1,1],2],[[5,0,2,1],[7,1,0,1],1]]],
 [4,[[[2,0,2,1],[3,1,2,2],1],[[4,0,2,1],[6,1,0,1],2],[[3,0,1,1],[5,1,2,1],1],[[5,0,2,1],[7,2,1,1],2],[[4,0,2,1],[7,1,0,1],1]]],
 [5,[[[2,0,1,1],[3,1,1,2],1],[[4,0,2,1],[5,2,1,1],1],[[5,0,1,1],[7,0,2,1],2],[[4,0,2,1],[6,1,0,1],1],[[5,0,2,1],[8,1,2,1],2]]],
 [4,[[[2,0,2,1],[2,1,1,2],1],[[3,0,1,1],[5,1,1,1],2]]],
];
const row=s=>rows[s.stage][1][Math.min(s.region,s.regions-1)];
const source=s=>row(s)[s.chosen===1?1:0];
function reset(s){Object.assign(s,{count:0,mark0:-1,mark1:-1,mark2:-1,provisional:0,extensions:0,bright:false,riskvalue:-1});}
export function begin(stage,short,variant,timed=false){
 stage=short?8:Math.min(7,Math.max(0,stage)); variant&=7;
 let s=Object.fromEntries(fields.map(f=>[f,0]));Object.assign(s,{stage,variant,timed:!!timed&&!!short,regions:rows[stage][1].length,chosen:-1,supplies:rows[stage][0],lastsupply:rows[stage][0],rank:1,rng:(0x91c28b3d^Math.imul(stage+13,0x85ebca6b)^Math.imul(variant+1,0x9e3779b9))>>>0});if(!s.rng)s.rng=1;reset(s);return s;
}
function roll(s){let v=s.rng;v^=v<<13;v^=v>>>17;v^=v<<5;s.rng=v>>>0||0x7351d549;return [0,1,1,2,2,3][s.rng%6];}
function report(s,erased=false){s.phase=3;if(erased)s.erased++;}
function failure(s,reason){s.phase=6;s.reason=reason;s.losses++;}
function measurement(s){reset(s);s.count=s.rank;s.rolls++;s.attempts++;
 for(let i=0;i<s.count;i++){const m=roll(s);s['mark'+i]=m;s.provisional+=m;if(m===3)s.bright=true;}
 s.phase=s.provisional===0?3:2;
}
export function act(s,k){
 if(s.phase>=5)return false;
 const accept=()=>{s.accepted++;return true;};
 const currency=(cost)=>{s.supplies-=cost;s.spent+=cost;};
 if(s.phase===0){
  if([L,R,U,D].includes(k)){let c=+(k===R||k===D);if(c===s.choice)return false;s.choice=c;return true;}
  if(k!==A)return false;s.chosen=s.choice;s.paths|=s.chosen<<s.region;s.qualified=1;
  const [goal,entry]=source(s);void goal;
  if(s.supplies<entry)failure(s,1);else{currency(entry);s.phase=1;}return accept();
 }
 if(s.phase===1){if(k!==A)return false;measurement(s);return accept();}
 if(s.phase===2){
  if(k===B){
   const [goal,,award,study]=source(s);
   if(s.provisional<goal)report(s);else {
    s.banked=s.provisional;s.records++;s.gain=award;s.lastsupply=s.supplies;s.supplies=Math.min(9,s.supplies+award);
    const next=Math.min(3,s.rank+study);s.growth+=next-s.rank;s.rank=next;
    s.score+=12*s.banked+(s.chosen?27:9)+study*6;s.phase=4;
   }return accept();
  }
  if(k!==A||!s.bright||s.extensions>=2)return false;
  s.extensions++;s.rerolls++;const value=roll(s);s.riskvalue=value;s.bright=value===3;
  if(value===0){s.provisional=0;report(s,true);}else s.provisional+=value;
  return accept();
 }
 if(s.phase===3){
  if(k===B){failure(s,4);return accept();}
  if(k!==A)return false;if(s.supplies===0)failure(s,3);else{currency(1);measurement(s);}return accept();
 }
 if(s.phase===4){
  if(k!==A)return false;const cost=row(s)[2];
  if(s.supplies<cost){failure(s,2);return accept();}
  s.lastsupply=s.supplies;currency(cost);s.crossings++;s.region++;
  if(s.region===s.regions){if(s.supplies===0)failure(s,2);else{s.score+=17*s.supplies;s.phase=5;}return accept();}
  s.phase=0;s.chosen=-1;s.choice=0;reset(s);return accept();
 }
 return false;
}
export function tick(s){if(s.phase>=5)return s.phase;s.age=Math.min(1000000,s.age+1);if(s.timed&&s.age>=460)failure(s,5);return s.phase;}
export function vector(s){
 const [a,b,c]=row(s);const [target]=source(s);
 return fields.map(f=>{
  if(f==='canrisk')return +(s.bright&&s.extensions<2&&s.phase===2);
  if(f==='target')return target;if(f==='exitcost')return c;
  let m=f.match(/^(target|entry|gain|study)([01])$/);if(m)return [a,b][+m[2]][['target','entry','gain','study'].indexOf(m[1])];
  return Number(s[f]);
 });
}
export function stateVector(s){return Object.fromEntries(fields.map((f,i)=>[f,vector(s)[i]]));}
export function plan(stage,short,variant,wanted,require={}){
 const start=begin(stage,short,variant);
 // Breadth-first search with pruning. Every planned action is an ordinary accepted
 // rising edge, no direct state injection. Search is test-only, not bundled UI.
 const queue=[{s:start,moves:[]}],seen=new Set();
 for(let cursor=0;cursor<queue.length&&cursor<140000;cursor++){
  const {s,moves}=queue[cursor];
  if(s.phase===wanted&&Object.entries(require).every(([k,v])=>typeof v==='function'?v(s[k],s):s[k]===v))return {moves,state:s};
  if(s.phase>=5||moves.length>100)continue;
  const input=s.phase===0?[L,R,A]:s.phase===1||s.phase===4?[A]:[B,A];
  for(let k of input){
   let copy={...s};if(!act(copy,k))continue;
   const key=[copy.phase,copy.region,copy.choice,copy.chosen,copy.supplies,copy.rank,copy.count,copy.provisional,copy.extensions,copy.bright,copy.rng,copy.paths,copy.erased,copy.rerolls,copy.records,copy.reason,copy.growth].join('/');
   if(seen.has(key))continue;seen.add(key);queue.push({s:copy,moves:[...moves,k]});
  }
 }
 throw new Error('no route '+stage+'/'+short+'/'+variant+' phase '+wanted+' after '+seen.size+' states');
}
