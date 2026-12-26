// Independent array/sequence model and shortest valid transfer planner.
export const BOARDS=[[[6,5,12],[4,3,2],[1,11,10],[9,8,7],[]],[[6,5,12],[4,3,2],[1],[11,10,9],[8,7]],[[6,5,4,11],[12,10],[3,2,7],[1],[9,8]],[[12,11,4],[6,5,3],[10,9,8],[2,1],[7]],[[6,5,4,12,11,10],[3,2,1],[9,8,7],[],[]],[[6,5,12,11],[4,3,10,9],[2,1,8,7],[],[]],[[6,5,4,9],[12,11,10,3],[2,7],[1],[8]],[[2,10,12],[11],[4,5,1],[8,9,3],[6,7]]];
export const LIMITS=[14,16,18,20,22,24,24,30];
export const FIELDS=['phase','ticks','level','trial','untimed','left','row','col','load','source','sourcePos','moves','limit','archives','pickups','cancels','rejects','started','score','event','reason','mixed','from','to','legal','active','lastCollapse','resumed','badArchive','badMismatch','badCapacity'];
const pop=m=>Number(!!(m&1))+Number(!!(m&2)),classOf=v=>v<=6?0:1,numberOf=v=>((v-1)%6)+1;
const sameDesc=(first,last)=>classOf(first)===classOf(last)&&numberOf(first)+1===numberOf(last);
const range=n=>Array.from({length:n},(_,i)=>i);
const seqs=[[6,5,4,3,2,1],[12,11,10,9,8,7]];
const clone=s=>({...s,piles:s.piles.map(a=>[...a]),marks:[...s.marks],held:[...s.held]});
export function decodeDice(raw){const s=Object.fromEntries(FIELDS.map((k,i)=>[k,+raw[i]]));return {...s,marks:raw.slice(32,37).map(Number),sizes:raw.slice(37,42).map(Number),piles:range(5).map(i=>raw.slice(42+8*i,42+8*i+Number(raw[37+i])).map(Number)),held:raw.slice(82,82+s.load).map(Number)};}
const vals=s=>s?s.split(',').map(Number):[];
export function unpackDiceAttrs(o){const s=Object.fromEntries(FIELDS.map(k=>[k,+o[k.toLowerCase()]]));return {...s,marks:vals(o.marks),sizes:vals(o.sizes),piles:(o.piles??'').split('|').map(vals),held:vals(o.held)};}
function reasonFor(s,bundle,src,dst){
 if(src===dst)return 4;
 const p=s.piles[dst],capacity=8-pop(s.marks[dst]);
 if(p.length+bundle.length>capacity)return 3;
 if(!p.length)return s.marks[dst]?1:0;
 return sameDesc(bundle[0],p[p.length-1])?0:2;
}
function allTransfers(s){let out=[];s.piles.forEach((p,i)=>p.forEach((_,j)=>{const suffix=p.slice(j);for(let d=0;d<5;d++)if(!reasonFor(s,suffix,i,d))out.push([i,j,d]);}));return out;}
function calc(s){s.sizes=s.piles.map(a=>a.length);s.load=s.held.length;s.archives=s.marks.reduce((n,m)=>n+pop(m),0);s.active=s.sizes.reduce((a,b)=>a+b,0)+s.load;s.legal=s.load?range(5).filter(d=>!reasonFor(s,s.held,s.source,d)).length:allTransfers(s).length;return s;}
export function beginDice(level,trial=0,untimed=0){return calc({phase:0,ticks:0,level,trial:+!!trial,untimed:+!!untimed,left:trial&&!untimed?375:-1,row:0,col:0,load:0,source:-1,sourcePos:-1,moves:0,limit:LIMITS[level],archives:0,pickups:0,cancels:0,rejects:0,started:0,score:0,event:0,reason:0,mixed:0,from:-1,to:-1,legal:0,active:12,lastCollapse:0,resumed:0,badArchive:0,badMismatch:0,badCapacity:0,piles:BOARDS[level].map(a=>[...a]),marks:[0,0,0,0,0],held:[]});}
function cursor(s){if(s.held.length)s.col=s.piles[s.row].length;else s.col=Math.max(0,Math.min(s.col,s.piles[s.row].length-1));}
function archive(s,row){s.lastCollapse=0;let p=s.piles[row];for(let group=0;group<2;group++){
 const pattern=seqs[group].join(',');
 for(let k=0;k<=p.length-6;k++)if(p.slice(k,k+6).join(',')===pattern){p=[...p.slice(0,k),...p.slice(k+6)];s.marks[row]|=1<<group;s.lastCollapse|=1<<group;break;}
 }s.piles[row]=p;}
