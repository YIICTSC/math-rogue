/* Independent array/Set oracle and real input plans for the original puzzle. */
export const W=14,H=6,N=W*H,F=43,MAX=F+4*N,TIME=300;
export const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,MENU=64;
export const DIRECTIONS=[LEFT,RIGHT,UP,DOWN];
export const FIELDS='phase ticks level trial untimed left motion head tail moves limit got exit sample1 sample2 detach dug fallRounds fallCells crawlerFalls groups looseGroups looseCount lastFallGroups lastFallCells event reason overlay preview face blocked started score lastCut committed resumed initialSoil legal previewCount sampleCount detachGroups lastDetachCount lastDetachGroups'.split(' ');
export const BOARDS=[
 {
  "rows": [
   "......o.......",
   ".....oo.......",
   "#oooooo.......",
   "..............",
   "..............",
   "##############"
  ],
  "head": 16,
  "tail": 15,
  "sample": [
   31,
   32
  ],
  "exit": 58,
  "limit": 24
 },
 {
  "rows": [
   "..............",
   "..............",
   "#ooooooo......",
   "....o.........",
   "..............",
   "##############"
  ],
  "head": 17,
  "tail": 16,
  "sample": [
   32,
   34
  ],
  "exit": 56,
  "limit": 26
 },
 {
  "rows": [
   "..............",
   "........#.....",
   "#ooooooo......",
   ".......o......",
   "..............",
   "##############"
  ],
  "head": 17,
  "tail": 16,
  "sample": [
   30,
   35
  ],
  "exit": 59,
  "limit": 34
 },
 {
  "rows": [
   ".......o......",
   ".......o......",
   ".....oooooooo#",
   ".........o....",
   "..............",
   "##############"
  ],
  "head": 25,
  "tail": 26,
  "sample": [
   35,
   38
  ],
  "exit": 67,
  "limit": 32
 },
 {
  "rows": [
   ".........oo#..",
   ".........o....",
   "#oooooooooo.o#",
   "..............",
   "..............",
   "##############"
  ],
  "head": 19,
  "tail": 18,
  "sample": [
   31,
   36
  ],
  "exit": 57,
  "limit": 40
 },
 {
  "rows": [
   ".....o#.......",
   ".....o........",
   "#ooooo........",
   "..............",
   "...#..........",
   "##############"
  ],
  "head": 16,
  "tail": 15,
  "sample": [
   30,
   33
  ],
  "exit": 57,
  "limit": 36
 },
 {
  "rows": [
   "..............",
   ".......#......",
   "..oo.....o....",
   "#ooooooooo....",
   "..............",
   "##############"
  ],
  "head": 33,
  "tail": 32,
  "sample": [
   43,
   44
  ],
  "exit": 57,
  "limit": 24
 },
 {
  "rows": [
   "....o.........",
   "....o.........",
   "#ooooo..ooooo#",
   "....o....o....",
   "...#..........",
   "##############"
  ],
  "head": 21,
  "tail": 22,
  "sample": [
   36,
   38
  ],
  "exit": 66,
  "limit": 34
 }
];
export const PLANS=[[8,4,2,2,4,1,4,1,8],[2,8,2,2,4,1,1,4,1,1,1,1],[2,2,2,2,8,4,1,1,1,1,1,1,4,4,2,4,2,8],[1,1,8,1,4,1,2,2,2,2,4,4,1,4,2,8],[2,2,8,2,2,4,4,1,4,1,1,1,1,1,1,4,4,2,4,1,1],[2,2,2,1,1,8,2,2,4,1,1,1,1,4,4,2,4,1,8],[1,1,1,8,4,1,4,8],[2,2,8,1,4,2,2,2,4,4,1,4,8,8]];
export const xy=(i)=>[i%W,Math.floor(i/W)];
export function neighbor(p,d){const [x,y]=xy(p);const [dx,dy]=d===LEFT?[-1,0]:d===RIGHT?[1,0]:d===UP?[0,-1]:d===DOWN?[0,1]:[99,99];
 const i=x+dx,j=y+dy;return i>=0&&i<W&&j>=0&&j<H?j*W+i:-1;}
