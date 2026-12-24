import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [wasm,native]=process.argv.slice(2),bytes=await readFile(wasm);
const {instance:{exports:e}}=await WebAssembly.instantiate(bytes);
const g=e.crown_get,commands=[],trace=[];
function op(type,a=0,b=0){
 const ret=type===0?(e.crown_begin(a,b),0):type===1?e.crown_step(a):(e.crown_end(),0);
 commands.push(type+' '+a+' '+b);trace.push([ret,...Array.from({length:160},(_,i)=>g(i))].join(' '));return ret;
}
const board=()=>Array.from({length:64},(_,i)=>g(32+i));
const pieceSide=p=>p>>1&1,king=p=>!!(p&4);
function destinations(b,i,capture){
 const p=b[i],result=[];if(!p)return result;const ox=i%8,oy=i>>3,k=capture?2:1;
 for(const dy of [-1,1])for(const dx of [-1,1]){
  if(!king(p)&&dy!==(pieceSide(p)?-1:1))continue;
  const x=ox+dx*k,y=oy+dy*k,j=y*8+x;
  if(x<0||x>=8||y<0||y>=8||b[j])continue;
  if(capture){const mid=b[(oy+dy)*8+ox+dx];if(!mid||pieceSide(mid)===pieceSide(p))continue;}
  result.push(j);
 }return result;
}
function legal(b,side,forced=-1){
 const capture=b.some((p,i)=>p&&pieceSide(p)===side&&destinations(b,i,true).length);
 const result=[];for(let i=0;i<64;i++)if(b[i]&&pieceSide(b[i])===side&&(forced<0||forced===i)){
  for(const to of destinations(b,i,capture||forced>=0))result.push([i,to]);
 }return {capture,result};
}
function readLegal(){
 const b=board(),selected=g(3),forced=g(5)?selected:-1,l=legal(b,g(2),forced);
 for(let i=0;i<64;i++){
  const source=l.result.some(m=>m[0]===i),target=selected>=0&&l.result.some(m=>m[0]===selected&&m[1]===i);
  assert.equal(g(96+i),(source?1:0)|(target?2:0),'core legal markers '+i);
 }
 return l.result;
}
function cursor(target){
 while(g(4)%8>target%8)op(1,1);while(g(4)%8<target%8)op(1,2);
 while(g(4)>>3>target>>3)op(1,4);while(g(4)>>3<target>>3)op(1,8);
 assert.equal(g(4),target);
}
let checkedHops=0,crowns=0,chains=0;
function actualHop(from,to){
 const b=board(),s=g(2),prevTurns=g(7),was=readLegal();assert(was.some(m=>m[0]===from&&m[1]===to));
 if(g(3)<0){cursor(from);op(1,32);assert.equal(g(3),from);}
 assert.equal(g(3),from);cursor(to);op(1,32);
 const p=b[from],cap=Math.abs((from>>3)-(to>>3))===2,promo=!king(p)&&((s===1&&to>>3===0)||(s===0&&to>>3===7));
 b[from]=0;b[to]=promo?p|4:p;if(cap)b[(from+to)/2]=0;
 assert.deepEqual(board(),b);assert.equal(g(16),to);assert.equal(g(15),from);assert.equal(g(25),+cap);assert.equal(g(24),+promo);checkedHops++;
 if(promo){crowns++;assert.equal(g(7),prevTurns+1,'promotion ends turn');assert.equal(g(5),0);}
 if(g(5)){chains++;assert.equal(g(3),to);assert.equal(g(2),s);assert.equal(g(7),prevTurns);}
 return g(0);
}
function waitCpu(){
 for(let i=0;i<150&&g(0)===0&&g(2)===0;i++){
  const prev=board(),oldHops=g(20),oldSel=g(3),oldTurn=g(2),oldChain=g(5);
  op(1);
  if(g(20)!==oldHops){
   const from=g(15),to=g(16);assert(legal(prev,oldTurn,oldChain?oldSel:-1).result.some(m=>m[0]===from&&m[1]===to),'CPU hop legal');
   if(g(24))crowns++;if(g(5))chains++;
  }
 }
 assert(g(0)>0||g(2)===1,'CPU finishes a finite compound turn');
}
function shortWin(variant,paths){
 op(0,0,variant);for(const path of paths){for(let i=1;i<path.length;i++)actualHop(path[i-1],path[i]);waitCpu();}
 assert.equal(g(0),1);assert.equal(g(11),0);assert(g(7)>=3&&g(7)<=5);return g(7);
}
// Actual source control semantics and two-turn adversarial loss.
op(0,0,0);assert.deepEqual(board().flatMap((p,i)=>p?[[i,p]]:[]),[[21,1],[23,1],[39,7],[46,7]]);
cursor(21);op(1,32);assert.equal(g(3),-1);cursor(46);op(1,32);assert.equal(g(3),46);op(1,16);assert.equal(g(3),-1);
actualHop(46,53);waitCpu();assert.equal(g(15),23);assert.equal(g(16),30);
actualHop(53,44);waitCpu();assert.equal(g(15),21);assert.equal(g(16),28);
actualHop(39,21);assert.equal(g(5),1);op(1,16);assert.equal(g(3),21,'cannot cancel forced chain');cursor(44);op(1,32);assert.equal(g(3),21,'cannot change jumping piece');cursor(21);actualHop(21,35);
assert.equal(g(0),1);assert.equal(g(7),5);assert.equal(g(11),0);
const firstEnd=trace.at(-1);for(let i=0;i<1000;i++)op(1,i%2?32:16);assert.equal(trace.at(-1).split(' ').slice(1).join(' '),firstEnd.split(' ').slice(1).join(' '),'ended state stable');
op(0,0,0);actualHop(39,30);waitCpu();assert.equal(g(0),2);assert.equal(g(10),0);
const shortTurns=[5,shortWin(1,[[5,12],[12,26,40]]),shortWin(2,[[33,26],[37,28],[26,44,62]])];
op(0,0,0);for(let i=0;i<1400;i++)op(1);assert.equal(g(0),0);op(2);assert.equal(g(0),4);assert.equal(g(14),5);
function rng(n){rng.s^=rng.s<<13;rng.s^=rng.s>>>17;rng.s^=rng.s<<5;return (rng.s>>>0)%n;}rng.s=146;
const fullResults=new Set(),fullCounts=[];let localCount=0;
for(let run=0;run<9;run++){
 const mode=run%3+1;op(0,mode,0);assert.equal(g(10),12);assert.equal(g(11),12);assert.equal(readLegal().length,7);
 const original=board();cursor(0);op(1,32);assert.equal(g(3),-1);assert.deepEqual(board(),original);
 for(let hop=0;g(0)===0&&hop<420;hop++){
  if(mode!==3&&g(2)===0){waitCpu();continue;}
  const moves=readLegal();assert(moves.length);
  const [from,to]=moves[rng(moves.length)];
  actualHop(from,to);
 }
 assert([1,2,3].includes(g(0)),'full game reaches authentic terminal');fullResults.add(g(0));fullCounts.push([mode,g(0),g(7),g(20)]);if(mode===3)localCount++;
}
assert(localCount===3);assert(crowns>0);assert(chains>2);assert(fullResults.has(1)||fullResults.has(2));
const output=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});
assert.equal(output.status,0,output.stderr);assert.equal(output.stdout,trace.join('\n')+'\n','native and WASM complete 160-field input trace identical');
console.log('PASS MicroCheckers Crown Path '+commands.length+' native/WASM ×160 states, SHA '+createHash('sha256').update(output.stdout).digest('hex'));
console.log(JSON.stringify({shortTurns,checkedHops,crowns,chains,fullCounts,fullResults:[...fullResults]}));