export function oracleDice(s,mask){
 if(s.phase)return clone(s);let o=clone(s);o.event=0;o.ticks++;
 if(mask&16){
  if(!o.held.length){if(o.piles[o.row].length){o.source=o.row;o.sourcePos=o.col;[o.piles[o.row],o.held]=[o.piles[o.row].slice(0,o.col),o.piles[o.row].slice(o.col)];o.pickups++;o.started=1;o.event=2;cursor(o);}}
  else{
   const why=reasonFor(o,o.held,o.source,o.row);
   if(why){o.rejects++;o.event=6;if(why===1)o.badArchive++;else if(why===2)o.badMismatch++;else if(why===3)o.badCapacity++;}
   else{
    if(o.held.slice(1).some((v,i)=>!sameDesc(v,o.held[i])))o.mixed++;
    o.from=o.source;o.to=o.row;o.piles[o.row]=o.piles[o.row].concat(o.held);o.held=[];o.source=o.sourcePos=-1;o.moves++;archive(o,o.row);o.event=o.lastCollapse?4:3;o.col=o.piles[o.row].length-1;cursor(o);calc(o);
    if(o.archives===2){o.phase=1;o.score=Math.max(100,1000-25*o.moves);return o;}
    if(!o.legal){o.phase=2;o.reason=1;return o;}
    if(o.moves>=o.limit){o.phase=2;o.reason=2;return o;}
   }
  }
 }else if(mask&32){
  if(o.held.length){o.row=o.source;o.col=o.sourcePos;o.piles[o.row]=o.piles[o.row].concat(o.held);o.held=[];o.source=o.sourcePos=-1;o.cancels++;o.event=5;cursor(o);}
 }else if([4,8].includes(mask&12)){let r=o.row;o.row=Math.max(0,Math.min(4,o.row+((mask&4)?-1:1)));cursor(o);if(o.row!==r)o.event=1;}
 else if(!o.held.length&&[1,2].includes(mask&3)){let q=o.col;o.col+=mask&1?-1:1;cursor(o);if(o.col!==q)o.event=1;}
 if(o.left>=0){o.left=Math.max(0,o.left-1);if(!o.left){o.phase=3;o.reason=3;}}
 return calc(o);
}
// Whole board search is separate from the cursor controls; rows are symmetric
// for state-space purposes but each returned move keeps actual shelf indexes.
function transferred(s,[src,pos,dst]){const o=clone(s);const a=o.piles[src].slice(pos);o.piles[src]=o.piles[src].slice(0,pos);o.piles[dst]=o.piles[dst].concat(a);archive(o,dst);return calc(o);}
function key(s){return s.piles.map((a,i)=>s.marks[i]+':'+a.join('.')).sort().join('|');}
export function planDice(s){
 if(s.held.length)return {moves:null,explored:0};
 const q=[{state:s,moves:[]}],seen=new Set([key(s)]);
 for(let i=0;i<q.length;i++){const {state:o,moves}=q[i];if(o.archives===2)return {moves,explored:seen.size};
  for(const m of allTransfers(o)){const n=transferred(o,m),k=key(n);if(seen.has(k))continue;seen.add(k);q.push({state:n,moves:[...moves,m]});}}
 return {moves:null,explored:seen.size};
}
export function pickCommands(s,src,pos){let o=clone(s),seq=[];function press(k){seq.push(k);o=oracleDice(o,k);}
 while(o.row!==src)press(o.row<src?8:4);
 while(o.col!==pos)press(o.col<pos?2:1);
 press(16);return {state:o,seq};
}
export function destinationCommands(s,dst,place=true){let o=clone(s),seq=[];while(o.row!==dst){const k=o.row<dst?8:4;seq.push(k);o=oracleDice(o,k);}if(place){seq.push(16);o=oracleDice(o,16);}return {state:o,seq};}
export function diceCommands(s,moves){let o=clone(s),seq=[];for(const [src,pos,dst] of moves){const p=pickCommands(o,src,pos),d=destinationCommands(p.state,dst);seq.push(...p.seq,...d.seq);o=d.state;}return {state:o,seq};}
export function restoreOracle(s,checkpoint){return calc({...s,piles:checkpoint.piles.map(a=>[...a]),marks:checkpoint.marks.slice(),moves:checkpoint.moves,pickups:checkpoint.moves,mixed:checkpoint.mixed,started:1,resumed:1});}
export function assertDice(s,assert){
 const values=s.piles.flat().concat(s.held);
 assert.equal(new Set(values).size,values.length);assert(values.every(v=>Number.isInteger(v)&&v>=1&&v<=12));assert.equal(values.length+6*s.archives,12);
 assert.equal(s.active,values.length);assert.equal(s.load,s.held.length);assert.equal(s.sizes.join(','),s.piles.map(a=>a.length).join(','));
 for(let r=0;r<5;r++){assert(s.piles[r].length+pop(s.marks[r])<=8);assert(!seqs.some(q=>s.piles[r].some((_,j)=>s.piles[r].slice(j,j+6).join(',')===q.join(','))));}
 for(let cl=0;cl<2;cl++){const archives=s.marks.filter(m=>m&(1<<cl)).length;assert(archives<=1);assert.equal(values.filter(v=>classOf(v)===cl).length,archives?0:6);}
 assert(s.row>=0&&s.row<5);assert(s.col>=0&&(s.load?s.col===s.piles[s.row].length:s.col<Math.max(1,s.piles[s.row].length)));
 if(s.load)assert(s.source>=0&&s.source<5&&s.sourcePos===s.piles[s.source].length);else assert.equal(s.source,-1);
 if(s.phase===1)assert.equal(s.archives,2);if(s.phase===2&&s.reason===1)assert.equal(s.legal,0);
}
