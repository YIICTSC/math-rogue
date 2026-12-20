import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const [native,wasm,source,lic]=process.argv.slice(2);
if(!native||!wasm||!source||!lic)throw Error('native, wasm, source and license are required');
const proof=readFileSync(source,'utf8').split('\n').slice(663,835).join('\n');
for(const term of ['(1000 * 8)','i * 100 * 4','score = score + 1500','score = score + 750','score = score + 50','score = score + 100','!checkForFarkle && diceCount > 0'])assert(proof.includes(term),term);
assert.deepEqual(readFileSync(lic),readFileSync('public/arcade/farkle-classroom-dice/COPYING.txt'));
const bytes=readFileSync(wasm),mod=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const api=(await WebAssembly.instantiate(mod)).exports;
const actions=[],comparison=[];
const pack=values=>values.reduce((a,d,i)=>a+(d<<(4*i)),0);
const faces=p=>Array.from({length:6},(_,i)=>(p>>(4*i))&15);
function score(vals,strict){
 if(vals.some(d=>d>6))return 0;
 const small=vals.filter(Boolean).sort((a,b)=>a-b);
 if(small.join('')==='123456')return 1500;
 if(small.length===6&&small[0]===small[1]&&small[2]===small[3]&&small[4]===small[5]&&new Set(small).size===3)return 750;
 let sum=0;
 for(let i=0;i<small.length;){
  const value=small[i];let end=i;while(small[end]===value)++end;
  const count=end-i;
  if(count>=3)sum+=(value===1?1000:value*100)*[1,2,4,8][count-3];
  else if(value===1)sum+=100*count;
  else if(value===5)sum+=50*count;
  else if(strict)return 0;
  i=end;
 }
 return sum;
}
for(let seq=0;seq<7**6;++seq){
 const dice=[];let v=seq;for(let i=0;i<6;++i){dice.push(v%7);v=Math.floor(v/7);}
 const p=pack(dice);
 for(const strict of [0,1]){const expected=score(dice,strict);
  assert.equal(api.dk_score(p,strict),expected,'score '+dice.join(',')+' strict '+strict);
  actions.push('s '+p+' '+strict);comparison.push(String(expected));
 }
}
for(const face of [7,8,15])assert.equal(api.dk_score(pack([1,5,face,1,2,3]),1),0);
function record(){comparison.push(Array.from({length:23},(_,i)=>api.dk_get(i)).join(','));}
function begin(level,trial){api.dk_begin(level,trial);actions.push('b '+level+' '+trial);record();}
function step(edge=0){api.dk_tick(edge);actions.push('t '+edge);record();}
function wait(n){while(n--)step();}
const get=i=>api.dk_get(i);
function choose(n){
 for(let tries=0;tries<12&&get(5)!==n;tries++){
  const k=get(5);step(n===7?(k===6?2:k===5||k<3?8:2):n===6?(k===7||k===5?1:k<3?8:8):k>n?(k>=6?4:1):2);
 }assert.equal(get(5),n,'cursor can reach '+n);
}
function maxSet(bank=true){
 assert.equal(get(0),1);const values=faces(get(6));let best=0,mask=0;
 for(let m=1;m<64;++m){const pts=score(values.map((d,i)=>m&(1<<i)?d:0),1);if(pts>best){best=pts;mask=m;}}
 for(let i=0;i<6;++i)if(mask&(1<<i)){choose(i);step(16);}
 assert.equal(get(9),best);if(bank){choose(7);step(16);assert.equal(get(0),2);}
 return best;
}
for(let level=-1;level<6;++level){
 begin(Math.max(0,level),+(level<0));wait(15);
 const turns=get(4);let total=0;
 for(let t=0;t<turns;++t){total+=maxSet();wait(t+1===turns?30:45);}
 assert.equal(get(0),4);assert.equal(get(11),total);assert(get(11)>=get(12));assert.equal(get(15),1);
}
begin(0,1);wait(15);choose(1);step(16);assert.equal(get(9),0);assert.equal(get(15),0);wait(1200);assert.equal(get(0),5);assert.equal(get(15),0);
begin(0,1);wait(15);step(16);assert.equal(get(9),100);assert.equal(get(15),0);wait(1200);assert.equal(get(0),5);assert.equal(get(15),0);
begin(0,1);wait(15);step(16);choose(6);step(16);assert.equal(get(15),1);assert.equal(get(10),100);assert.equal(get(8),1);assert.equal(get(0),0);wait(15);
assert.equal(faces(get(6))[0],0,'roll only unused dice');assert(get(0)===1||get(0)===3);wait(1200);assert.equal(get(0),5);
begin(2,0);wait(15);assert.equal(maxSet(false),1500);choose(6);step(16);assert.equal(get(19),1);assert.equal(get(8),0);assert.equal(get(10),1500);wait(15);
assert(faces(get(6)).every(d=>d>0),'all scored dice reset all six faces');
begin(0,1);wait(15);step(16);choose(7);step(16);assert.equal(get(11),100);assert.equal(get(15),1);wait(45);wait(1200);assert.equal(get(0),5);assert.equal(get(11),100);
const run=spawnSync(native,[],{encoding:'utf8',input:actions.join('\n')+'\n',maxBuffer:16*1024*1024});
assert.equal(run.status,0,run.stderr);const got=run.stdout.trim().split('\n');
assert.equal(got.length,comparison.length);for(let i=0;i<got.length;++i)assert.equal(got[i],comparison[i],'native/WASM at '+actions[i]+' #'+i);
console.log('Farkle scope proof: '+bytes.length+'-byte importless core; '+(2*7**6)+' exact strict/loose face (incl kept/missing) score cases; '+(got.length-2*7**6)+' state frames; six authored notebook wins and short edition, idle/invalid/draft-only/qualified timeout, reserve-only and hot six.');
