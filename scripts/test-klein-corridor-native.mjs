import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [native,wasm]=process.argv.slice(2);
const core=(await WebAssembly.instantiate(readFileSync(wasm),{})).instance.exports;
const C=[{"start":[11,1,2],"mirror":1,"budget":42,"speed":10,"stars":[84,56,61],"obstacles":[43,77,94]},{"start":[2,5,1],"mirror":1,"budget":45,"speed":10,"stars":[41,83,79],"obstacles":[38,89,45,62]},{"start":[10,3,2],"mirror":1,"budget":52,"speed":9,"stars":[56,98,14,20],"obstacles":[67,23,40,57,74]},{"start":[3,6,1],"mirror":1,"budget":54,"speed":9,"stars":[27,97,92,8],"obstacles":[18,35,52,25,59,76]},{"start":[9,1,2],"mirror":2,"budget":66,"speed":8,"stars":[84,0,8,78,28],"obstacles":[30,47,64,20,37,54,71]},{"start":[4,2,1],"mirror":2,"budget":68,"speed":8,"stars":[83,13,4,74,41],"obstacles":[59,76,93,15,49,66,22,39]},{"start":[11,6,2],"mirror":2,"budget":68,"speed":7,"stars":[14,70,77,7,98],"obstacles":[88,44,61,78,17,34,51,68]},{"start":[1,1,1],"mirror":2,"budget":70,"speed":7,"stars":[97,41,35,91,27],"obstacles":[22,73,29,46,63,80,19,53]},{"start":[11,2,2],"mirror":1,"budget":36,"speed":11,"stars":[70,42,46],"obstacles":[17,34,51,68,85,24,58,75]}];
const routes=[[[2,3],[4,2],[2,5]],[[1,3],[8,3],[1,4]],[[2,4],[8,3],[8,2],[2,6]],[[1,4],[4,3],[1,5],[8,2]],[[2,5],[8,2],[2,8],[4,3],[2,6]],[[1,5],[8,3],[1,9],[4,3],[1,5]],[[2,3],[4,4],[2,7],[8,3],[2,7]],[[1,2],[8,4],[1,6],[4,4],[1,8]],[[2,3],[4,2],[2,4]]];
const W=14,H=8,L=1,R=2,U=4,D=8,A=16,B=32,RESET=64;
const v=new Map([[L,[-1,0]],[R,[1,0]],[U,[0,-1]],[D,[0,1]]]);const inverse=new Map([[L,R],[R,L],[U,D],[D,U]]);
const xy=([x,y])=>y*W+x;
class Model{
 constructor(stage,short,host){this.stage=short?8:stage>=0&&stage<8?stage:0;this.short=+!!short;this.host=+!!host;this.level=C[this.stage];const [x,y,d]=this.level.start;this.at=[x,y];this.prev=[x,y];this.dir=d;this.next=d;
 const [a,b]=v.get(d);this.tail=[[x,y],[x-a,y-b],[x-2*a,y-2*b]].map(xy);
 this.phase=this.age=this.mode=this.wait=this.steps=this.mirror=this.normal=this.orient=this.stars=this.score=this.reason=0;this.guide=1;
 }
 points(){return this.stars*100+this.mirror*20+this.normal*5+Math.max(0,this.level.budget-this.steps)}
 end(reason){this.reason=reason;this.score=this.points();this.phase=2;}
 tick(edge){if(this.phase)return;if(edge&RESET){this.next=this.dir;return;}this.age++;if(this.short&&!this.host&&this.age>=1200){this.end(4);return;}if(edge&B)this.guide=1-this.guide;
 if(!this.mode){if(edge&A)this.mode=1;return;}
 const heading=[L,R,U,D].find(k=>(edge&k)&&k!==inverse.get(this.dir));if(heading)this.next=heading;
 this.wait++;if(this.wait!==this.level.speed)return;this.wait=0;this.dir=this.next;this.prev=[...this.at];
 const delta=v.get(this.dir);let [x,y]=this.at.map((a,i)=>a+delta[i]);let f=0,n=0;
 if(x<0||x>=W){x=(x+W)%W;y=H-1-y;f=1;}if(y<0||y>=H){y=(y+H)%H;n=1;}
 const id=xy([x,y]),grow=this.stars<this.level.stars.length&&id===this.level.stars[this.stars];this.steps++;
 if(this.level.obstacles.includes(id)){this.end(2);return;}
 const staying=grow?this.tail:this.tail.slice(0,-1);if(staying.includes(id)){this.end(1);return;}
 this.tail=[id,...staying];if(grow)this.stars++;this.at=[x,y];this.mirror+=f;this.orient=(this.orient+f)%2;this.normal+=n;this.score=this.points();
 if(this.stars===this.level.stars.length&&this.mirror>=this.level.mirror){this.phase=1;return;}if(this.steps>=this.level.budget)this.end(3);
 }
 fields(){const a=[this.phase,this.age,this.mode,this.dir,this.next,this.wait,this.steps,this.mirror,this.normal,this.orient,...this.at,...this.prev,this.stars,this.tail.length,this.level.stars[this.stars]??-1,this.level.stars.length,this.level.mirror,this.level.budget,this.level.speed,this.level.obstacles.length,this.score,this.reason,this.stage,this.short,this.host,this.guide];while(a.length<32)a.push(-1);for(let i=0;i<24;i++)a.push(this.tail[i]??-1);while(a.length<64)a.push(-1);for(let i=0;i<8;i++)a.push(this.level.obstacles[i]??-1);return a;}
}
let m,records=[],commands=[],total=0,seed=0x36ad1240;
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed};
function check(){const ref=m.fields(),out=Array.from({length:72},(_,i)=>core.klein_get(i));assert.deepEqual(out,ref,'wasm-model trace '+commands.length);records.push(ref.join(' '));total++;}
function begin(stage,short=0,host=1){m=new Model(stage,short,host);core.klein_begin(stage,short,host);commands.push('0 '+stage+' '+(+!!short)+' '+(+!!host));check();}
function tick(edge=0,held=0){m.tick(edge);core.klein_tick(held,edge);commands.push('1 '+held+' '+edge+' 0');check();}
function leg(dir,count){const at=m.steps;tick(dir,dir);for(let i=0;i<count*m.level.speed+100&&m.steps<at+count&&!m.phase;i++)tick(0,dir);assert.equal(m.steps,at+count);}
function win(stage){begin(stage,stage===8,1);tick(A,A);for(const [i,[d,n]] of routes[stage].entries()){leg(d,n);assert.equal(m.stars,i+1);}assert.equal(m.phase,1);assert.equal(m.mirror,C[stage].mirror);assert.equal(m.tail.length,3+C[stage].stars.length);}
for(let i=0;i<C.length;i++)win(i);
begin(8,1,1);tick(A,A);leg(R,3);assert.deepEqual(m.at,[0,5]);assert.equal(m.orient,1);assert.equal(m.mirror,1);assert.equal(m.tail.length,4);leg(U,2);leg(R,1);leg(D,1);leg(L,1);assert.equal(m.reason,1);assert.equal(m.phase,2);
begin(8,1,1);tick(A,A);leg(U,1);leg(L,1);assert.equal(m.reason,2);assert.equal(m.phase,2);
begin(8,1,0);for(let i=0;i<1200;i++)tick();assert.equal(m.reason,4);
begin(8,1,1);for(let i=0;i<1400;i++)tick();assert.equal(m.phase,0);assert.equal(m.mode,0);tick(A,A);for(const [d,n] of routes[8])leg(d,n);assert.equal(m.phase,1);
begin(8,1,1);tick(B);assert.equal(m.guide,0);tick(B);assert.equal(m.guide,1);tick(A);tick(U);assert.equal(m.next,U);const a=m.age;tick(RESET);assert.equal(m.next,R);assert.equal(m.age,a);
/* Find a legal non-growing loop, then replay it via actual core input up to the move budget. */
begin(8,1,1);tick(A,A);
let found=false;
for(let n=0;n<10000&&!found;n++){const z=new Model(8,1,1);z.tick(A);const ds=[];for(let step=0;step<z.level.budget&&!z.phase;step++){
 const options=[L,R,U,D].filter(d=>d!==inverse.get(z.dir));const valid=[];
 for(const d of options){const q=Object.assign(Object.create(Model.prototype),z,{at:[...z.at],prev:[...z.prev],tail:[...z.tail]});q.tick(d);while(q.wait&&!q.phase)q.tick(0);if(!q.phase||q.reason===3)valid.push([d,q]);}
 if(!valid.length)break;
 const [d,q]=valid[rnd()%valid.length];ds.push(d);Object.assign(z,q);
 }if(z.phase===2&&z.reason===3){for(const d of ds){leg(d,1);}assert.equal(m.reason,3);found=true;}}
assert.ok(found,'natural step budget counterexample missing');
/* Independent random stress; compare all exported fields, including every tail coordinate and obstacle. */
for(let s=0;s<100;s++){begin(s%9,s%9===8,s%3!==0);tick(A,A);for(let k=0;k<360;k++){const a=rnd()%12,edge=a<4?1<<a:a===4?B:a===5?RESET:0;tick(edge,rnd()&63);if(m.phase&&k<350){begin(s%9,s%9===8,s%3!==0);tick(A,A);}}}
const p=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:128*1024*1024});assert.equal(p.status,0,p.stderr);
const lines=p.stdout.trim().split('\n');assert.equal(lines.length,records.length);for(let i=0;i<lines.length;i++)assert.equal(lines[i],records[i],'native-model trace '+i);
console.log('Klein Corridor: '+total+' transitions × 72 exported fields, native/WASM/independent reference exact; 9 real routes, true reversed seam and normal wrap, self/post/budget/native timeout losses, host untimed, buffer cancel and guide.');
