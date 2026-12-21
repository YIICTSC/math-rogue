export const authored=[{"seat":7,"stations":[0,4,12],"walls":[6,8],"needs":[1,2,0],"patience":3},{"seat":7,"stations":[10,4,1],"walls":[5,9],"needs":[2,0,1],"patience":3},{"seat":7,"stations":[0,14,4],"walls":[6,13],"needs":[0,1,2,1],"patience":3},{"seat":7,"stations":[10,4,14],"walls":[1,8],"needs":[2,1,0,2],"patience":3},{"seat":7,"stations":[4,0,14],"walls":[6,11],"needs":[1,2,1,0],"patience":2},{"seat":2,"stations":[10,14,8],"walls":[5,9],"needs":[0,1,0,2],"patience":2},{"seat":7,"stations":[14,10,4],"walls":[3,8],"needs":[2,0,1,2,1],"patience":2},{"seat":7,"stations":[0,14,4],"walls":[6,11],"needs":[1,0,2,0,1],"patience":2},{"seat":7,"stations":[0,4,12],"walls":[6,8],"needs":[1,2],"patience":3}];
export function travel(from,to,walls){
 const seen=new Set(),q=[[from,[]]];
 while(q.length){
  const [p,path]=q.shift();if(seen.has(p))continue;seen.add(p);
  if(p===to)return path;
  const neighbors=[[p%5>0?p-1:-1,1],[p%5<4?p+1:-1,2],[p>=5?p-5:-1,4],[p<10?p+5:-1,8]];
  for(const [dx,mask] of neighbors)if(dx>=0&&!(walls&(1<<dx)))q.push([dx,[...path,{at:dx,mask}]]);
 }throw Error('isolated tile '+from+'→'+to);
}
