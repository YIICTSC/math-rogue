import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const bin=await readFile(process.argv[2]||'public/arcade/little-rook-studio/core.wasm');
const {module,instance}=await WebAssembly.instantiate(bin);
assert.equal(WebAssembly.Module.imports(module).length,0);
const {lr_reset:reset,lr_cmd:cmd,lr_step:step,lr_read:r,lr_target:target}=instance.exports;
const at=s=>s.charCodeAt(0)-97+8*(8-Number(s[1]));
const grid=()=>Array.from({length:64},(_,i)=>r(i+64)?String.fromCharCode(r(i+64)):'.');
const fixed=(code,n=30)=>{for(let i=0;i<n;i++)code();};
const light=p=>p!=='.'&&p===p.toUpperCase();
function attack(g,a,b,isAttack){
 const [x,y]=[a%8,a>>3], [X,Y]=[b%8,b>>3];
 const dx=X-x,dy=Y-y,ax=Math.abs(dx),ay=Math.abs(dy),p=g[a],dest=g[b],d=light(p)?-1:1;
 if(a===b||p==='.')return false;
 if(p.toLowerCase()==='k')return Math.max(ax,ay)===1;
 if(p.toLowerCase()==='n')return ax*ay===2&&ax+ay===3;
 if(p.toLowerCase()==='p')return isAttack?ax===1&&dy===d:
  ax===1?dy===d&&dest!=='.'&&light(dest)!==light(p):
  ax===0&&dest==='.'&&(dy===d||(dy===2*d&&y===(d<0?6:1)&&g[a+8*d]==='.'));
 const diag=ax===ay,orth=dx===0||dy===0,t=p.toLowerCase();
 if(!(diag&&(t==='q'||t==='b')||orth&&(t==='q'||t==='r')))return false;
 const count=Math.max(ax,ay);
 return Array.from({length:count-1},(_,i)=>a+(i+1)*(Math.sign(dx)+8*Math.sign(dy))).every(i=>g[i]==='.');
}
const checked=(g,w)=>g.some((p,i)=>p!=='.'&&light(p)!==w&&attack(g,i,g.indexOf(w?'K':'k'),true));
function reference(g,a,b,w){
 if(g[a]==='.'||light(g[a])!==w||g[b]!=='.'&&(light(g[b])===w||g[b].toLowerCase()==='k')||!attack(g,a,b,false))return false;
 const x=g.slice();x[b]=x[a];x[a]='.';return !checked(x,w);
}
function cursor(n){
 for(let k=0;k<18&&r(5)!==n;k++){
  const now=r(5);cmd(now%8<n%8?2:now%8>n%8?1:(now>>3)<(n>>3)?8:4);
 }
 assert.equal(r(5),n);
}
const moves=(a,b)=>{cursor(at(a));cmd(16);assert.equal(r(6),at(a));cursor(at(b));cmd(16);};
const full=[['a1','a7'],['b4','b7'],['b3','d5'],['d6','a6'],['d3','f4'],['f4','f8'],['f3','f2'],['h3','h8'],['d1','d5'],['b3','h3']];
const short=[['e2','e5'],['e6','h6']];
let checkedSquares=0;
function verifyInitial(){
 const g=grid();assert.equal((g.join('').match(/K/g)??[]).length,1);assert.equal((g.join('').match(/k/g)??[]).length,1);
 assert.equal(checked(g,false),false,'side not to move must not start in check');
 assert.equal(checked(g,true),Boolean(r(18)));
 for(let src=0;src<64;src++)if(light(g[src])){
  cursor(src);cmd(16);assert.equal(r(6),src);
  for(let n=0;n<64;n++){assert.equal(!!target(n),reference(g,src,n,true),'independent legal oracle '+r(2)+' '+src+'→'+n);checkedSquares++;}
  cmd(32);
 }
}
reset(1,1);assert.equal(r(0),2);assert.equal(r(1),1);
const starting=grid();verifyInitial();fixed(step,900);assert.equal(r(10),0);assert.equal(r(11),0);
moves('e2','f2');assert.deepEqual(grid(),starting);assert.equal(r(16),1);assert.equal(r(11),0);assert.equal(r(17),0);assert.equal(r(7),4);
assert.equal(target(at('f2')),0);cmd(32);
moves('e1','d1');assert.equal(r(15),1);assert.equal(r(17),1);assert.equal(r(11),0);assert.equal(r(7),3);
cmd(64);const freeze=r(14);fixed(step);assert.equal(r(14),freeze);assert.equal(r(0),3);cmd(64);fixed(step);assert.deepEqual(grid(),starting);
moves(...short[0]);assert.equal(r(10),1);assert.equal(r(11),1);assert.equal(r(2),1);fixed(step);verifyInitial();
moves('f7','g8');assert.equal(r(16),2,'near-black king contact cannot be a legal escape');cmd(32);
moves('e6','e8');assert.equal(r(19),1,'mere check is not checkmate');assert.equal(r(0),2);assert.equal(r(10),1);fixed(step);
moves(...short[1]);assert.equal(r(0),4);assert.equal(r(10),2);assert.equal(r(4),1);
const g=grid();assert(checked(g,false));assert(!g.some((p,a)=>p!=='.'&&!light(p)&&g.some((_,b)=>reference(g,a,b,false))));
reset(1,0);cmd(16);cmd(16);assert.notDeepEqual(grid(),starting);
for(const [i,path] of full.entries()){
 assert.equal(r(2),i);verifyInitial();moves(...path);assert.equal(r(0),4,String(i)+' '+path);assert.equal(r(4),Math.min(i+2,10));
 if(r(8)===3)assert(checked(grid(),false),'true checkmate leaves reachable king attacked');
 cmd(16);
}
assert.equal(r(0),5);
reset(10,0);cmd(16);cmd(1);assert.equal(r(3),9);cmd(16);assert.equal(r(2),9);
reset(1,1);for(let i=0;i<4;i++){moves('e1','d1');fixed(step);assert.equal(r(15),i+1);}
assert.equal(r(0),7);assert.equal(r(10),0);assert.equal(r(11),0);
console.log(JSON.stringify({bytes:bin.length,imports:0,originalFull:10,distinctTrial:2,legalReferenceComparisons:checkedSquares,
 ownKingExposureRejected:true,mereCheckRejectedAsMate:true,offGoalAndIdleExcluded:true,firstAuthenticSolveOnly:true,pauseStable:true,unlocks:true}));
