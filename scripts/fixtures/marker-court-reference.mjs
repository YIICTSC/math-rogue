/** Independent model: triples/adjacency via coordinates and sets, no WASM state injection. */
import {openings} from './marker-court-openings.mjs';
export const triples=[...Array.from({length:3},(_,y)=>[0,3].map(x=>[0,1,2].map(k=>y*6+x+k))).flat(),...Array.from({length:6},(_,x)=>[x,x+6,x+12])];
const nodes=Array.from({length:18},(_,i)=>i);
export const graph=nodes.map(i=>nodes.filter(j=>{const [x,y]=[i%6,Math.floor(i/6)], [a,b]=[j%6,Math.floor(j/6)];return Math.abs(x-a)+Math.abs(y-b)===1&&(x===a||Math.floor(x/3)===Math.floor(a/3)||y===1);}));
const mask=set=>[...set].reduce((k,v)=>k+2**v,0);
export class CourtReference {
 constructor(stage=0,short=false,untimed=true){
  this.b=Array(18).fill(0);this.reserve=[6,6];this.turn=0;this.pending=false;this.phase=0;this.reason=0;this.selected=-1;this.cursor=0;this.stage=short?8:stage;this.short=short;this.untimed=untimed;
  this.age=0;this.played=0;this.moved=0;this.flew=0;this.retired=[0,0];this.placements=[0,0];this.turns=0;this.quiet=0;this.lastLines=0;this.own=[-1,-1,-1];this.cpuLast=[-1,-1,-1];this.dual=0;this.log=[];this.history=[];
  for(const [f,d,r] of openings[this.stage]){if(!this.options(this.turn).some(x=>x[0]===f&&x[1]===d))throw Error('illegal opening motion');this.motion(f,d);if(this.pending){if(!this.retirable(this.turn^1).includes(r))throw Error('illegal opening retirement');this.retire(r);}else if(r!==-1)throw Error('unexpected retirement');}
  if(this.phase||this.turn||this.pending)throw Error('not playable opening');
  this.played=this.moved=this.flew=this.dual=this.lastLines=0;this.own=this.cpuLast=[-1,-1,-1];this.cursor=0;
 }
 mark(t){return nodes.filter(x=>this.b[x]===t+1);}
 mills(t){return new Set(triples.flatMap((line,i)=>line.every(x=>this.b[x]===t+1)?[i]:[]));}
 protected(t){return new Set([...this.mills(t)].flatMap(i=>triples[i]));}
 retirable(t){const all=this.mark(t),p=this.protected(t),u=all.filter(x=>!p.has(x));return u.length?u:all;}
 options(t){const free=nodes.filter(x=>this.b[x]===0);if(this.reserve[t])return free.map(d=>[-1,d]);const own=this.mark(t);return own.flatMap(f=>free.filter(d=>own.length===3||graph[f].includes(d)).map(d=>[f,d]));}
 finish(winner,reason){this.phase=winner===0?1:winner===1?2:3;this.reason=reason;this.pending=false;this.selected=-1;}
 endTurn(){this.pending=false;this.selected=-1;this.turn=1-this.turn;this.turns++;
  if(this.reserve.every(x=>x===0)&&this.mark(this.turn).length<3)return this.finish(this.turn^1,1);
  if(!this.options(this.turn).length)return this.finish(this.turn^1,2);
  const k=this.b.join('')+'/'+this.turn;
  if(this.history.filter(x=>x===k).length>=2)return this.finish(2,3);
  this.history.push(k);
  if(this.quiet>=42||this.turns>=130)this.finish(2,4);
 }
 motion(f,d){const t=this.turn,prior=this.mills(t),fly=f>=0&&this.mark(t).length===3&&!graph[f].includes(d);this.quiet++;
  if(f>=0){this.b[f]=0;if(!t){this.moved++;this.flew+=Number(fly);}}
  else{this.reserve[t]--;this.placements[t]++;this.quiet=0;this.history=[];}
  this.b[d]=t+1;this.selected=-1;const fresh=[...this.mills(t)].filter(x=>!prior.has(x));
  if(!t){this.played++;this.lastLines=fresh.length;this.dual+=Number(fresh.length>1);this.own=[f,d,-1];}else this.cpuLast=[f,d,-1];
  this.pending=fresh.length>0&&this.mark(t^1).length>0;if(!this.pending)this.endTurn();
 }
 retire(x){const t=this.turn;this.b[x]=0;this.retired[t]++;this.quiet=0;this.history=[];if(!t)this.own=[...this.own.slice(0,2),x];else this.cpuLast=[...this.cpuLast.slice(0,2),x];this.endTurn();}
 weight(t,[f,d]){const old=this.b,prior=this.mills(t);this.b=old.map((v,n)=>n===f?0:n===d?t+1:v);
  let score=100*[...this.mills(t)].filter(m=>!prior.has(m)).length+graph[d].length;
  for(const line of triples){const v=line.map(x=>this.b[x]);if(v.includes(0)&&v.filter(x=>x===t+1).length===2)score+=9;if(v.includes(0)&&v.filter(x=>x===2-t).length===2)score-=11;}
  this.b=old;return score;
 }
 cpu(){if(this.turn!==1||this.phase||this.pending)return;const opts=this.options(1),best=opts.map(a=>[a,this.weight(1,a)]).sort((a,b)=>b[1]-a[1])[0];if(!best){this.finish(0,2);return;}this.motion(...best[0]);if(this.pending){const targets=this.retirable(0).map(x=>[x,graph[x].length+12*triples.filter(l=>l.includes(x)&&l.map(i=>this.b[i]).filter(v=>v===1).length===2&&l.some(i=>this.b[i]===0)).length]);targets.sort((a,b)=>b[1]-a[1]);this.retire(targets[0][0]);}}
 record(n){if(this.log.length>=320)this.finish(2,4);else this.log.push(n);}
 click(n){if(this.phase||this.turn||n< -1||n>=18)return 0;if(n===-1){if(!this.pending&&this.selected>=0){this.selected=-1;return 1;}return 0;}
  this.cursor=n;if(this.pending){if(!this.retirable(1).includes(n))return 0;this.retire(n);this.record(n);if(!this.phase)this.cpu();return 1;}
  if(this.reserve[0]){if(!this.options(0).some(a=>a[1]===n))return 0;this.motion(-1,n);}
  else if(this.b[n]===1){if(this.selected===n)return 0;this.selected=n;return 1;}
  else{if(!this.options(0).some(a=>a[0]===this.selected&&a[1]===n))return 0;const f=this.selected;this.motion(f,n);this.record(f);}
  this.record(n);if(!this.phase&&!this.pending)this.cpu();return 1;
 }
 tick(held,edge){if(this.phase||edge&64)return this.phase;this.age++;let x=this.cursor%6,y=Math.floor(this.cursor/6);if(edge&1)x=(x+5)%6;else if(edge&2)x=(x+1)%6;if(edge&4)y=(y+2)%3;else if(edge&8)y=(y+1)%3;this.cursor=y*6+x;
  if(edge&32)this.click(-1);else if(edge&16)this.click(this.cursor);
  if(this.short&&!this.untimed&&!this.phase&&this.age>=1100){this.phase=2;this.reason=5;this.pending=false;this.selected=-1;}return this.phase;
 }
 restoreAge(n){if(n<0||n>200000||this.phase)return 0;this.age=n;return 1;}
 fields(){const t=this;const p0=this.protected(0),p1=this.protected(1),m0=this.mills(0),m1=this.mills(1),legal=t.phase?[]:t.pending?t.retirable(1):t.reserve[0]?t.options(0).map(a=>a[1]):[...t.mark(0),...t.options(0).filter(a=>a[0]===t.selected).map(a=>a[1])];return [
 t.phase,t.reason,t.age,t.stage,t.turn,+t.pending,t.cursor,t.selected,...t.reserve,t.mark(0).length,t.mark(1).length,t.played,t.moved,t.flew,...t.retired,...t.placements,t.turns,t.quiet,t.lastLines,...t.own,...t.cpuLast,t.dual,t.log.length,t.phase===1?300+50*t.mark(0).length+35*t.retired[0]+10*t.flew:0,mask(m0),mask(m1),+t.short,+t.untimed,t.history.length,Math.max(0,1100-t.age),...t.b,...nodes.map(x=>+(p0.has(x)||p1.has(x))),...nodes.map(x=>+legal.includes(x)),...triples.map((_,i)=>+m0.has(i)+2*+m1.has(i)),t.reserve[0]?0:t.mark(0).length===3?2:1];}
}
