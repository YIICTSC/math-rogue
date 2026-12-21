export const rooms=[
  {
    "ja": "しずかな はら",
    "en": "Quiet Plain",
    "pad": 64,
    "w": 16,
    "g": 1,
    "drop": 8,
    "slide": 5,
    "x": 64,
    "h": 28,
    "vx": 0,
    "vy": 1,
    "roll": 0,
    "gust": 0,
    "period": 8,
    "fuel": 112
  },
  {
    "ja": "つきの こうてい",
    "en": "Moon Yard",
    "pad": 46,
    "w": 14,
    "g": 1,
    "drop": 8,
    "slide": 5,
    "x": 67,
    "h": 32,
    "vx": -3,
    "vy": 1,
    "roll": -1,
    "gust": 0,
    "period": 8,
    "fuel": 112
  },
  {
    "ja": "こはくの たに",
    "en": "Amber Vale",
    "pad": 80,
    "w": 13,
    "g": 1,
    "drop": 7,
    "slide": 4,
    "x": 56,
    "h": 32,
    "vx": 4,
    "vy": 3,
    "roll": 1,
    "gust": 1,
    "period": 9,
    "fuel": 106
  },
  {
    "ja": "みずいろの ひろば",
    "en": "Blue Terrace",
    "pad": 51,
    "w": 12,
    "g": 2,
    "drop": 9,
    "slide": 5,
    "x": 74,
    "h": 31,
    "vx": -3,
    "vy": 2,
    "roll": -2,
    "gust": 0,
    "period": 8,
    "fuel": 132
  },
  {
    "ja": "こおりの はしば",
    "en": "Frost Basin",
    "pad": 87,
    "w": 12,
    "g": 1,
    "drop": 6,
    "slide": 4,
    "x": 67,
    "h": 35,
    "vx": 2,
    "vy": 3,
    "roll": 2,
    "gust": -1,
    "period": 11,
    "fuel": 112
  },
  {
    "ja": "あさひの おか",
    "en": "Dawn Ridge",
    "pad": 37,
    "w": 11,
    "g": 1,
    "drop": 6,
    "slide": 4,
    "x": 61,
    "h": 39,
    "vx": -1,
    "vy": 1,
    "roll": -1,
    "gust": 1,
    "period": 8,
    "fuel": 114
  },
  {
    "ja": "そらの みなと",
    "en": "Sky Harbor",
    "pad": 84,
    "w": 10,
    "g": 2,
    "drop": 8,
    "slide": 4,
    "x": 55,
    "h": 38,
    "vx": 6,
    "vy": 2,
    "roll": 2,
    "gust": 1,
    "period": 10,
    "fuel": 158
  },
  {
    "ja": "ぎんがの きち",
    "en": "Galaxy Base",
    "pad": 55,
    "w": 9,
    "g": 1,
    "drop": 6,
    "slide": 3,
    "x": 66,
    "h": 36,
    "vx": -6,
    "vy": 3,
    "roll": -1,
    "gust": -1,
    "period": 7,
    "fuel": 108
  },
  {
    "ja": "おためし",
    "en": "Trial",
    "pad": 64,
    "w": 16,
    "g": 1,
    "drop": 8,
    "slide": 5,
    "x": 64,
    "h": 28,
    "vx": 0,
    "vy": 1,
    "roll": 0,
    "gust": 0,
    "period": 8,
    "fuel": 194
  }
];

export const Q=12;
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
export const start=c=>({x:c.x*Q,h:c.h*Q,sx:c.vx,sy:c.vy,a:c.roll,f:c.fuel,t:0,p:0,r:0});
export function simulate(c,old,mask){
 if(old.p)return old;
 const s={...old,t:old.t+1};const dir=+!!(mask&2)-+!!(mask&1);
 if(s.t%c.period===0)s.sx+=c.gust;
 const brake=!!(mask&(8|32))&&s.f>0&&(s.sx!==0||s.a!==0);
 if(brake){
  s.sx-=Math.sign(s.sx)*Math.min(2,Math.abs(s.sx));s.a-=Math.sign(s.a);s.f--;
 }else{
  s.sx+=dir;s.a=dir?clip(s.a+dir,-4,4):s.a-(s.t%4===0?Math.sign(s.a):0);
 }
 s.sx=clip(s.sx,-15,15);
 s.x=clip(s.x+s.sx,3*Q,124*Q);
 if(s.x===3*Q||s.x===124*Q)s.sx=0;
 const thrust=!!(mask&(4|16))&&s.f>=2;
 if(thrust)s.f-=2;
 s.sy=clip(s.sy+c.g-(thrust?5:0),-20,30);
 s.h-=s.sy;
 if(s.h>=44*Q){s.h=44*Q;if(s.sy<0)s.sy=0;}
 const good=Math.abs(s.x-c.pad*Q)<=(c.w-3)*Q;
 const ridge=good?0:24+(Math.floor(s.x/Q/7)%3)*10;
 if(s.h<=ridge){
  s.h=ridge;
  s.r=!good?1:Math.abs(s.sx)>c.slide||s.sy>c.drop?2:Math.abs(s.a)>1?3:0;
  s.p=s.r?2:1;
 }
 return s;
}

export function planLander(c, initial=start(c)){
 if(initial.p)throw Error('can only guide a flying capsule');
 const vertical=[];
 for(let free=0;free<41;free++)for(let hold=1;hold<=22;hold++){
  let h=initial.h,vy=initial.sy;
  for(let tick=0;tick<115;tick++){
   vy=clip(vy+c.g-(tick>=free&&tick<free+hold?5:0),-20,30);h-=vy;
   if(h>44*Q){h=44*Q;vy=Math.max(0,vy);}
   if(h<=0){if(vy<=c.drop)vertical.push([free,hold,tick+1,Math.abs(vy-5)]);break;}
  }
 }
 vertical.sort((a,b)=>a[3]-b[3]||a[2]-b[2]||a[1]-b[1]);
 for(const [free,hold,limit] of vertical){
  let winner;const towards=initial.x<=c.pad*Q?2:1;
  for(const dir of [towards,3-towards])for(let pulse=0;pulse<=21;pulse++)for(let drift=0;drift<=35;drift+=3){
   let state=initial;const seq=[];
   for(let tick=0;tick<limit+4&&!state.p;tick++){
    const k=(tick>=free&&tick<free+hold?16:0)|(tick<pulse?dir:tick<pulse+drift?0:32);
    seq.push(k);state=simulate(c,state,k);
   }
   if(state.p===1){
    const cost=Math.abs(state.x-c.pad*Q)+Math.abs(state.sx)*12+Math.abs(state.a)*8;
    if(!winner||cost<winner.cost)winner={cost,state,seq};
   }
  }
  if(winner)return winner;
 }
 throw Error('no safe authored landing route for '+c.en+' from t'+initial.t);
}
