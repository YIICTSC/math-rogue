import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {flightPlan,tunnelFields} from './fixtures/wind-tunnel-driver.mjs';
const native=process.argv[2],wasm=process.argv[3]??'public/arcade/windtunnel-weather-courier/core.wasm';
assert(native,'pass native proof executable');
const mod=new WebAssembly.Module(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const e=new WebAssembly.Instance(mod,{}).exports, input=[],want=[];
const sample=()=>tunnelFields.map((_,i)=>e.tunnel_get(i));
const bound=(v,a,b)=>Math.min(b,Math.max(a,v));
const Q=256;
let model;
function actual(op,values){input.push([op,...values].join(' '));want.push(sample().join(' '));}
function step(bit){
 const a=model,o={...a};
 if(!o.phase){
  o.age=Math.min(360000,o.age+1);
  const sound=n=>{o.event=n;++o.serial;};
  const terminal=(n,s)=>{o.phase=n;o.motor=o.trim=0;sound(s);};
  if(o.limit!==-1&&o.age>=o.limit)terminal(3,7);
  else if(o.active||(bit&32)){
   if(!o.active){o.active=1;sound(1);}
   o.motor=+(!!(bit&32));o.trim=+(!!(bit&16)&&o.charge>0);
   if(o.trim){--o.charge;if(!a.trim)sound(2);}
   else if(!(o.age%8))o.charge=Math.min(56,o.charge+1);
   o.x+=o.trim?152:350;
   o.guard=Math.max(0,o.guard-1);
   const at=Math.floor(o.x/Q),draft=windAt(at,o.draft);
   o.velocity=bound(o.velocity+(o.motor?-20:22)+draft,-327,325);
   if(o.trim)o.velocity=Math.trunc(o.velocity*7/8);
   o.y+=o.velocity;
   const clampTop=Math.max(o.wall(at-4,0),o.wall(at+4,0))+3*Q;
   const clampBottom=Math.min(o.wall(at-4,1),o.wall(at+4,1))-3*Q;
   const legal=clampTop<=o.y&&o.y<=clampBottom;
   if(!legal){
    if(!o.guard){o.shields--;o.guard=26;sound(4);}
    if(o.shields===0){o.y=bound(o.y,clampTop,clampBottom);terminal(2,6);}
    else{o.y=Math.trunc((clampTop+clampBottom)/2);o.velocity=0;}
   }
   if(!o.phase){
    o.rings.forEach(([rx,ry],i)=>{
     if(a.x<rx*Q&&o.x>=rx*Q){
      ++o.passed;
      const py=a.y+Math.trunc((o.y-a.y)*(rx*Q-a.x)/(o.x-a.x));
      const deviation=Math.abs(py-ry*Q);
      if(legal&&deviation<=6*Q){o.mask|=2**i;o.points+=100+(6-Math.floor(deviation/Q))*3;sound(3);}else sound(5);
     }
    });
    if(o.x>=o.finish*Q){
     if(o.mask===2**o.rings.length-1){o.points+=o.shields*16;terminal(1,8);}else terminal(2,6);
    }
   }
  }
 }
 o.left=o.limit<0?0:Math.max(0,o.limit-o.age);
 o.front=Math.floor(o.x/Q)+4;o.wind=windAt(Math.floor(o.x/Q),o.draft);model=o;
 return e.tunnel_tick(bit);
}
const windAt=(x,n)=>[n,0,-n,0][Math.floor(x/24)%4]||0;
let real=0;
function begin(stage,short,managed){
 e.tunnel_begin(stage,+short,+managed);actual(0,[stage,+short,+managed]);
 const nodes=[0,1].map(side=>Array.from({length:19},(_,i)=>e.tunnel_wall(i*16,side)));
 const wall=(x,side)=>{x=bound(x,0,288);const i=Math.min(17,Math.floor(x/16)),left=nodes[side][i],right=nodes[side][i+1];return left+(right-left)*(x-i*16)/16;};
 for(let xx=-4;xx<300;xx++)for(const s of [0,1]){
  assert.equal(e.tunnel_wall(xx,s),wall(xx,s));
  input.push('2 '+xx+' '+s);want.push(String(wall(xx,s)));
 }
 const room=short?8:bound(stage,0,7),rings=Array.from({length:short?2:3},(_,i)=>[e.tunnel_get(22+i*2),e.tunnel_get(23+i*2)]);
 const draft=[0,2,-2,3,-3,4,-4,5,0][room];
 assert.equal(new Set(rings.map(r=>r[0])).size,rings.length);
 for(const [x,y] of rings)assert(y*Q>wall(x,0)+5*Q&&y*Q<wall(x,1)-5*Q);
 const y=(wall(0,0)+wall(0,1))/2;
 model={phase:0,age:0,x:12*Q,y,velocity:0,shields:3,mask:0,points:0,charge:56,guard:0,event:0,serial:0,active:0,trim:0,motor:0,passed:0,needed:rings.length,finish:short?213:276,left:short&&!managed?390:0,wind:draft,room,front:16,wall,draft,rings,limit:short&&!managed?390:-1};
}
function frame(b){
 const outcome=step(b);actual(1,[b]);
 const m=model;
 const record=tunnelFields.map(k=>k.startsWith('ring')?(m.rings[Number(k[4])-1]?.[k[5]==='x'?0:1]??0):m[k]);
 assert.deepEqual(sample(),record.map(n=>n||0));
 ++real;return outcome;
}
for(let room=0;room<9;room++){
 const short=room===8;
 const plan=flightPlan(e,room,short);
 begin(room,short,true);for(const b of plan)frame(b);assert.equal(model.phase,1);assert.equal(model.shields,3);assert.equal(model.mask,short?3:7);
}
for(const b of [0,32]){
 begin(0,true,true);
 frame(32);for(let i=0;i<110&&!model.phase;i++)frame(b);
 assert.equal(model.shields,0);assert.equal(model.phase,2);
}
begin(0,true,false);
for(let i=0;i<389;i++)frame(0);assert.equal(model.phase,0);assert.equal(model.left,1);
assert.equal(frame(32),3);assert.equal(model.active,0);
const wait=1305,late=flightPlan(e,0,true,wait);
begin(0,true,true);for(let i=0;i<wait;i++)frame(0);assert.equal(model.x,12*Q);assert.equal(model.phase,0);assert.equal(model.left,0);
for(const b of late)frame(b);assert.equal(model.phase,1);assert.equal(model.mask,3);
begin(0,true,true);for(let i=0;i<15;i++)frame(32);const velocity=model.velocity;
assert(velocity<0);frame(0);assert(model.velocity<0&&model.velocity>velocity,'releasing B keeps upward coasting');
const x=model.x,y0=model.y;frame(16);assert.equal(model.x-x,152);assert(model.y<y0);assert.equal(model.charge,55);
frame(0);assert.equal(model.x-x,502);
begin(0,true,true);
const sampleBad=flightPlan(new WebAssembly.Instance(mod,{}).exports);
let firstMiss=false;
for(let i=0;i<sampleBad.length&&!model.phase;i++){
 const b=(i>=20&&i<=41)?0:sampleBad[i];frame(b);
 if(model.passed===1&&model.mask===0)firstMiss=true;
}
assert(firstMiss);assert.equal(model.phase,2);assert(model.shields>0&&model.passed===2&&model.mask===2,'miss while able to reach exit');
begin(0,true,true);for(let i=0;i<48;i++)frame(48);
assert.equal(model.shields,2);assert.equal(model.charge,8);assert.equal(model.x,12*Q+48*152);
for(let i=0;i<13;i++)frame(48);assert.equal(model.trim,0);assert.equal(model.charge,0);
let seed=0x3c587e9;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return seed>>>0;};
for(let i=0;i<63;i++){
 begin(i%9,i%9===8,i%3!==0);
 for(let j=0,b=0;j<380;j++){if(j%3===0)b=(rand()&128?16:0)|(rand()&1024?32:0);frame(b);}
}
const out=spawnSync(native,[],{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:15*1024*1024});
assert.equal(out.status,0,out.stderr);const lines=out.stdout.trimEnd().split('\n');
assert.equal(lines.length,want.length);const different=lines.findIndex((l,i)=>l!==want[i]);
assert.equal(different,-1,different>=0?'Native differs input '+input[different]+' · '+lines[different]+' != '+want[different]:undefined);
console.log(`PASS: ${real} independent physics frames, ${want.length} exact native/WASM trace lines, nine playable courses, both boundary losses, a real ring miss, genuine momentum, trim, exact timeout and 43s late win.`);
