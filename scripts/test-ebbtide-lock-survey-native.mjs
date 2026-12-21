import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {tides,fields,inputs} from './fixtures/ebbtide-lock-survey.mjs';
const [bin,wasm]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const e=(await WebAssembly.instantiate(mod)).exports;
const commands=[], snapshots=[];
const glyph={'<':1,'>':2,'^':4,v:8};
const moveBy={1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]};
const undo={1:2,2:1,4:8,8:4};
let s,mode,cells;
function verify(){const vals=fields.map((k,j)=>{assert.equal(e.ebbtide_get(j),s[k],k+' t='+s.t+' stage='+s.stage);return s[k];});snapshots.push(vals.join(','));}
function start(stage,host=false){
 const i=stage===8?0:stage,trial=+(stage===8);
 mode=tides[stage];cells=mode.rows.join('');
 s={phase:0,t:0,pos:mode.start,closed:0,marks:0,need:mode.need,chart:0,attempts:0,stage,serial:0,event:0,cross:0,dir:0,points:0,left:trial?(host?-1:360):2100,repeat:0};
 commands.push('0 '+i+' '+trial+' '+(+host));e.ebbtide_begin(i,trial,+host);verify();
}
const cue=ev=>{s.event=ev;s.serial++;};
function step(held=0,edge=0){
 commands.push('1 '+held+' '+edge+' 0');const out=e.ebbtide_tick(held,edge);
 const was=s.phase;
 if(!s.phase){
  s.t++;
  if(s.left>0&&--s.left===0){s.phase=3;cue(7);}
  else if(edge&32){s.chart=1-s.chart;s.dir=s.repeat=0;cue(8);}
  else if(!s.chart){
   const fresh=edge&15,possible=fresh||((edge|held)&15);
   const dir=[1,2,4,8].find(k=>possible&k)??0;
   if(dir&&(fresh||dir!==s.dir||s.repeat<=0)){
    const [dx,dy]=moveBy[dir],x=s.pos%11+dx,y=(s.pos/11|0)+dy,n=y*11+x,ch=cells[n],old=cells[s.pos];
    if(x>=0&&x<=10&&y>=0&&y<=4&&ch!=='#'){
     const entering=mode.gates.indexOf(n),leaving=mode.gates.indexOf(s.pos);
     if(entering>=0&&(glyph[ch]!==dir||(s.closed&(1<<entering)))){s.attempts++;cue(4);}
     else if(leaving<0||[glyph[old],undo[glyph[old]]].includes(dir)){
      if(leaving>=0&&dir===glyph[old]){s.closed|=1<<leaving;s.cross++;cue(3);}
      s.pos=n;
     }
    }
    s.repeat=5;
   }else if(s.repeat)s.repeat--;
   s.dir=dir;
   if(edge&16){
    const c=cells[s.pos],bit=c>='1'&&c<='3'?1<<(Number(c)-1):0;
    if(bit){if(!(s.marks&bit)){s.marks|=bit;cue(2);}}
    else if(c==='E'){
     s.phase=s.marks===s.need&&s.cross?1:2;
     if(s.phase===1)s.points=250+20*s.cross+(s.stage===8?0:30);
     cue(s.phase===1?6:5);
    }else cue(1);
   }
  }
 }
 assert.equal(out,was===s.phase?0:s.phase);verify();
}
function walk(route){for(const ch of route){step(inputs[ch],inputs[ch]);step();}}
assert(tides.length===9&&new Set(tides.map(x=>x.rows.join(''))).size===9);
for(let i=0;i<9;i++){
 start(i,true);walk(mode.route);assert.equal(s.phase,1);assert.equal(s.marks,s.need);assert.equal(s.pos,mode.end);assert.equal(s.closed,mode.closures);assert(s.points>=270);
 start(i,true);walk(mode.bare);assert.equal(s.phase,2);assert.equal(s.pos,mode.end);assert.equal(s.marks,0);assert.equal(s.points,0);
}
start(8,true);walk('RRR');assert.equal(s.pos,26);assert.equal(s.closed,0);walk('L');assert.equal(s.pos,25);assert.equal(s.closed,0);
walk('RR');assert.equal(s.pos,27);assert.equal(s.closed,1);walk('L');assert.equal(s.pos,27);assert.equal(s.attempts,1);
walk('BRRA');assert.equal(s.pos,27);assert.equal(s.marks,0);assert.equal(s.chart,1);
walk('BRRA');assert.equal(s.pos,29);assert.equal(s.chart,0);assert.equal(s.marks,2);
start(8,true);walk('RUA');assert.equal(s.marks,1);for(let j=0;j<395;++j)step();assert.equal(s.phase,0);assert.equal(s.left,-1);
start(8);walk('B');for(let j=0;j<395;++j)step();assert.equal(s.phase,3);assert.equal(s.t,360);assert.equal(s.chart,1);
let r=0x72f05f21;
for(let i=0;i<170;i++){start(i%9,!!(i&1));let previous=0;for(let j=0;j<164;j++){r^=r<<13;r^=r>>>17;r^=r<<5;const v=r&63;step(v,v&~previous);previous=v;}}
const native=spawnSync(bin,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:25*1024*1024});
assert.equal(native.status,0,native.stderr);assert.deepEqual(native.stdout.trim().split('\n'),snapshots);
console.log('PASS Ebbtide Survey '+snapshots.length+' exact native/WASM/oracle states, 9 routes, leave/retreat/real closure, missing survey rejection and independent clocks');
