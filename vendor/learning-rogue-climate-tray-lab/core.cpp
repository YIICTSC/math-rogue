// Climate Tray Lab: original rules. SPDX-License-Identifier: MIT
// For browser and native testing: entire state is an integer; no host imports.
typedef unsigned long long u64;
typedef unsigned int u32;
enum { WALL, PATH, HOT, COLD, WET, BENCH, HOUSE };
enum { WAIT, LEFT, RIGHT, UP, DOWN, ASSIGN, DELIVER, EXPIRE };
enum { PLAYING, CLEAR, BROKEN, TIMED_OUT };
static __attribute__((always_inline)) inline u32 get(u64 s,u32 offset,u32 mask){return (u32)(s>>offset)&mask;}
static __attribute__((always_inline)) inline u64 put(u64 s,u32 offset,u32 mask,u32 v){
  return (s&~((u64)mask<<offset))|((u64)(v&mask)<<offset);
}
static __attribute__((always_inline)) inline u64 event(u64 s,u32 marker){return put(s,32,15,marker);}
static __attribute__((always_inline)) inline u64 hit(u64 s,u32 specimen,u32 sheet){
  u32 assignment=15u+sheet, charge=11u+2u*sheet, health=7u+2u*specimen;
  if(get(s,assignment,1)==specimen&&get(s,charge,3)>0){
    s=put(s,charge,3,get(s,charge,3)-1);
    return put(s,39,3,get(s,39,3)+1);
  }
  if(get(s,health,3))s=put(s,health,3,get(s,health,3)-1);
  return put(s,36,7,get(s,36,7)+1);
}
#ifdef __wasm__
#define CLIMATE_EXPORT(name) __attribute__((export_name(name)))
#else
#define CLIMATE_EXPORT(name)
#endif
CLIMATE_EXPORT("climate_begin")
extern "C" u64 climate_begin(u32 position,u32 seconds,u32 thermal,u32 dry){
  u64 s=(u64)(position&127u)|((u64)3<<7)|((u64)3<<9)|((u64)(thermal&3)<<11)|((u64)(dry&3)<<13);
  return put(s,20,4095,seconds>0&&seconds<=120?seconds*10:0);
}
CLIMATE_EXPORT("climate_step")
extern "C" u64 climate_step(u64 s,u32 command,u32 onTile,u32 targetTile){
  if(get(s,17,3)!=PLAYING)return s;
  s=put(put(put(s,32,15,0),36,7,0),39,3,0);
  u32 time=get(s,20,4095);
  if(command==EXPIRE)return event(put(s,17,3,TIMED_OUT),8);
  if(command==WAIT){
    if(time>0){s=put(s,20,4095,time-1);if(time==1)return event(put(s,17,3,TIMED_OUT),8);}
    return s;
  }
  if(command==ASSIGN){
    if(onTile!=BENCH)return event(s,3);
    u32 order=get(s,15,3);
    return event(put(s,15,3,order==0?1:order==1?3:order==3?2:0),2);
  }
  if(command==DELIVER)return onTile==HOUSE?event(put(s,17,3,CLEAR),6):event(s,3);
  if(command<LEFT||command>DOWN||targetTile==WALL||targetTile>HOUSE)return event(s,3);
  u32 pos=get(s,0,127),x=pos%13,y=pos/13;
  if((command==LEFT&&x==0)||(command==RIGHT&&x==12)||(command==UP&&y==0)||(command==DOWN&&y>=4))return event(s,3);
  pos=command==LEFT?pos-1:command==RIGHT?pos+1:command==UP?pos-13:pos+13;
  s=put(s,0,127,pos);
  if(targetTile==HOT)s=hit(s,0,0);
  if(targetTile==COLD)s=hit(s,1,0);
  if(targetTile==WET){s=hit(s,0,1);s=hit(s,1,1);}
  if(get(s,7,3)==0||get(s,9,3)==0)return event(put(s,17,3,BROKEN),7);
  if(get(s,36,7))return event(s,5);
  if(get(s,39,3))return event(s,4);
  return event(s,1);
}
CLIMATE_EXPORT("climate_score")
extern "C" u32 climate_score(u64 s,u32 level){
  if(get(s,17,3)!=CLEAR)return 0;
  if(level>7)level=7;
  return 80u+get(s,7,3)*30u+get(s,9,3)*30u+get(s,11,3)*13u+get(s,13,3)*13u+level*20u;
}
