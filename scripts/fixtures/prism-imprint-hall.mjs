export const halls=[
  {
    "name": "朝の渡り廊下",
    "kana": "あさの わたりろうか",
    "en": "Morning Walkway",
    "g": [
      {
        "x": 35,
        "lane": 0,
        "gap": 2,
        "period": 26,
        "offset": 0
      },
      {
        "x": 73,
        "lane": 2,
        "gap": 0,
        "period": 32,
        "offset": 14
      }
    ]
  },
  {
    "name": "雨の保管庫",
    "kana": "あめの ほかんこ",
    "en": "Rain Archive",
    "g": [
      {
        "x": 29,
        "lane": 2,
        "gap": 1,
        "period": 23,
        "offset": 16
      },
      {
        "x": 63,
        "lane": 0,
        "gap": 2,
        "period": 28,
        "offset": 6
      },
      {
        "x": 95,
        "lane": 1,
        "gap": 0,
        "period": 25,
        "offset": 2
      }
    ]
  },
  {
    "name": "青葉の観測室",
    "kana": "あおばの かんそくしつ",
    "en": "Leaf Observatory",
    "g": [
      {
        "x": 31,
        "lane": 1,
        "gap": 0,
        "period": 34,
        "offset": 28
      },
      {
        "x": 61,
        "lane": 0,
        "gap": 1,
        "period": 24,
        "offset": 13
      },
      {
        "x": 91,
        "lane": 2,
        "gap": 1,
        "period": 29,
        "offset": 0
      }
    ]
  },
  {
    "name": "風の画材棚",
    "kana": "かぜの がざいだな",
    "en": "Wind Cabinet",
    "g": [
      {
        "x": 27,
        "lane": 2,
        "gap": 0,
        "period": 27,
        "offset": 27
      },
      {
        "x": 57,
        "lane": 1,
        "gap": 2,
        "period": 25,
        "offset": 14
      },
      {
        "x": 87,
        "lane": 0,
        "gap": 1,
        "period": 20,
        "offset": 5
      }
    ]
  },
  {
    "name": "雪あかりの間",
    "kana": "ゆきあかりの ま",
    "en": "Snowlight Hall",
    "g": [
      {
        "x": 33,
        "lane": 1,
        "gap": 2,
        "period": 19,
        "offset": 12
      },
      {
        "x": 63,
        "lane": 0,
        "gap": 2,
        "period": 21,
        "offset": 18
      },
      {
        "x": 93,
        "lane": 2,
        "gap": 1,
        "period": 24,
        "offset": 10
      }
    ]
  },
  {
    "name": "雲見の書架",
    "kana": "くもみの しょか",
    "en": "Cloud Shelves",
    "g": [
      {
        "x": 29,
        "lane": 0,
        "gap": 2,
        "period": 18,
        "offset": 17
      },
      {
        "x": 59,
        "lane": 2,
        "gap": 0,
        "period": 19,
        "offset": 8
      },
      {
        "x": 89,
        "lane": 1,
        "gap": 0,
        "period": 21,
        "offset": 12
      }
    ]
  },
  {
    "name": "夕映えの温室",
    "kana": "ゆうばえの おんしつ",
    "en": "Dusk Conservatory",
    "g": [
      {
        "x": 35,
        "lane": 2,
        "gap": 1,
        "period": 20,
        "offset": 11
      },
      {
        "x": 65,
        "lane": 0,
        "gap": 1,
        "period": 17,
        "offset": 20
      },
      {
        "x": 95,
        "lane": 2,
        "gap": 0,
        "period": 19,
        "offset": 26
      }
    ]
  },
  {
    "name": "星映しの塔",
    "kana": "ほしうつしの とう",
    "en": "Starlight Tower",
    "g": [
      {
        "x": 31,
        "lane": 1,
        "gap": 2,
        "period": 17,
        "offset": 16
      },
      {
        "x": 61,
        "lane": 2,
        "gap": 0,
        "period": 16,
        "offset": 21
      },
      {
        "x": 93,
        "lane": 0,
        "gap": 1,
        "period": 15,
        "offset": 18
      }
    ]
  },
  {
    "name": "お試し廊下",
    "kana": "おためし ろうか",
    "en": "Practice Hall",
    "g": [
      {
        "x": 35,
        "lane": 0,
        "gap": 2,
        "period": 29,
        "offset": 5
      },
      {
        "x": 79,
        "lane": 2,
        "gap": 0,
        "period": 32,
        "offset": 18
      }
    ]
  }
];

