
import assert from 'node:assert/strict';
export function beaconSnapshot(c){
 return [...Array.from({length:25},(_,i)=>c.ut_get(i)),
 ...Array.from({length:63},(_,i)=>[c.ut_terrain(i%9,Math.floor(i/9)),c.ut_cost(i%9,Math.floor(i/9))]).flat(),
 ...Array.from({length:24},(_,i)=>c.ut_unit(Math.floor(i/6),i%6))];
}
const xy=i=>[i%9,Math.floor(i/9)],at=(x,y)=>x+y*9;
export function referenceReach(c,who,override){
 const sx=c.ut_unit(who,0),sy=c.ut_unit(who,1),budget=override??c.ut_unit(who,3);
 const distances=Array(63).fill(127),locked=new Set();
 for(let i=0;i<4;i++)if(c.ut_unit(i,2)>0&&(i<2)!==(who<2))locked.add(at(c.ut_unit(i,0),c.ut_unit(i,1)));
 const pool=[at(sx,sy)];distances[pool[0]]=0;
 while(pool.length){
  pool.sort((a,b)=>distances[b]-distances[a]);const i=pool.pop(),[x,y]=xy(i);
  for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
   if(a<0||a>8||b<0||b>6)continue;
   const n=at(a,b),v=c.ut_terrain(a,b);if(v>=4||locked.has(n))continue;
   const candidate=distances[i]+[1,1,2,3][v];
   if(candidate<=budget&&candidate<distances[n]){distances[n]=candidate;pool.push(n);}
  }
 }
 return distances;
}
export function winBeacon(c,level,trial){
 c.ut_begin(level,trial?1:0);
 const tape=[];
 const push=m=>{tape.push(m);return c.ut_input(m);};
 const move=(x,y)=>{
  while(c.ut_get(1)<x)push(2);while(c.ut_get(1)>x)push(1);
  while(c.ut_get(2)<y)push(4);while(c.ut_get(2)>y)push(3);
 };
 const unit=i=>[c.ut_unit(i,0),c.ut_unit(i,1)];
 const occupied=(x,y)=>[0,1,2,3].some(i=>c.ut_unit(i,2)>0&&c.ut_unit(i,0)===x&&c.ut_unit(i,1)===y);
 const burnEnemy=()=>{
  const empty=Array.from({length:63},(_,i)=>xy(i)).find(([x,y])=>!occupied(x,y));
  move(...empty);push(5);assert.equal(c.ut_get(0),3);push(5);assert.equal(c.ut_get(0),4);
  tape.push(0);for(let n=0;n<30&&c.ut_get(0)===4;n++)c.ut_tick();
 };
 // Reverse Dijkstra from the goal, with cost of entering each destination square.
 const fromGoal=(goal,who)=>{
  const ds=Array(63).fill(1000);ds[goal]=0;const open=[goal];
  const enemies=new Set([2,3].filter(i=>c.ut_unit(i,2)>0).map(i=>at(...unit(i))));
  if(enemies.has(goal))enemies.delete(goal);
  while(open.length){
   open.sort((a,b)=>ds[b]-ds[a]);const i=open.pop(),[x,y]=xy(i);
   const cost=[1,1,2,3,1000,1000][c.ut_terrain(x,y)];
   for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
    if(a<0||a>8||b<0||b>6||c.ut_terrain(a,b)>=4)continue;
    const j=at(a,b);if(enemies.has(j))continue;
    if(ds[i]+cost<ds[j]){ds[j]=ds[i]+cost;open.push(j);}
   }
  }
  return ds;
 };
 for(let t=0;t<13&&c.ut_get(0)===0;t++){
  const who=c.ut_unit(0,2)>0?0:1;
  if(c.ut_unit(who,2)<=0){break;}
  move(...unit(who));push(5);assert.equal(c.ut_get(0),1);
  const available=[];
  for(let i=0;i<63;i++){
   const [x,y]=xy(i),cur=at(...unit(who));
   if(c.ut_cost(x,y)<127&&(!occupied(x,y)||i===cur))available.push(i);
  }
  let goal=0,ds=[],min=1001;
  for(let i=0;i<c.ut_get(9);i++){
   if(c.ut_get(10)&(1<<i))continue;
   const q=c.ut_get(11+i),d=fromGoal(q,who),z=d[at(...unit(who))];
   if(z<min){goal=q;ds=d;min=z;}
  }
  assert(ds.length,'no playable route to any unlit beacon stage '+level);
  available.sort((a,b)=>ds[a]-ds[b]||(a===goal?-1:b===goal?1:0));
  move(...xy(available[0]));push(5);assert.equal(c.ut_get(0),2);
  // The action menu prioritizes lighting. Otherwise ring an adjacent fog creature, or wait.
  push(5);
  if(c.ut_get(0)===5)return {tape,score:c.ut_get(19),turn:c.ut_get(4),moves:c.ut_get(15),lamps:c.ut_get(10)};
  burnEnemy();
 }
 throw Error('Field route unfinished stage '+level+' trial='+trial+' turn='+c.ut_get(4)+' cursor='+c.ut_get(1)+','+c.ut_get(2)+' lamps='+c.ut_get(10));
}
export function loseBeacon(c){
 c.ut_begin(0,1);const tape=[];
 for(let n=0;n<3;n++){
  for(const m of [1,5,5]){if(m===1&&c.ut_get(1)===0)continue;tape.push(m);c.ut_input(m);}
  assert.equal(c.ut_get(0),4);tape.push(0);for(let k=0;k<30&&c.ut_get(0)===4;k++)c.ut_tick();
 }
 assert.equal(c.ut_get(0),6);return tape;
}
