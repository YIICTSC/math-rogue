export const rooms=[
  {
    "ja": "ほしのこうてい",
    "en": "Starlit Yard",
    "start": 34,
    "bays": [
      34,
      34
    ],
    "end": 34,
    "speeds": [
      1,
      -2,
      2
    ],
    "offset": [
      0,
      11,
      67
    ],
    "extra": [
      0,
      0,
      0
    ],
    "height": [
      6,
      6,
      7
    ]
  },
  {
    "ja": "あめのデッキ",
    "en": "Rain Deck",
    "start": 33,
    "bays": [
      24,
      43
    ],
    "end": 30,
    "speeds": [
      2,
      -2,
      3
    ],
    "offset": [
      54,
      23,
      63
    ],
    "extra": [
      0,
      0,
      0
    ],
    "height": [
      7,
      8,
      7
    ]
  },
  {
    "ja": "はくぶつかん",
    "en": "Museum Dock",
    "start": 34,
    "bays": [
      47,
      21
    ],
    "end": 44,
    "speeds": [
      -2,
      2,
      -2
    ],
    "offset": [
      13,
      50,
      57
    ],
    "extra": [
      0,
      42,
      0
    ],
    "height": [
      7,
      6,
      8
    ]
  },
  {
    "ja": "つきのろうか",
    "en": "Moon Corridor",
    "start": 27,
    "bays": [
      36,
      25
    ],
    "end": 30,
    "speeds": [
      3,
      -3,
      2
    ],
    "offset": [
      50,
      62,
      29
    ],
    "extra": [
      0,
      0,
      44
    ],
    "height": [
      8,
      8,
      7
    ]
  },
  {
    "ja": "ゆきのホーム",
    "en": "Snow Platform",
    "start": 28,
    "bays": [
      44,
      18
    ],
    "end": 44,
    "speeds": [
      -3,
      3,
      -2
    ],
    "offset": [
      18,
      52,
      3
    ],
    "extra": [
      0,
      43,
      39
    ],
    "height": [
      7,
      7,
      8
    ]
  },
  {
    "ja": "かざみのふとう",
    "en": "Windward Pier",
    "start": 40,
    "bays": [
      19,
      46
    ],
    "end": 21,
    "speeds": [
      3,
      -2,
      3
    ],
    "offset": [
      23,
      47,
      79
    ],
    "extra": [
      44,
      0,
      39
    ],
    "height": [
      8,
      9,
      7
    ]
  },
  {
    "ja": "あかつきのせんろ",
    "en": "Dawn Causeway",
    "start": 25,
    "bays": [
      26,
      48
    ],
    "end": 37,
    "speeds": [
      -3,
      -3,
      4
    ],
    "offset": [
      52,
      61,
      27
    ],
    "extra": [
      44,
      42,
      0
    ],
    "height": [
      8,
      7,
      9
    ]
  },
  {
    "ja": "ぎんがのえき",
    "en": "Galaxy Terminal",
    "start": 34,
    "bays": [
      44,
      21
    ],
    "end": 34,
    "speeds": [
      4,
      -3,
      4
    ],
    "offset": [
      61,
      3,
      40
    ],
    "extra": [
      41,
      43,
      45
    ],
    "height": [
      7,
      7,
      8
    ]
  },
  {
    "ja": "おためし",
    "en": "Trial",
    "start": 34,
    "bays": [
      34,
      34
    ],
    "end": 34,
    "speeds": [
      1,
      -2,
      2
    ],
    "offset": [
      0,
      11,
      67
    ],
    "extra": [
      0,
      0,
      0
    ],
    "height": [
      6,
      6,
      7
    ]
  }
];

export const CX=[31,63,95];
const positive=n=>((n%86)+86)%86;
export function center(room,lane,t,second=false){
 const drift=(t*Math.abs(room.speeds[lane]))>>1;
 const sample=positive(room.offset[lane]+Math.sign(room.speeds[lane])*drift+(second?room.extra[lane]:0));
 return sample-9;
}
export function safe(room,x,y,t){
 return CX.every((left,i)=>Math.abs(left-x)>5||
  [center(room,i,t),...(room.extra[i]?[center(room,i,t,true)]:[])].every(v=>Math.abs(v-y)>room.height[i]+2));
}
export function plan(room,idle=0){
 const input=[];let x=8,y=room.start;
 const add=k=>{x+=(k&2?1:0)-(k&1?1:0);y+=(k&8?1:0)-(k&4?1:0);input.push(k);
  if(!safe(room,x,y,idle+input.length))throw Error('route collision at '+x+','+y+' tick '+input.length);};
 const across=goal=>{
  for(let wait=0;wait<178;wait++){
   let ok=true;
   for(let dx=0;dx<=goal-x;dx++)if(!safe(room,x+dx,y,idle+input.length+wait+dx)||dx>0&&!safe(room,x+dx-1,y,idle+input.length+wait+dx))ok=false;
   if(!ok)continue;
   for(let i=0;i<wait;i++)add(0);
   while(x<goal)add(2);
   return;
  }
  throw Error('no safe traffic window');
 };
 const moveY=target=>{while(y!==target)add(target<y?4:8);};
 for(const [start,end,at] of [[23,47,room.bays[0]],[55,79,room.bays[1]],[87,116,room.end]]){
  across(start);moveY(at);across(end);
 }
 return input;
}