export const band=(g,t)=>Math.floor((t+g.offset)/g.period)%2;
export const beams=(r,t)=>r.g.reduce((a,b,i)=>a|(band(b,t)<<i),0);
export const atStart=(r,trial=false,external=false)=>({
 phase:0,t:0,x:9,lane:1,polarity:0,charge:0,marks:0,faults:0,blink:0,serial:0,event:0,denied:0,
 need:r.g.length,points:0,left:trial&&!external?360:-1,beams:beams(r,0)
});
const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
export function oracle(r,last,mask,edge,trial,external){
 if(last.phase)return last;
 const s={...last};const event=e=>{s.event=e;s.serial++;};
 if(trial&&!external&&last.t>=360){s.phase=3;event(7);return s;}
 s.t++;s.beams=beams(r,s.t);if(trial&&!external)s.left=Math.max(0,360-s.t);
 s.blink=Math.max(0,last.blink-1);
 if(Boolean(edge&4)!==Boolean(edge&8))s.lane=clip(s.lane+(edge&8?1:-1),0,2);
 if(edge&32){s.polarity=1-s.polarity;event(1);}
 const dir=Number(Boolean(mask&2))-Number(Boolean(mask&1));
 s.x=clip(last.x+2*dir,5,123);
 for(const [i,g] of r.g.entries()){
  if(!(dir>0&&last.x<g.x&&s.x>=g.x || dir<0&&last.x>g.x&&s.x<=g.x))continue;
  const bit=1<<i;
  if(s.lane===g.gap)event(2);
  else if(s.polarity===band(g,s.t)){if(!(s.marks&bit))s.charge|=bit;event(3);}
  else {
   s.x=g.x-2*dir;
   if(!s.blink){s.faults++;s.blink=12;s.charge&=~bit;event(4);if(s.faults>=3)s.phase=2;}
  }
 }
 if(s.phase===2)return s;
 if(edge&16){
  const index=r.g.findIndex((g,i)=>(s.charge&(1<<i))&&!(s.marks&(1<<i))&&g.lane===s.lane&&s.x-g.x>=4&&s.x-g.x<=12);
  if(index===-1){s.denied++;event(8);}
  else{s.marks|=1<<index;s.charge&=~(1<<index);event(5);}
 }
 if(s.x>=117&&s.marks===2**r.g.length-1){s.phase=1;s.points=200+100*r.g.length-30*s.faults;event(6);}
 return s;
}
export const fields=['phase','t','x','lane','polarity','charge','marks','faults','blink','serial','event','denied','need','points','left','beams'];
export function makeTape(i,kind='clear'){
 const r=halls[i],trial=i===8,external=true;let s=atStart(r,trial,external);const tape=[];
 const step=(held=0,edge=0)=>{tape.push([held,edge]);s=oracle(r,s,held,edge,trial,external);};
 const side=x=>{while(s.x<x&&!s.phase)step(2);};
 const lane=y=>{while(s.lane!==y&&!s.phase)step(0,s.lane<y?8:4);};
 if(kind==='fault'){
  const g=r.g[0];side(g.x-2);lane(g.lane);
  for(let n=0;n<3;n++){while(s.blink)step();if(s.polarity===band(g,s.t+2))step(0,32);step(2);}
  return {tape,state:s};
 }
 for(const [j,g] of r.g.entries()){
  side(g.x-4);lane(kind==='gap'?g.gap:g.lane);
  if(kind!=='gap'){
   if(s.polarity!==band(g,s.t+3))step(0,32);
   while(s.polarity!==band(g,s.t+2))step();
  }
  side(g.x+6);
  if(kind==='clear'||kind==='partial'&&j===0)step(0,16);else if(kind==='gap')step(0,16);
 }
 side(117);
 return {tape,state:s};
}
