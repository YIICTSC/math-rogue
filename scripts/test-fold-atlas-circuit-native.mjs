import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {atlas,fields,inputs} from './fixtures/fold-atlas-circuit.mjs';
const [bin,wasm]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const e=(await WebAssembly.instantiate(mod)).exports;
const tape=[],snapshots=[];
let s,board;
function show(){const row=fields.map((k,i)=>{assert.equal(e.fold_get(i),s[k],k+' tick '+s.t+' board '+s.stage);return s[k];});snapshots.push(row.join(','));}
function setup(stage,host=false){
 const trial=stage===8;board=atlas[stage];const active=board.edges.length;
 s={phase:0,t:0,room:board.home,from:board.home,used:0,need:2**active-1,chart:0,wrong:0,stage,serial:0,event:0,cross:0,home:board.home,points:0,left:trial?(host?-1:360):1950,age:7};
 tape.push('0 '+(trial?0:stage)+' '+Number(trial)+' '+Number(host));e.fold_begin(trial?0:stage,+trial,+host);show();
}
const event=n=>{s.serial++;s.event=n;};
function tick(held=0,down=0){
 tape.push('1 '+held+' '+down+' 0');
 const out=e.fold_tick(held,down),phase=s.phase;
 if(!phase){
  ++s.t;
  if(s.left>0&&--s.left===0){s.phase=3;event(7);}
  else{
   s.age=Math.min(7,s.age+1);
   if(down&32){s.chart=1-s.chart;event(8);}
   else if(!s.chart){
    const dir=down&15;
    if(dir){
     const candidate=s.room+({1:-1,2:1,4:-4,8:4}[dir]??1000);
     const n=board.edges.findIndex(x=>x.includes(s.room)&&x.includes(candidate));
     if(n===-1){s.wrong++;event(1);}
     else{
      s.from=s.room;s.room=candidate;s.age=0;
      if(s.used&(1<<n)){s.phase=2;s.wrong++;event(4);}
      else{s.used+=1<<n;s.cross++;event(2);}
     }
    }else if(down&16){
     if(s.room===s.home&&s.used===s.need){s.phase=1;s.points=200+15*board.edges.length;event(6);}
     else event(s.room===s.home?3:5);
    }
   }
  }
 }
 assert.equal(out,phase===s.phase?0:s.phase);show();
}
function route(word){for(const ch of word){tick(inputs[ch],inputs[ch]);tick();}}
assert.equal(new Set(atlas.map(a=>JSON.stringify(a.edges))).size,9);
for(let i=0;i<9;i++){
 setup(i,true);
 const byNode=new Map();
 for(const [a,b] of board.edges){assert(Math.abs(a-b)===4||Math.abs(a-b)===1&&Math.floor(a/4)===Math.floor(b/4));byNode.set(a,(byNode.get(a)??0)+1);byNode.set(b,(byNode.get(b)??0)+1);}
 assert([...byNode.values()].every(k=>k===2||k===4),'each port is reciprocal and all active vertices have an even degree');
 route(board.circuit);assert.equal(s.used,s.need);assert.equal(s.cross,board.edges.length);assert.equal(s.room,s.home);assert.equal(s.phase,0);assert.equal(s.points,0);
 route('A');assert.equal(s.phase,1);assert(s.points>=260);
}
setup(8,true);route('RL');assert.equal(s.phase,2);assert.equal(s.cross,1);assert.equal(s.points,0);
setup(8,true);route('ABRDLUA');assert.equal(s.phase,0);assert.equal(s.chart,1);assert.equal(s.room,0);assert.equal(s.cross,0);route('BRDLUA');assert.equal(s.phase,1);
setup(8,true);route('U');assert.equal(s.wrong,1);assert.equal(s.room,0);assert.equal(s.cross,0);
tick(2,2);for(let i=0;i<90;i++)tick(2,0);assert.equal(s.room,1);assert.equal(s.cross,1);
setup(8,true);for(let i=0;i<400;i++)tick();route('R');assert.equal(s.left,-1);assert.equal(s.cross,1);assert.equal(s.phase,0);
setup(8,false);route('B');for(let i=0;i<400;i++)tick();assert.equal(s.phase,3);assert.equal(s.t,360);assert.equal(s.chart,1);
let n=0xbc567438;
for(let i=0;i<180;i++){setup(i%9,!!(i&1));let before=0;for(let j=0;j<148;j++){n^=n<<13;n^=n>>>17;n^=n<<5;const m=n&63;tick(m,m&~before);before=m;}}
const x=spawnSync(bin,{encoding:'utf8',input:tape.join('\n')+'\n',maxBuffer:30*1024*1024});assert.equal(x.status,0,x.stderr);assert.deepEqual(x.stdout.trim().split('\n'),snapshots);
console.log('PASS Fold Atlas Circuit '+snapshots.length+' exact native/WASM/oracle frames; 9 reciprocal closed tours, chart, held edges, repeat losses and both deadline models.');
