import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const [native,wasm,upstream]=process.argv.slice(2),dir='vendor/athene-allen-stellar-impact/';
const wm=new WebAssembly.Module(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(wm),[]);
const c=new WebAssembly.Instance(wm).exports,r=c.st_get;
const coords=()=>Array.from({length:12},(_,i)=>Array.from({length:4},(_,j)=>c.st_mob(i,j))).flat();
const projectiles=()=>[0,1].flatMap(k=>Array.from({length:k?18:17},(_,i)=>[c.st_pulse(k,i,0),c.st_pulse(k,i,1)]).flat());
const codes=[],states=[];
function run(k,a=0,b=0){
 codes.push([k,a,b].join(' '));
 if(k==='s')c.st_start(a,b);else if(k==='r')c.st_release();else c.st_tick(a);
 states.push(Array.from({length:24},(_,i)=>r(i)).concat(coords(),projectiles()).join(',')+',');
}
const L=1,R=2,U=4,D=8,A=16,B=32,P=64;
const turn=(k,n=1)=>{for(let i=0;i<n;i++)run('t',k);};
assert.equal(c.st_start(4,0),0);assert.equal(c.st_start(-1,0),0);
run('s',0,0);assert.equal(r(7),3);assert.equal(r(8),3);
turn(U,28);assert.equal(r(6),8);turn(R,16);assert.equal(r(5),16);
turn(P);const wait=r(3),worldWait=r(4);turn(D,12);assert.equal(r(6),8);assert.equal(r(3),wait);assert.equal(r(4),worldWait);
turn(15);assert.equal(r(2),0);turn(D);assert.equal(r(6),9);
run('s',0,1);turn(B,30);assert.equal(r(13),0);
turn(B);assert.equal(r(13),1);assert.equal(r(9),36);
turn(B,36);assert.equal(r(13),1);turn(B);assert.equal(r(13),2,'original exact 37-tick pulse interval');
run('s',3,1);assert.equal(r(0),0);
turn(0,12);
const mobs=coords(),world=r(4);
turn(A|R);assert.equal(r(8),1);assert.equal(r(11),139);assert.equal(r(14),1);assert.equal(r(5),1);
turn(U,33);assert.equal(r(6),8);assert.equal(r(4),world);assert.deepEqual(coords(),mobs);
turn(B,3);const pulseIndex=Array.from({length:17},(_,i)=>i).find(i=>c.st_pulse(0,i,0)>0);
const vx=c.st_pulse(0,pulseIndex,0);turn(0,5);assert(c.st_pulse(0,pulseIndex,0)>vx,'player pulse advances independently');
assert.equal(r(4),world);assert.deepEqual(coords(),mobs);
turn(0,r(11));assert.equal(r(11),0);assert.equal(r(10),1);assert.equal(r(4),world,'exact 140 occupied ticks');
turn(0);assert.equal(r(10),0);assert.equal(r(4),world+1);assert.notDeepEqual(coords(),mobs,'hostiles resume');
run('s',0,1);turn(0,840);assert.equal(r(2),3);assert(r(12)<2,'one relay may touch the idle ship, not enough to clear');assert.equal(r(13),0);assert.equal(r(14),0,'idling does not clear the short route');
function pilot(trial,s){
 run('s',s,trial?1:0);
 for(let i=0;i<1450&&r(2)===0;i++){
  const x=r(5),y=r(6);
  const mobs=Array.from({length:12},(_,j)=>({kind:c.st_mob(j,0),x:c.st_mob(j,1),y:c.st_mob(j,2)})).filter(m=>m.kind>=0&&m.x>x+10);
  const t=mobs.find(a=>a.kind===3)??mobs.find(a=>a.kind===0)??mobs[0];
  let mask=B;
  const wantX=trial?54:35;
  if(x<wantX)mask|=R;
  if(t){if(y+1<t.y)mask|=D;else if(y+1>t.y)mask|=U;}
  if(trial?(i===28):(t?.kind===3&&r(8)>0&&!r(10)&&i%6===0))mask|=A;
  turn(mask);
 }
 const result={sector:s,ticks:r(3),world:r(4),state:r(2),relays:r(12),frozenHits:r(15),hull:r(7),shots:r(13),score:r(19)};
 console.log(JSON.stringify(result));
 assert.equal(result.state,2,'the real controls reach a clear');
 if(trial){assert.equal(result.relays,2);assert(result.frozenHits>=1);assert(r(14)>=1);}
 else assert(result.score>=800);
 return result;
}
pilot(true,0);for(let i=0;i<4;i++)pilot(false,i);
let rnd=67534;
for(let i=0;i<10;i++){
 run('s',i%4,0);
 for(let j=0;j<90;j++){
  rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;turn(rnd>>>25&63);
  assert(r(5)>=0&&r(5)<=112);assert(r(6)>=8&&r(6)<=56);
  assert(r(11)>=0&&r(11)<140);assert(r(4)<=r(3));
 }
}
const compare=spawnSync(native,{input:codes.join('\n')+'\n',encoding:'utf8',maxBuffer:24e6,timeout:25_000});
assert.equal(compare.status,0,compare.stderr);assert.deepEqual(compare.stdout.trim().split('\n'),states);
if(upstream){
 const m=JSON.parse(readFileSync(dir+'UPSTREAM.json','utf8'));
 const lines=readFileSync(join(upstream,m.source),'utf8').split('\n');
 for(const [name,[a,b]] of Object.entries(m.excerpts))assert.equal(readFileSync(dir+name,'utf8'),lines.slice(a-1,b).join('\n')+'\n');
 assert.deepEqual(readFileSync(dir+'COPYING.txt'),readFileSync(join(upstream,'License.txt')));
 assert.deepEqual(readFileSync('public/arcade/stellar-impact/COPYING.txt'),readFileSync(join(upstream,'License.txt')));
}
console.log('PASS exact 37-tick B pulse, 140-tick physical stasis and resume, own movement/shot in frozen world, full clear on 4 unique sectors, and '+states.length+' native/WASM states.');
