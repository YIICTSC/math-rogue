import assert from 'node:assert/strict';
export const escortTrial={first:31,second:63,gate:23,finish:25,left:1,right:2,up:4,down:8,dash:16,wait:32};
export function escortDriver({host,hold,advance,reach}){
 const attr=key=>host.getAttribute('data-escort-'+key);
 const num=async key=>Number(await attr(key));
 const pups=async()=>((await attr('pups'))||'').split(',').filter(Boolean).map(v=>v.split('/').map(Number));
 const seek=(key,value)=>reach(async()=>await attr(key)===String(value),key+'='+value);
 async function drive(k,dash=false){
  const start=await num('leader'),end=start+({1:-1,2:1,4:-14,8:14}[k]||0);
  const drop=await hold(k|(dash?16:0));
  try{await seek('leader',end);}finally{await drop();}
  await advance(17);
 }
 async function gather(t=10){if(await num('phase')!==0)return;const end=await hold(32);try{await advance(t*34);}finally{await end();}await advance(17);}
 async function walk(steps,settle=true){for(const k of steps){await drive(k);if(settle)await gather();}}
 async function first(){await walk([2,2,4]);await seek('seen',1);await seek('cargo',1);}
 async function second(){await walk([8,2,2,2,2,8]);await seek('seen',3);await seek('cargo',2);}
 async function rim(){await walk([4,4,4,2,2]);await seek('leader',escortTrial.gate);assert.equal(await num('phase'),0);assert(await num('mat')<2,'tail has not entered mat');}
 async function finish(){await walk([2,2]);await gather(20);await seek('phase',1);await seek('mat',2);}
 async function gust(){await drive(2,true);await drive(2,true);}
 async function recover(){
  await walk([1,1]);await seek('cargo',1);assert.equal((await pups())[0][1],1);
 }

 async function solveStage(){
  await seek('phase',0);
  const map=(await attr('board')||'').split('');assert.equal(map.length,84,'read the current actual board');
  const targets=(await pups()).map(p=>p[0]);
  assert(targets.length>=2&&targets.length<=3);
  async function route(target){
   if(await num('phase')!==0)return;
   const start=await num('leader'),paths=new Map([[start,[]]]),todo=[start];
   for(const i of todo)for(const dir of [2,8,1,4]){
    const j=i+({1:-1,2:1,4:-14,8:14}[dir]??0);
    if(j<0||j>=map.length||map[j]==='#'||paths.has(j))continue;
    todo.push(j);paths.set(j,[...paths.get(i),dir]);
   }
   assert(paths.has(target),'target physically reachable '+target);
   for(const dir of paths.get(target)){
    if(await num('phase')!==0)break;
    await drive(dir);await gather();
   }
  }
  for(const p of targets)await route(p);
  await seek('seen',(1<<targets.length)-1);
  await route(23);await route(26);if(targets.length===3)await route(40);
  await gather(40);await seek('phase',1);await seek('mat',targets.length);
 }
 return {attr,num,pups,seek,drive,gather,walk,first,second,rim,finish,gust,recover,solveStage};
}