const adj=Array.from({length:N},(_,p)=>DIRECTIONS.map(d=>neighbor(p,d)).filter(i=>i>=0));
const count=a=>a.reduce((n,x)=>n+Number(!!x),0);
const indices=a=>new Set(a.flatMap((v,i)=>v?[i]:[]));
const bits=s=>Array.from({length:N},(_,i)=>+s.has(i));
/** Starting with all soil touching a fixed rock, propagate anchor connectivity
 * separately from connected group counting. No native code or order reused. */
export function analyzeSoil(rock,earth){
 const occupied=indices(earth),fixed=indices(rock);
 const anchored=new Set([...occupied].filter(p=>adj[p].some(n=>fixed.has(n))));
 for(const p of anchored)for(const n of adj[p])if(occupied.has(n))anchored.add(n);
 const remaining=new Set(occupied),components=[];
 while(remaining.size){
  const [p]=remaining;const component=new Set([p]);remaining.delete(p);
  for(const member of component)for(const n of adj[member])if(remaining.delete(n))component.add(n);
  components.push({cells:[...component].sort((a,b)=>a-b),anchored:anchored.has(p)});
 }
 const loose=components.filter(c=>!c.anchored);
 return {support:bits(anchored),groups:components.length,looseGroups:loose.length,looseCount:loose.reduce((n,c)=>n+c.cells.length,0),components,loose};
}
function update(s){
 const {support,groups,looseGroups,looseCount}=analyzeSoil(s.rock,s.earth);
 Object.assign(s,{support,groups,looseGroups,looseCount,legal:adj[s.head].filter(q=>!s.rock[q]).length,predict:Array(N).fill(0),previewCount:0,sampleCount:(s.got&1)+((s.got>>1)&1)});
 if(s.preview&&!s.phase&&!s.motion){const q=neighbor(s.head,s.face);if(q>=0&&s.earth[q]){
  const copy=s.earth.slice();copy[q]=0;const a=analyzeSoil(s.rock,copy);s.predict=copy.map((v,i)=>v&&!a.support[i]?1:0);s.previewCount=count(s.predict);s.predict[q]=2;
 }}
 s.left=s.trial&&!s.untimed?TIME-s.ticks:-1;return s;
}
export function beginSoil(level=0,trial=1,untimed=1){
 const b=BOARDS[level],grid=b.rows.join(''),rock=[...grid].map(c=>+(c==='#')),earth=[...grid].map(c=>+(c==='o'));
 const s=Object.fromEntries(FIELDS.map(k=>[k,0]));Object.assign(s,{level,trial,untimed,head:b.head,tail:b.tail,limit:b.limit,exit:b.exit,sample1:b.sample[0],sample2:b.sample[1],face:RIGHT,lastCut:-1,initialSoil:count(earth),rock,earth});
 return update(s);
}
function done(s,phase,reason){s.phase=phase;s.reason=reason;s.event=6;s.motion=0;if(phase===1)s.score=Math.max(100,1000-20*s.moves);}
function soilCanFall(s){const p=neighbor(s.head,DOWN),q=neighbor(s.tail,DOWN);return p>=0&&q>=0&&!s.rock[p]&&!s.rock[q]&&!s.earth[p]&&!s.earth[q];}
export function oracleSoil(previous,mask){
 const s={...previous,earth:previous.earth.slice()};if(s.phase)return s;s.ticks++;s.event=0;
 if(s.trial&&!s.untimed&&s.ticks>=TIME){done(s,3,3);return update(s);}
 if(s.motion===1){
  const a=analyzeSoil(s.rock,s.earth);if(!a.looseCount){s.motion=2;s.event=3;}
  else{
   const next=indices(a.support);
   for(const group of a.loose)for(const p of group.cells){const d=neighbor(p,DOWN);if(d<0||s.rock[d]||next.has(d))throw Error('independent impossible unsupported intersection');next.add(d);}
   s.earth=bits(next);s.fallRounds++;s.fallCells+=a.looseCount;s.lastFallGroups=a.looseGroups;s.lastFallCells=a.looseCount;s.event=2;
   if(s.earth[s.head]||s.earth[s.tail])done(s,2,1);
  }return update(s);
 }
 if(s.motion===2){
  if(soilCanFall(s)){s.head+=W;s.tail+=W;s.crawlerFalls++;s.event=4;}
  else{
   if(s.head===s.sample1)s.got|=1;if(s.head===s.sample2)s.got|=2;s.motion=0;s.committed=s.moves;s.event=5;
   if(s.head===s.exit&&s.got===3&&s.detach)done(s,1,0);else if(s.moves>=s.limit)done(s,2,2);else if(!s.legal)done(s,2,4);
  }return update(s);
 }
 if(mask&B){s.overlay^=1;s.event=7;return update(s);}
 if(mask&A){s.preview^=1;s.event=8;return update(s);}
 const k=DIRECTIONS.find(d=>mask&d);if(!k){s.left=s.trial&&!s.untimed?TIME-s.ticks:-1;return s;}
 const q=neighbor(s.head,k);s.face=k;
 if(q<0||s.rock[q]){s.blocked++;s.event=9;return update(s);}
 s.lastCut=-1;s.lastDetachCount=s.lastDetachGroups=s.lastFallGroups=s.lastFallCells=0;
 if(s.earth[q]){s.earth[q]=0;s.lastCut=q;s.dug++;}
 s.tail=s.head;s.head=q;s.moves++;s.started=1;s.motion=1;s.event=1;update(s);
 if(s.lastCut>=0&&s.looseCount){s.detach++;s.detachGroups+=s.looseGroups;s.lastDetachCount=s.looseCount;s.lastDetachGroups=s.looseGroups;}
 return s;
}
export function assertSoil(s,assert){
 for(const a of [s.rock,s.earth,s.support]){assert.equal(a.length,N);assert(a.every(v=>v===0||v===1));}
 assert(s.rock.every((v,i)=>!v||!s.earth[i]));assert.equal(count(s.earth)+s.dug,s.initialSoil);
 assert(adj[s.head].includes(s.tail),'connected two segments');
 assert.equal(s.sampleCount,(s.got&1)+((s.got>>1)&1));
 if(!s.phase){assert(!s.rock[s.head]&&!s.rock[s.tail]&&!s.earth[s.head]&&!s.earth[s.tail]);if(!s.motion){assert.equal(s.looseCount,0);assert(!soilCanFall(s));assert.equal(s.committed,s.moves);}}
 if(s.phase===1){assert.equal(s.got,3);assert.equal(s.head,s.exit);assert(s.detach>0);assert.equal(s.committed,s.moves);}
 assert.deepEqual(s.support,analyzeSoil(s.rock,s.earth).support);
}
export function settleSoil(s,key){const states=[];let next=oracleSoil(s,key);states.push(next);
 for(let i=0;next.motion&&!next.phase;i++){if(i>2*H+3)throw Error('settling not converged');next=oracleSoil(next,0);states.push(next);}
 return {state:next,masks:[key,...Array(states.length-1).fill(0)],states};
}
export function unpackSoilAttrs(d){
 const s=Object.fromEntries(FIELDS.map(k=>[k,Number(d[k.toLowerCase()])]));
 return {...s,...Object.fromEntries(['rock','earth','support','predict'].map(k=>[k,[...d[k]].map(Number)]))};
}
export function decodeSoil(a){const s=Object.fromEntries(FIELDS.map((k,i)=>[k,a[i]]));return {...s,...Object.fromEntries(['rock','earth','support','predict'].map((k,i)=>[k,a.slice(F+N*i,F+N*(i+1))]))};}
export const vector=s=>[...FIELDS.map(k=>s[k]),...s.rock,...s.earth,...s.support,...s.predict];
export const readSoilCore=c=>decodeSoil(Array.from({length:MAX},(_,i)=>c.soil_get(i)));
/** Enumerate all physically distinct pre-detachment stable states reachable
 * from the initial board, bounded by the authored natural move limit.
 * No sample can be claimed while the crawler is in flight. */
export function preDetachReach(level=0){
 const initial=beginSoil(level),queue=[initial],seen=new Set(),sites=new Set();let readBits=0;
 const k=s=>s.earth.join('')+':'+s.head+','+s.tail+','+s.got;
 seen.add(k(initial));for(let i=0;i<queue.length;i++){
  const s=queue[i];for(const d of DIRECTIONS){if(s.moves>=s.limit)continue;
   const z=settleSoil(s,d).state;if(z.phase===2||z.detach||z.moves===s.moves)continue;
   sites.add(z.head);readBits|=z.got;const key=k(z);if(!seen.has(key)){seen.add(key);queue.push(z);}
  }
 }
 return {count:seen.size,readBits,sites};
}
