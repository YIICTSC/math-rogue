import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const [native,portable,upstream]=process.argv.slice(2);
assert(native&&portable,'provide native and WASM artifacts');
const wm=new WebAssembly.Module(readFileSync(portable));assert.deepEqual(WebAssembly.Module.imports(wm),[]);
const h=new WebAssembly.Instance(wm).exports,g=i=>h.rh_get(i);
const rows=[],commands=[],snap=()=>Array.from({length:20},(_,i)=>g(i));
function run(c,a,b=0,d=0){
 commands.push([c,a,b,d].join(' '));if(c==='r')h.rh_start(a,b,d);else h.rh_step(a);
 rows.push(snap().join(',')+',');
}
const tick=(n,key=0)=>{for(let i=0;i<n;i++)run('t',key);};
const L=1,R=2,U=4,D=8,A=16,B=32;
function waitScore(){
 for(let i=0;i<150;i++){
  const s=snap();tick(1);
  if(g(11)!==s[11]||g(12)!==s[12]){
   let x=(s[4]+s[6])&255,y=(s[5]+s[7])&255;
   if(x<4||x+8>124)x=s[4];if(y<4||y+8>64)y=s[5];
   assert((x+3<12||x+3>=116)&&(y+3<12||y+3>=52),'only the inherited four 12×12 corners award points');
   return {right:x+3>=116,bottom:y+3>=52,ticks:g(3),deflected:s[16]};
  }
 }
 throw Error('No real goal while waiting');
}
run('r',0,1,3);assert.equal(g(18),4);
tick(1,B);assert.equal(g(2),1);assert.equal(g(13),1);
tick(3,D);assert.equal(g(9),29);
const good=waitScore();assert.deepEqual(good,{right:true,bottom:false,ticks:34,deflected:1});
assert.equal(g(2),3);assert.equal(g(11),1);assert.equal(g(12),0);
tick(20,B);assert.equal(g(11),1,'win is emitted exactly once after an authentic goal');
run('r',0,1,3);tick(1,B);
const loss=waitScore();assert.equal(loss.right,false);assert.equal(loss.bottom,true);
assert.equal(g(2),4);assert.equal(g(12),1);
run('r',1,0,3);tick(1,B);const upperLoss=waitScore();assert.equal(upperLoss.right,false);assert.equal(upperLoss.bottom,false);
run('r',1,0,3);tick(2,U);tick(1,B);const lowerWin=waitScore();assert.equal(lowerWin.right,true);assert.equal(lowerWin.bottom,true);
run('r',0,0,3);tick(119);assert.equal(g(13),0);tick(1);assert.equal(g(13),1);
tick(1,A);assert.equal(g(2),2);const resting=g(3);tick(10,U);assert.equal(g(3),resting);
tick(1,A);assert.equal(g(2),1);tick(1);assert.equal(g(3),resting+1);
run('r',0,0,3);tick(16,L);assert.equal(g(8),4);tick(18,R);assert.equal(g(8),22);
tick(16,U);assert.equal(g(9),4);tick(18,D);assert.equal(g(9),36);
const match=[];
const authoredShots=[[[2,3],[2,3],[0,3],[2,3]],[[0,-1],[0,-1],[0,-1],[0,-1]],[[0,3],[2,3],[0,3],[2,3]],[[2,3],[0,-1],[0,-1],[2,3]]];
for(let arena=0;arena<4;arena++){
 run('r',arena,0,3);
 for(let point=1;point<=4;point++){
  while(g(17)>0)tick(1);
  const [dx,dy]=authoredShots[arena][point-1];
  if(dx)tick(Math.abs(dx),dx<0?L:R);if(dy)tick(Math.abs(dy),dy<0?U:D);
  tick(1,B);
  const result=waitScore();
  assert(result.right,`stage ${arena} round ${point} authentic shot went to wrong goal`);
  assert.equal(g(11),point);assert.equal(g(12),0);
  assert.equal(g(2),point===4?3:0);
 }
 match.push({court:arena+1,goals:g(11),ticks:g(3)});
}
// A complete authored rally from the open court: bank twice, then time the charged B.
run('r',0,0,3);tick(1,B);
const powerRally=[8,8,8,8,0,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,0,0,0,4,0,0,4,0,0,4,0,0,4,0,0,4,4,4,4,4,4,4,4,4,4,0,8,8,8,8,8,0,0,0,0,0,0];
for(const mask of powerRally)tick(1,mask);
assert.equal(g(14),20);
tick(1,B);assert.equal(g(14),0);assert.equal(g(16),2);
assert.equal(g(6),10);assert.equal(g(7),0);
assert.equal(g(11)+g(12),0,'power shot is a puck action, not automatic points');
let r=54378;
for(let i=0;i<25;i++){
 run('r',i%4,i%2,i+93);
 for(let j=0;j<128;j++){
  r=(Math.imul(r,1664525)+1013904223)>>>0;tick(1,(r>>>25)&63);
  assert(g(8)>=4&&g(8)<=22&&g(9)>=4&&g(9)<=36);
  assert(g(4)>=4&&g(4)+8<=124&&g(5)>=4&&g(5)+8<=64);
 }
}
const processReport=spawnSync(native,{encoding:'utf8',input:commands.join('\n')+'\n',maxBuffer:10000000,timeout:20000});
assert.equal(processReport.status,0,processReport.stderr);const actual=processReport.stdout.trim().split('\n');assert.equal(actual.length,rows.length);
for(let i=0;i<actual.length;i++)assert.equal(actual[i],rows[i],commands[i]+' #'+i);
if(upstream){
 const m=JSON.parse(readFileSync('vendor/reverse-mermaid-hockey/UPSTREAM.json','utf8'));
 const lines=readFileSync(join(upstream,m.source.path),'utf8').split('\n');
 for(const [name,[first,last]] of Object.entries(m.source.excerpts))
  assert.equal(lines.slice(first-1,last).join('\n')+'\n',readFileSync('vendor/reverse-mermaid-hockey/'+name,'utf8'));
 console.log('PASS all 3 licensed puck-only extracts are identical to the pinned author source');
}
console.log(`PASS real four-corner scoring, true Rush win/loss, four full matches and ${rows.length} native/WASM snapshots`);
console.log(JSON.stringify(match));
