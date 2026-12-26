import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {boards,mask,solveKnight} from './fixtures/knight-caravan-boards.mjs';
const size=31,commands=[],expected=[];
let p,s,proof=[];
const xy=i=>[i%p.w,Math.floor(i/p.w)];
function occupied(i){return s.k.has(i)||s.b.has(i)||p.hills.includes(i);}
function kind(i){return s.k.has(i)?1:s.b.has(i)?2:0;}
function options(i,type){
 if(i<0||!type)return [];
 const [x,y]=xy(i),offsets=type===1?[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]:[[-1,0],[1,0],[0,-1],[0,1]],out=[];
 for(const [dx,dy] of offsets){const xx=x+dx,yy=y+dy,to=xx+p.w*yy;if(xx>=0&&yy>=0&&xx<p.w&&yy<p.h&&!occupied(to))out.push(to);}return out;
}
const any=()=>[...s.k].some(i=>options(i,1).length)||[...s.b].some(i=>options(i,2).length);
function snapshot(){
 return [s.phase,s.cursor,p.w,p.h,mask([...s.k]),mask([...s.b]),mask(p.hills),mask(p.target),s.selected,s.type,s.moves,s.blockmoves,s.knightmoves,s.actions,s.score,-1,s.untimed,s.level,s.trial,s.reason,s.feedback,p.budget,p.par,p.target.filter(i=>s.k.has(i)).length,p.target.length,mask(options(s.selected,s.type)),p.budget-s.moves,s.invalid,s.lastfrom,s.lastto,+any()];
}
function begin(level,trial,untimed){p=boards[trial?8:level];s={phase:0,cursor:0,k:new Set(p.knights),b:new Set(p.blocks),selected:-1,type:0,moves:0,blockmoves:0,knightmoves:0,actions:0,score:0,untimed:+!!untimed,level:trial?8:level,trial:+!!trial,reason:0,feedback:0,invalid:0,lastfrom:-1,lastto:-1};commands.push(['b',level,trial,untimed]);expected.push(snapshot());}
function step(edge){
 commands.push(['s',edge]);
 if(!s.phase){
  const [x,y]=xy(s.cursor),offset={1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]}[edge];
  if(offset){const xx=x+offset[0],yy=y+offset[1];if(xx>=0&&yy>=0&&xx<p.w&&yy<p.h){s.cursor=xx+yy*p.w;s.actions++;s.feedback=0;}}
  else if(edge===16){
   if(s.selected===-1){
    if(kind(s.cursor)){s.selected=s.cursor;s.type=kind(s.cursor);s.actions++;s.feedback=3;}else{s.invalid++;s.feedback=1;}
   }else if(s.cursor===s.selected){s.selected=-1;s.type=0;s.actions++;s.feedback=4;}
   else if(options(s.selected,s.type).includes(s.cursor)){
    const set=s.type===1?s.k:s.b;set.delete(s.selected);set.add(s.cursor);
    s.lastfrom=s.selected;s.lastto=s.cursor;s.moves++;s.actions++;s.feedback=2;
    if(s.type===1)s.knightmoves++;else s.blockmoves++;
    s.selected=-1;s.type=0;
    if(p.target.every(i=>s.k.has(i))){s.phase=1;s.score=200+100*p.target.length+50*(p.budget-s.moves);}
    else if(s.moves===p.budget){s.phase=2;s.reason=1;}
    else if(!any()){s.phase=2;s.reason=2;}
   }else{s.invalid++;s.feedback=1;}
  }else if(edge===32&&s.selected>=0){s.selected=-1;s.type=0;s.actions++;s.feedback=4;}
 }
 expected.push(snapshot());
}
function moveTo(cell){while(s.cursor%p.w!==cell%p.w)step(s.cursor%p.w<cell%p.w?2:1);while(Math.floor(s.cursor/p.w)!==Math.floor(cell/p.w))step(s.cursor<cell?8:4);}
function act(a,b){moveTo(a);step(16);moveTo(b);step(16);}
for(let i=0;i<9;i++){
 const q=boards[i],sol=solveKnight(q,{limit:q.budget}),no=solveKnight(q,{limit:q.budget,movable:false});
 assert.equal(sol.path.length,q.par);assert.equal(no.path,null);assert.deepEqual(sol.path,q.route);assert.ok(sol.path.some(x=>x[2]));
 proof.push({stage:i,shortest:q.par,budget:q.budget,states:sol.states,blockedSearch:no.states});
 begin(i===8?0:i,+Number(i===8),1);
 // Cursor/cancel and occupied destination cannot count as any actual move.
 const original=mask([...s.k]),oldBlocks=mask([...s.b]);step(32);moveTo(q.knights[0]);step(16);moveTo(q.knights[1]);step(16);
 assert.equal(s.moves,0);assert.equal(s.invalid,1);assert.equal(mask([...s.k]),original);assert.equal(mask([...s.b]),oldBlocks);
 step(32);
 for(const [a,b] of sol.path){const before=s.moves;act(a,b);assert.equal(s.moves,before+1);}
 assert.equal(s.phase,1);assert.ok(s.blockmoves>0&&s.knightmoves>0);assert.ok(s.score>0);assert.equal(mask([...s.k]),mask(q.target));
 for(const k of [1,2,4,8,16,32])step(k);assert.equal(s.phase,1);
 begin(i===8?0:i,+Number(i===8),0);
 // Reversible, legal steps spend the budget; exhaustion is a genuine loss, not synthetic.
 const source=[...s.b,...s.k].find(j=>options(j,kind(j)).length),dest=options(source,kind(source))[0];assert.ok(source>=0&&dest>=0);
 while(!s.phase){const [a,b]=s.moves%2?[dest,source]:[source,dest];act(a,b);}
 assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.moves,q.budget);assert.equal(s.score,0);
}
let seed=188;
for(let round=0;round<96;round++){begin(round%8,+(round%9===0),round%2);for(let i=0;i<160;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;step([1,2,4,8,16,32,0,64][(seed>>>16)&7]);}}
assert.ok(expected.every(row=>row.length===size));
const binary=process.argv[2],wasm=process.argv[3];assert.ok(binary,'native binary path required');
const result=spawnSync(binary,[],{input:commands.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});assert.equal(result.status,0,result.stderr);
const native=result.stdout.trim().split('\n').map(x=>x.split(',').map(Number));assert.equal(native.length,expected.length);
for(let i=0;i<native.length;i++)assert.deepEqual(native[i],expected[i],'native mismatch '+i);
if(wasm&&wasm!=='--native-only'){
 const c=(await WebAssembly.instantiate(readFileSync(wasm))).instance.exports;
 for(let i=0;i<commands.length;i++){const [cmd,...args]=commands[i];if(cmd==='b')c.caravan_begin(...args);else c.caravan_step(...args);assert.deepEqual(Array.from({length:size},(_,k)=>c.caravan_get(k)),expected[i],'WASM mismatch '+i);}
}
console.log(JSON.stringify(proof));
console.log('PASS '+expected.length+' exact transitions × '+size+' fields; all nine genuine shortest routes, mandatory movable blocker, no capture and true budget loss; native'+(wasm&&wasm!=='--native-only'?'/WASM/oracle':'/oracle only'));
