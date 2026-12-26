// Independent reference: authored paper-pattern puzzle, not upstream code.
export const courses=[{"ring":[2,1,1,2,5],"deck":[0,3,1,0,4,2,0,3],"park":-1,"cap":7,"budget":5,"target":3,"chain":2,"folds":2,"finish":3,"held":0,"swap":0,"wrap":0},{"ring":[3,2,1,5,2,3,6],"deck":[1,0,2,1,0,4,3,0,2],"park":-1,"cap":8,"budget":8,"target":4,"chain":3,"folds":3,"finish":4,"held":1,"swap":0,"wrap":0},{"ring":[1,2,3,6,3,2,1],"deck":[0,3,0,2,4,1,0,3],"park":5,"cap":9,"budget":7,"target":4,"chain":3,"folds":3,"finish":3,"held":1,"swap":0,"wrap":1},{"ring":[2,1,5,2,6,3,2,2,3,4],"deck":[1,0,0,3,0,1,2,4,0,3,2],"park":-1,"cap":11,"budget":11,"target":4,"chain":2,"folds":4,"finish":5,"held":1,"swap":1,"wrap":0},{"ring":[4,3,2,1,5,2,3,4,6],"deck":[1,0,2,0,3,1,4,0,2,3],"park":-1,"cap":10,"budget":9,"target":5,"chain":4,"folds":4,"finish":3,"held":1,"swap":0,"wrap":0},{"ring":[2,1,1,2,0,4,3,3,4,6],"deck":[0,5,1,0,3,2,4,0,5,2],"park":-1,"cap":11,"budget":9,"target":5,"chain":2,"folds":4,"finish":3,"held":1,"swap":0,"wrap":0},{"ring":[4,3,2,1,5,2,3,4,6],"deck":[0,2,0,1,3,4,0,2,5],"park":1,"cap":10,"budget":8,"target":5,"chain":4,"folds":4,"finish":3,"held":1,"swap":1,"wrap":0},{"ring":[5,4,3,2,7,3,4,5,6,2,1,1,2,6],"deck":[0,0,1,2,3,0,4,1,5,0,6,2],"park":2,"cap":15,"budget":11,"target":7,"chain":5,"folds":7,"finish":4,"held":1,"swap":1,"wrap":0},{"ring":[3,2,1,5,2,3,6],"deck":[1,0,2,1,0,4,3,0,2],"park":-1,"cap":8,"budget":8,"target":4,"chain":3,"folds":3,"finish":4,"held":1,"swap":0,"wrap":0}];
export const plans=[[[2,16]],[[3,32],[3,16],[3,16],[0,4],[0,16]],[[0,16],[0,4],[0,16]],[[2,32],[2,16],[2,16],[4,16],[1,32],[1,4],[1,16]],[[4,32],[4,16],[4,16],[0,4],[0,16]],[[4,32],[2,4],[2,16],[3,16]],[[4,32],[4,16],[0,4],[0,16]],[[4,32],[4,16],[3,16],[0,4],[0,16]],[[3,32],[3,16],[3,16],[0,4],[0,16]]];
export const fields=['phase','level','trial','age','cursor','count','capacity','budget','moves','remaining','target','goalchain','goalfolds','finish','goalheld','goalswaps','goalwraps','park','source','draw','next','next2','packets','placed','heldplaced','removed','swaps','lastchain','maxchain','crafted','folds','wraps','score','stars','reason','event','invalid','preview','previewrank','previewwraps','qualified','clearready'];
const mod=(x,n)=>n?((x%n)+n)%n:0;
export function foldPaper(input,index){
 let ring=[...input],cursor=index,chain=0,created=0,wraps=0,points=0;
 while(ring.length>=3){
  const left=mod(cursor-1,ring.length),right=mod(cursor+1,ring.length),a=ring[left],b=ring[right],middle=ring[cursor];
  if(a!==b||a<1||a>=7||(middle!==0&&middle!==a))break;
  if(left>cursor||right<cursor)wraps++;
  const tokens=ring.map((rank,j)=>({rank:j===cursor?a+1:rank,keep:j!==left&&j!==right,center:j===cursor})).filter(t=>t.keep);
  cursor=tokens.findIndex(t=>t.center);ring=tokens.map(t=>t.rank);chain++;created=Math.max(created,a+1);points+=40*(a+1)+15*(chain-1);
 }
 return {ring,cursor,chain,created,wraps,points};
}
export function goal(s){return s.crafted>=s.target&&s.maxchain>=s.goalchain&&s.folds>=s.goalfolds&&s.count<=s.finish&&s.heldplaced>=s.goalheld&&s.swaps>=s.goalswaps&&s.wraps>=s.goalwraps;}
function inspect(s){
 s.count=s.ring.length;s.remaining=Math.max(0,s.budget-s.moves);s.next=s.deck[s.draw]??-1;s.next2=s.deck[s.draw+1]??-1;s.clearready=+goal(s);
 s.preview=s.previewrank=s.previewwraps=0;
 if(s.phase===0&&s.count<16&&(s.source?s.park:s.next)===0){
  const ring=s.ring.slice();ring.splice(s.cursor,0,0);const b=foldPaper(ring,s.cursor);Object.assign(s,{preview:b.chain,previewrank:b.created,previewwraps:b.wraps});
 }
 return s;
}
export function make(level,trial){
 level=Math.max(0,Math.min(7,level));const c=courses[trial?8:level],s=Object.fromEntries(fields.map(k=>[k,0]));
 Object.assign(s,{level,trial:+!!trial,count:c.ring.length,ring:[...c.ring],deck:[...c.deck],park:c.park,capacity:c.cap,budget:c.budget,target:c.target,goalchain:c.chain,goalfolds:c.folds,finish:c.finish,goalheld:c.held,goalswaps:c.swap,goalwraps:c.wrap,packets:c.deck.length});return inspect(s);
}
export function tick(previous,edge){
 const s={...previous,ring:[...previous.ring]};edge&=63;if(s.phase||!edge)return s;
 s.age=Math.min(10_000_000,s.age+1);s.event=0;
 if(edge&1){s.cursor=mod(s.cursor-1,s.count);return inspect(s);}
 if(edge&2){s.cursor=mod(s.cursor+1,s.count);return inspect(s);}
 if(edge&12){s.source=s.park>=0?1-s.source:0;if(s.park>=0)s.event=5;return inspect(s);}
 if(edge&32){
  const i=s.cursor,removed=s.ring[i];if(!s.count||removed===s.park){s.invalid++;s.event=6;return inspect(s);}
  if(s.park===-1){s.ring.splice(i,1);s.cursor=mod(i,s.ring.length);s.removed++;s.event=3;}else{s.ring[i]=s.park;s.swaps++;s.event=4;}
  s.park=removed;s.moves++;s.lastchain=0;
 }else if(edge&16){
  const token=s.source?s.park:s.deck[s.draw];if(token===undefined||token<0||s.count>=16){s.invalid++;s.event=6;return inspect(s);}
  if(s.source===1){s.heldplaced++;s.park=-1;s.source=0;}else s.draw++;
  s.ring.splice(s.cursor,0,token);s.moves++;s.placed++;s.score+=10;s.lastchain=0;s.event=1;
  if(token===0){const b=foldPaper(s.ring,s.cursor);Object.assign(s,{ring:b.ring,cursor:b.cursor,lastchain:b.chain,maxchain:Math.max(s.maxchain,b.chain),crafted:Math.max(s.crafted,b.created),folds:s.folds+b.chain,wraps:s.wraps+b.wraps,score:s.score+b.points});if(b.chain)s.event=2;}
 }else return inspect(s);
 s.qualified=1;s.count=s.ring.length;
 if(s.count>s.capacity){s.phase=2;s.reason=1;s.event=8;}
 else if(goal(s)){s.phase=1;s.stars=s.moves*3<=s.budget*2?3:s.moves<s.budget?2:1;s.score+=100+(s.budget-s.moves)*15;s.event=7;}
 else if(s.moves>=s.budget){s.phase=2;s.reason=2;s.event=8;}
 return inspect(s);
}
export const vector=s=>[...fields.map(k=>s[k]),...Array.from({length:16},(_,i)=>s.ring[i]??-1),...Array.from({length:12},(_,i)=>s.deck[i]??-1)];
