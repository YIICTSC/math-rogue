import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {compassCourses,compassWrong} from './fixtures/compass-turn-observatory-rush-driver.mjs';
// Independent JS oracle; authored physical input witness, no editing loaded data.
const authored=[{"board":"##########S.>..a.##.##..#.##..*..b.##...#c..##########","need":[1,3,2]},{"board":"##########a.<.#..##.#..>b.##.S.#...##...c*..##########","need":[3,0,2]},{"board":"##########S#*...a##...#...##>b..#.<##.#...c.##########","need":[2,1,0]},{"board":"##########..a..b.##S#.#.#.##>..<...##...*.c.##########","need":[1,0,2]},{"board":"##########a..#...##.#>..b.##S*.##..##..<..c.##########","need":[3,1,2]},{"board":"##########S>...#a##..#b.#.###*...<.##....c..##########","need":[1,2,3]},{"board":"##########.S.<.a.##*#.#...##..b.#>.##.....c.##########","need":[3,1,0]},{"board":"##########a..>..S##..#.#..##.<b*.#.##.....c.##########","need":[1,0,2]},{"board":"##########S>..a..##.#.##b.##.......##..##...##########","need":[1,2]}];
const [native,wasm]=process.argv.slice(2);
const bytes=await readFile(wasm),module=new WebAssembly.Module(bytes),c=new WebAssembly.Instance(module).exports;
assert.deepEqual(WebAssembly.Module.imports(module),[]);
assert(bytes.length>500&&bytes.length<5000);
let s,board,need,cmds=[],expected=[],wasmTape=[];
function boot(i,short=0,host=0){
 const room=short?8:i;({board,need}=authored[room]);
 s=[0,0,board.indexOf('S'),0,0,0,3,short&&!host?285:-1,0,0,0,0,need[0],83,0,room,need.length,0,-1,0,0];
 cmds.push([1,i,short,host]);c.turn_begin(i,short,host);record();
}
function record(){
 expected.push(s.join(','));wasmTape.push(s.map((_,i)=>c.turn_get(i)).join(','));
 assert.equal(wasmTape.at(-1),expected.at(-1),cmds.at(-1).join(' '));
}
function note(x){s[9]=x;s[10]++;}
function move(key){
 if(s[0])return;
 s[1]++;
 if(s[7]>=1&&!--s[7]){s[0]=3;note(8);return;}
 if(key===32){s[8]=1-s[8];note(6);return;}
 if(key===16){
  const station='abc'.indexOf(board[s[2]]);
  if(station<s[5]){note(5);return;}
  if(station>s[5]||s[3]!==need[station]){
   s[17]++;s[6]--;
   if(!s[6]){s[0]=2;note(7);}else note(4);
  }else{
   s[5]++;s[14]+=100;s[12]=need[s[5]]??-1;
   if(s[5]===need.length){s[0]=1;s[14]+=15*s[6];note(9);}else note(3);
  }
  return;
 }
 const dir=[4,2,8,1].indexOf(key);if(dir<0)return;
 const flip=(dir+s[3])%4,dest=s[2]+[-9,1,9,-1][flip];
 if(board[dest]==='#'||!board[dest]){note(5);return;}
 s[18]=s[2];s[2]=dest;s[11]++;s[13]=board[dest].charCodeAt(0);
 const q={'>':1,'<':3,'*':2}[board[dest]];
 if(q){s[19]=s[3];s[3]=(s[3]+q)%4;s[20]=s[3];s[4]++;note(2);}else note(1);
}
function tick(k=0){cmds.push([0,k,0,0]);move(k);assert.equal(c.turn_tick(k),s[0]);record();}
function list(q){for(const k of q){tick(k);tick(0);}}
for(let stage=0;stage<8;stage++){
 boot(stage);list(compassCourses[stage]);assert.deepEqual([s[0],s[5],s[14]],[1,3,345]);assert(s[4]>=2,'a whole survey actually moves the compass');
}
boot(0,1,1);list(compassCourses[8].slice(0,5));assert.deepEqual([s[0],s[3],s[4],s[5]],[0,1,1,1]);
list(compassCourses[8].slice(5,8));assert.deepEqual([s[2],s[3],s[4],s[5],s[19],s[20]],[11,2,2,1,1,2]);
for(let n=0;n<380;n++)tick();assert.deepEqual([s[0],s[7]],[0,-1]);
list(compassCourses[8].slice(8));assert.deepEqual([s[0],s[5],s[14]],[1,2,245]);
boot(0,1,1);tick(2);assert.equal(s[2],11);tick(2);assert.equal(s[2],11);assert.equal(s[4],1);
tick(32);for(let n=0;n<45;n++)tick();assert.deepEqual([s[3],s[4],s[5]],[1,1,0]);
boot(0,1,1);list(compassWrong);list([16]);assert.deepEqual([s[0],s[3],s[5],s[6],s[17]],[0,0,0,2,1]);
list([16,16]);assert.deepEqual([s[0],s[6]],[2,0]);
boot(0,1,0);for(let n=0;n<284;n++)tick();assert.equal(s[0],0);tick();assert.equal(s[0],3);
let seed=85377;const pr=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
for(let r=0;r<42;r++){
 boot(r%8,Number(r%3===0),Number(r%2===0));
 for(let j=0;j<380;j++)tick([0,0,1,2,4,8,16,32,9,12][pr()%10]);
}
const n=execFileSync(native,[],{input:cmds.map(t=>t.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:160*1024*1024}).trim().split('\n');
assert.deepEqual(n,expected,'exact native, WASM and independent oracle states');
console.log('PASS Compass actual entry, no same-tile/blocked spin, wrong bearing, departure/re-entry, eight full rooms and independent clocks '+expected.length+' frames / '+bytes.length+'B');
