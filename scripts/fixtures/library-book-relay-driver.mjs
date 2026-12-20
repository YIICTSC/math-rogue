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
export const libraryBookSave='learning-rogue:library-book-relay:v1';
export function bookRelayDriver({host,tap,reach,advance}){
 const attr=k=>host.getAttribute('data-ll-'+k), want=(k,v)=>reach(async()=>await attr(k)===String(v),'book relay '+k+'='+v);
 const num=async k=>{const value=await attr(k);if(value===null)throw Error('missing book relay metric '+k);return Number(value);};
 const press=async k=>{await tap(k,48);await advance(44);};
 const go=async seq=>{for(const k of seq)await press(k);};
 const firstA=async()=>{await go([2,16]);await want('cargo',1);await want('pickups',1);};
 const deliverShortA=async()=>{await go([2,2,16]);await want('done',1);await want('cargo',0);};
 const wrongShort=async()=>{await go([8,8,2,2,16]);await want('denied',1);await want('cargo',1);await want('done',0);};
 const secondDesk=async()=>{await go([8,8,1,1,16,2,2]);await want('tile',98);await want('cargo',2);await want('done',1);};
 const drive=async(beforeDelivery)=>{const map=await attr('tiles');if(!map)throw Error('missing real book map');
  const pos=await num('x')+12*await num('y');
  const plan=solveLibrary(map,await num('capacity'),{pos,bag:await num('cargo'),done:await num('done')});
  if(plan.cost>await num('steps'))throw Error('fixture exhausted real remaining steps');
  for(const k of plan.path){
   const before=await num(k<16?'moves':'event');
   const tile=await num('tile'),matching=k===16&&tile>=97&&tile<=99&&((await num('cargo'))&(1<<(tile-97)))!==0;
   if(matching&&beforeDelivery)await beforeDelivery();
   await press(k);
   const actual=await num(k<16?'moves':'event');
   if(actual!==before+1)throw Error('Library route control '+k+' recorded '+actual+' instead of '+(before+1)+' at '+await host.evaluate(e=>JSON.stringify({...e.dataset})));
   if(matching&&beforeDelivery){if(!await num('done'))throw Error('no matched-book receipt');return;}
  }
  await want('phase',1);
 };
 const finish=()=>drive();
 const firstMatching=before=>drive(before);
 return{attr,want,num,press,go,firstA,deliverShortA,wrongShort,secondDesk,finish,firstMatching};
}
