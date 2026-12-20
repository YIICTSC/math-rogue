export const solveLibrary=function(map, capacity, initial) {
 const W=12, H=5, moves=[[1,-1,0],[2,1,0],[4,0,-1],[8,0,1]];
 const goal=[...'abc'].reduce((b,c,i)=>b|(map.includes(c)?1<<i:0),0);
 const start=initial??{pos:map.indexOf('@'),bag:0,done:0};const q=[{...start,cost:0,path:[]}],best=new Map();
 const pop=n=>((n&1) + ((n>>1)&1) + ((n>>2)&1));
 let bestPath=null;
 for(let i=0;i<q.length;i++){
  const {pos,bag,done,cost,path}=q[i], key=[pos,bag,done].join('/');
  if (best.has(key)&&best.get(key)<=cost)continue;
  best.set(key,cost);
  if(done===goal){if(bestPath===null||cost<bestPath.cost)bestPath={path,cost};continue;}
  if(bestPath&&cost>=bestPath.cost)continue;
  const t=map[pos],book='ABC'.indexOf(t),desk='abc'.indexOf(t);
  function put(p,b,d,key,delta=0){q.push({pos:p,bag:b,done:d,cost:cost+delta,path:[...path,key]});}
  if(book>=0&&!((bag|done)&(1<<book))&&pop(bag)<capacity)put(pos,bag|(1<<book),done,16);
  if(desk>=0&&(bag&(1<<desk)))put(pos,bag&~(1<<desk),done|(1<<desk),16);
  const x=pos%W,y=Math.floor(pos/W);
  for(const [k,dx,dy] of moves){const nx=x+dx,ny=y+dy;if(nx<0||nx>=W||ny<0||ny>=H)continue;const next=nx+ny*W;if(map[next]!=='#')put(next,bag,done,k,1);}
 }
 if(!bestPath)throw Error('No delivery route');return bestPath;
};
export const controlKey={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
