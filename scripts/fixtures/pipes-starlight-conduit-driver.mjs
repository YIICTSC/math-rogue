import assert from 'node:assert/strict';
export const pipeSave='learning-rogue:pipes-starlight-conduit:v1';
export const pipeKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const boards=[{"n":5,"routes":[[0,1,2,3,4,9,8,7],[6,5,10,11,12,13,14,19,18],[17,16,15,20,21,22,23,24]]},{"n":5,"routes":[[4,9,14,19,24,23],[22,21,20,15,10,5,0],[1,2,3,8,13],[18,17,16,11,6,7,12]]},{"n":6,"routes":[[35,34,33,32,31,30,24,25],[26,27,28,29,23,22,21,20,19],[18,12,13,14,15,16,17,11,10,9],[8,7,6,0,1,2,3,4,5]]},{"n":6,"routes":[[30,24,18,12],[6,0,1,2],[3,4,5,11,17,23,29,35],[34,33,32,31,25,19,13,7,8,9],[10,16,22,28,27,26,20,14,15,21]]},{"n":7,"routes":[[6,5,4,3,2,1,0,7],[14,21,28,35,42,43,44,45,46,47],[48,41,34,27,20,13,12,11,10,9,8],[15,22,29,36,37,38,39,40,33],[26,19,18,17,16,23,30,31,32,25,24]]},{"n":7,"routes":[[48,41,34,27,20,13,6,5,12,19],[26,33,40,47,46,39,32,25,18],[11,4,3,10,17,24,31,38,45,44],[37,30,23,16,9,2,1,8,15,22,29],[36,43,42,35,28,21,14,7,0]]},{"n":8,"routes":[[56,57,58,59,60,61,62,63,55,47],[39,31,23,15,7,6,5,4,3,2,1],[0,8,16,24,32,40,48,49,50],[51,52,53,54,46,38,30,22,14,13,12,11],[10,9,17,25,33,41,42,43,44,45],[37,29,21,20,19,18,26,34,35,36,28,27]]},{"n":9,"routes":[[0,9,18,27,36,45,54,63,72,73,64,55,46],[37,28,19,10,1,2,11,20,29,38,47,56,65,74,75],[66,57,48,39,30,21,12,3,4,13,22,31],[40,49,58,67,76,77,68,59,50,41,32,23,14,5],[6,15,24,33,42,51,60,69,78,79,70,61,52],[43,34,25,16,7,8,17,26,35,44,53,62,71,80]]}];
export const shortBoard={"n":5,"routes":[[0,1,2,7,12],[4,9,14,19,24,23,22,21,20]]};
export function transform(cell,n,v){let x=cell%n,y=(cell/n)|0;if(v&4)x=n-1-x;for(let i=0;i<(v&3);i++)[x,y]=[n-1-y,x];return y*n+x;}
export const shortRoutes=v=>shortBoard.routes.map(route=>route.map(i=>transform(i,5,v)));
export function direction(a,z,n){const dx=z%n-a%n,dy=Math.floor(z/n)-Math.floor(a/n);assert.equal(Math.abs(dx)+Math.abs(dy),1,'orthogonal route');return dx===1?2:dx===-1?1:dy===1?8:4;}
export function pipeDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-pipe-'+k),n=async k=>Number(await value(k)),wait=(k,v)=>reach(async()=>await value(k)===String(v),k+'='+v);
 const press=async bit=>{const release=await hold(bit);try{await advance(34)}finally{await release()}await advance(34)};
 async function moveTo(cell){
  const size=await n('n');assert.equal(await n('active'),0,'move freely outside drawing');
  for(let i=0;i<24&&await n('cursor')!==cell;i++){
   const a=await n('cursor'),step=a%size<cell%size?2:a%size>cell%size?1:Math.floor(a/size)<Math.floor(cell/size)?8:4;
   await press(step);
  }
  assert.equal(await n('cursor'),cell);
 }
 async function select(cell){await moveTo(cell);await press(16);await reach(async()=>await n('active')>0,'selected matching endpoint');}
 async function stepTo(cell){const from=await n('cursor');await press(direction(from,cell,await n('n')));await wait('cursor',cell);}
 async function route(cells,prefix=cells.length){
  await select(cells[0]);for(let i=1;i<prefix;i++)await stepTo(cells[i]);
  if(prefix===cells.length&&await n('status')===0)await wait('active',0);
 }
 async function solve(routes){for(const r of routes)await route(r);await wait('status',1);}
 async function fail(variant=0){const p=[0,1,2,3,4].map(i=>transform(i,5,variant));await route(p,4);for(let i=0;i<3;i++)await press(direction(p[3],p[4],5));await wait('status',2);}
 return {value,n,wait,press,moveTo,select,stepTo,route,solve,fail,advance};
}
