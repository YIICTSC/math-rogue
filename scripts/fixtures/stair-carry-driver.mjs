// Independent discrete-occupancy oracle and state-space solver for the authored rooms.
export const LEVELS=[
  {
    "base": [
      6,
      1,
      1,
      1,
      1,
      1,
      3,
      3,
      3,
      3,
      3,
      3,
      3,
      3,
      3,
      6
    ],
    "boxes": [
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "start": 1,
    "exit": 14,
    "limit": 36,
    "beams": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "base": [
      6,
      2,
      2,
      2,
      1,
      1,
      1,
      1,
      1,
      3,
      3,
      3,
      3,
      3,
      3,
      6
    ],
    "boxes": [
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "start": 1,
    "exit": 14,
    "limit": 38,
    "beams": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "base": [
      6,
      1,
      1,
      1,
      1,
      3,
      3,
      1,
      1,
      1,
      1,
      3,
      3,
      3,
      3,
      6
    ],
    "boxes": [
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "start": 1,
    "exit": 14,
    "limit": 42,
    "beams": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "base": [
      6,
      1,
      1,
      1,
      1,
      1,
      1,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      6
    ],
    "boxes": [
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "start": 1,
    "exit": 14,
    "limit": 58,
    "beams": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "base": [
      6,
      1,
      1,
      1,
      2,
      2,
      2,
      1,
      1,
      1,
      4,
      4,
      4,
      4,
      4,
      6
    ],
    "boxes": [
      0,
      0,
      1,
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "start": 1,
    "exit": 14,
    "limit": 64,
    "beams": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0,
      0
    ]
  },
  {
    "base": [
      6,
      4,
      4,
      4,
      4,
      2,
      2,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      6
    ],
    "boxes": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      0
    ],
    "start": 14,
    "exit": 1,
    "limit": 45,
    "beams": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "base": [
      6,
      1,
      1,
      1,
      1,
      3,
      3,
      1,
      1,
      2,
      2,
      2,
      4,
      4,
      4,
      6
    ],
    "boxes": [
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      1,
      0,
      1,
      0,
      0,
      0,
      0,
      0
    ],
    "start": 1,
    "exit": 14,
    "limit": 48,
    "beams": [
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      0,
      0
    ]
  },
  {
    "base": [
      6,
      2,
      2,
      2,
      1,
      1,
      1,
      4,
      4,
      1,
      1,
      1,
      3,
      3,
      3,
      6
    ],
    "boxes": [
      0,
      0,
      1,
      0,
      1,
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0
    ],
    "start": 1,
    "exit": 14,
    "limit": 60,
    "beams": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  }
];
export const FIELDS=['phase','ticks','level','trial','untimed','left','x','face','held','height','moves','lifts','places','climbs','falls','exit','started','score','event','reason','limit','lastPlace','reclaims','carried','totalBlocks','start'];
export function decodeCarry(n){const q=Object.fromEntries(FIELDS.map((k,i)=>[k,Number(n[i])]));for(const [key,k] of [['base',32],['boxes',48],['placed',64],['beams',80]])q[key]=Array.from(n.slice(k,k+16),Number);return q;}
export function unpackCarryAttrs(obj){const s={};for(const k of FIELDS)s[k]=Number(obj[k.toLowerCase()]);for(const a of ['base','boxes','placed','beams'])s[a]=(obj[a]??'').split(',').map(Number);return s;}
const localCopy=s=>({...s,boxes:s.boxes.slice(),placed:s.placed.slice()});
// Oracle uses actual occupancy, not a duplicate surface-height lookup formula.
function world(s,x){if(x<1||x>14)return Array(7).fill('wall');const cells=Array(7).fill('');
 for(let j=7-s.base[x];j<7;j++)cells[j]='ground';
 let n=s.boxes[x];for(let j=6-s.base[x];n>0;n--,j--)cells[j]='crate';
 if(s.beams[x])cells[0]='rail';return cells;
}
function top(s,x){if(x<1||x>14)return 6;const a=world(s,x);let h=0;for(let y=6;y>=1&&a[y];y--)h++;return h;}
function fit(s,x,loaded){const cells=world(s,x),h=top(s,x),row=6-h;return x>0&&x<15&&row>=1&&!cells[row]&&(!loaded||!cells[row-1]);}
export function beginCarry(level,trial=0,untimed=0){
 const r=LEVELS[level],s={phase:0,ticks:0,level,trial:+!!trial,untimed:+!!untimed,left:trial&&!untimed?300:-1,x:r.start,face:r.start<r.exit?1:-1,held:0,height:0,moves:0,lifts:0,places:0,climbs:0,falls:0,exit:r.exit,started:0,score:0,event:0,reason:0,limit:r.limit,lastPlace:-1,reclaims:0,carried:0,totalBlocks:r.boxes.reduce((a,b)=>a+b,0),start:r.start,base:r.base.slice(),boxes:r.boxes.slice(),placed:Array(16).fill(0),beams:r.beams.slice()};s.height=top(s,s.x);return s;
}
export function oracleCarry(s,mask,planning=false){
 if(s.phase)return localCopy(s);const o=localCopy(s);o.ticks++;o.event=0;const h=top(o,o.x),oldx=o.x,oldf=o.face,load=o.held;
 let tx=o.x+o.face,th=top(o,tx);
 const inside=()=>tx>=1&&tx<=14;
 if(mask&16){
  const adjacent=inside()&&world(o,tx)[7-th]==='crate';
  if(!load&&adjacent&&th>=h&&th<=h+1&&fit(o,o.x,true)){o.boxes[tx]--;if(o.placed[tx]){o.placed[tx]--;o.reclaims++;}o.held=1;o.lifts++;o.event=3;}else o.event=7;
 }else if(mask&32){
  if(load&&inside()&&th<=h&&th<5){o.boxes[tx]++;o.placed[tx]++;o.held=0;o.places++;o.lastPlace=tx;o.event=4;}else o.event=7;
 }else if(mask&4){if(th===h+1&&fit(o,tx,load)){o.x=tx;o.climbs++;o.event=5;}else o.event=7;}
 else if(mask&8){o.face=-o.face;o.event=2;}
 else if([1,2].includes(mask&3)){
  o.face=mask&1?-1:1;tx=o.x+o.face;th=top(o,tx);
  if(th<=h&&fit(o,tx,load)){o.x=tx;o.event=1;if(th<h){o.falls+=h-th;o.event=6;}}else o.event=o.face!==oldf?2:7;
 }
 o.height=top(o,o.x);
 if(o.x!==oldx||o.face!==oldf||o.held!==load){o.moves++;o.started=1;if(load&&o.x!==oldx)o.carried++;}
 if(o.x===o.exit){o.phase=1;o.score=Math.max(100,1000-10*o.moves);}
 else if(!planning&&o.moves>=o.limit){o.phase=2;o.reason=1;}
 else if(!planning&&o.left>=0){o.left=Math.max(0,o.left-1);if(!o.left){o.phase=3;o.reason=2;}}
 return o;
}
function key(s){return [s.x,s.face,s.held,...s.boxes].join(',');}
export function planStairs(state,allowed=[1,2,4,8,16,32]){
 const q=[{state,inputs:[]}],seen=new Set([key(state)]);
 for(let i=0;i<q.length;i++){
  const {state:s,inputs}=q[i];if(s.x===s.exit)return {inputs,explored:seen.size};
  for(const mask of allowed){const n=oracleCarry(s,mask,true),k=key(n);if(seen.has(k))continue;seen.add(k);q.push({state:n,inputs:[...inputs,mask]});}
 }
 return {inputs:null,explored:seen.size};
}
export function assertCarryGeometry(s,assert){
 assert.equal(s.x>=1&&s.x<=14,true);assert.equal(s.height,top(s,s.x));assert(fit(s,s.x,s.held));assert.equal(s.boxes.reduce((a,b)=>a+b,0)+s.held,s.totalBlocks);
 for(let i=1;i<15;i++){assert(s.boxes[i]>=0&&s.placed[i]>=0&&s.placed[i]<=s.boxes[i]);assert(s.boxes[i]+s.base[i]<=5);}
 assert.equal(s.lifts-s.places,s.held);assert(s.moves<=s.limit||s.phase===1);
}
