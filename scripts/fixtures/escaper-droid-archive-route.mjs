const moves=[[0,-1,4],[-1,0,1],[0,1,8],[1,0,2]];
/** Path over public archive tiles. The browser still has to perform every legal button press. */
export function archiveRoute(rows,seed,target='exit'){
 const q=[{...seed,seen:new Set(),walk:[]}],seen=new Set(),w=rows[0].length;
 while(q.length){
  const s=q.shift(),sig=[s.x,s.y,s.ordinary,s.exitKey,s.ordinaryOpened,s.exitOpened,[...s.seen].sort().join(':')].join('/');
  if(seen.has(sig))continue;seen.add(sig);
  if(target==='exit'&&rows[s.y][s.x]==='E'&&s.ordinaryOpened&&s.exitOpened)return s.walk;
  if(target==='round'&&s.ordinary>seed.ordinary)return s.walk;
  if(target==='door'&&s.ordinaryOpened>seed.ordinaryOpened)return s.walk;
  if(target==='diamond'&&s.exitKey>seed.exitKey&&s.ordinaryOpened===seed.ordinaryOpened)return s.walk;
  for(const [dx,dy,mask] of moves){
   const x=s.x+dx,y=s.y+dy,k=rows[y]?.[x],i=y*w+x;
   if(!k||k==='#')continue;
   const n={...s,x,y,seen:new Set(s.seen),walk:[...s.walk,mask]};
   if(k==='E'&&!(n.ordinaryOpened&&n.exitOpened))continue;
   if(!n.seen.has(i)){
    if(k==='n'){if(n.ordinary===0||target==='diamond'||target==='round')continue;n.ordinary--;n.ordinaryOpened++;}
    else if(k==='f'){if(n.exitKey===0||target==='diamond'||target==='round')continue;n.exitKey--;n.exitOpened++;}
    else if(k==='o')n.ordinary++;
    else if(k==='p')n.exitKey++;
    if("nfop*".includes(k))n.seen.add(i);
   }
   q.push(n);
  }
 }
 throw Error('No valid '+target+' route from '+JSON.stringify(seed));
}
