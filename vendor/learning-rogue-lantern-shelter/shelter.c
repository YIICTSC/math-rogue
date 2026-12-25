/* Learning Rogue: Lantern Shelter. Original fictional greenhouse pollen
   collection and expanding light fields; no upstream code, visuals or audio. */
typedef int i32;
enum{FP=256,PLAY=0,CLEAR=1,LOST=2,L=1,R=2,U=4,D=8,A=16,MAX_LIGHT=5,MAX_POLLEN=20};
enum{XMIN=4*FP,XMAX=123*FP,YMIN=12*FP,YMAX=53*FP,FLOWER=57*FP,LIFE=44};
typedef struct{i32 active,x,y,age;} Glow;
typedef struct{i32 active,x,y,lane,speed;} Pollen;
static Glow glows[MAX_LIGHT];
static Pollen falling[MAX_POLLEN];
static i32 stage,trial,endless,started,state,age,clock_ticks,total,spawned,resolved,purified,unpurified,live,mask,cx,cy,score,event,reason,cast_count,expire_count,denied_count,landed,gap,last_lane,serial,last_pollen,held,base_speed,stations;
static const i32 small_x[]={18,64,109};
static const i32 full_x[]={12,38,64,90,115};
static const i32 offsets[]={-3,2,0,4,-2,1,-4,3,0};
static i32 clamp(i32 n,i32 lo,i32 hi){return n<lo?lo:n>hi?hi:n;}
static i32 station_x(i32 i){return (trial?small_x[i]:full_x[i]);}
static i32 active_light(void){i32 n=0;for(i32 i=0;i<MAX_LIGHT;i++)n+=glows[i].active;return n;}
static i32 active_pollen(void){i32 n=0;for(i32 i=0;i<MAX_POLLEN;i++)n+=falling[i].active;return n;}
static i32 radius(i32 t){if(t<14)return (2+t)*FP;if(t<29)return 15*FP;return clamp(LIFE-t,2,15)*FP;}
static void add_score(i32 amt){score=clamp(score+amt,0,2000000000);}
void lantern_begin(i32 s,i32 wave){
 trial=s!=0;stage=trial?(wave&1):clamp(wave,0,8);endless=!trial&&stage==8;stations=trial?3:5;
 started=age=clock_ticks=spawned=resolved=purified=unpurified=score=event=reason=cast_count=expire_count=denied_count=landed=serial=held=0;
 last_lane=last_pollen=-1;state=PLAY;live=stations;mask=(1<<stations)-1;cx=64*FP;cy=31*FP;
 total=endless?0:trial?9:10+stage*2;gap=trial?(stage?20:22):endless?24:24-stage;
 base_speed=trial?(stage?142:128):endless?120:120+stage*10;
 for(i32 i=0;i<MAX_LIGHT;i++)glows[i]=(Glow){0,0,0,0};
 for(i32 i=0;i<MAX_POLLEN;i++)falling[i]=(Pollen){0,0,0,0,0};
}
static i32 lane_of(i32 i){
 if(trial){
  const i32 route[9]={0,2,1,0,1,2,0,2,1};
  return stage?2-route[i%9]:route[i%9];
 }
 return (2*i+stage+(i/5))%stations;
}
static void spawn(void){
 if(!endless&&spawned>=total)return;
 for(i32 i=0;i<MAX_POLLEN;i++)if(!falling[i].active){
  i32 lane=lane_of(spawned),x=station_x(lane)+offsets[(spawned+stage)%9];
  i32 speed=base_speed+(endless?clamp(spawned/8,0,14)*6:0);
  falling[i]=(Pollen){1,x*FP,10*FP,lane,speed};spawned++;last_lane=lane;return;
 }
}
static void illuminate(void){
 if(active_light()>=live){denied_count++;event=4;serial++;return;}
 for(i32 i=0;i<MAX_LIGHT;i++)if(!glows[i].active){glows[i]=(Glow){1,cx,cy,0};cast_count++;serial++;event=1;return;}
}
static void resolve_pollen(void){
 for(i32 i=0;i<MAX_POLLEN&&state==PLAY;i++){
  Pollen*p=&falling[i];if(!p->active)continue;
  p->y+=p->speed;
  i32 cleaned=0;
  for(i32 j=0;j<MAX_LIGHT;j++){
   Glow*g=&glows[j];if(!g->active)continue;
   // A purely on-screen circular lantern aura overlaps a drifting pollen
   // mote. There is no moving launch object, aiming model or real-device logic.
   i32 dx=(p->x-g->x)/FP,dy=(p->y-g->y)/FP,r=radius(g->age)/FP;
   if(dx*dx+dy*dy<=r*r){cleaned=1;break;}
  }
  if(cleaned){p->active=0;resolved++;purified++;add_score(100);serial++;event=2;last_pollen=i;continue;}
  if(p->y>=FLOWER){
   p->active=0;resolved++;unpurified++;landed++;serial++;event=3;last_lane=p->lane;
   if(mask&(1<<p->lane)){mask&=~(1<<p->lane);live--;}
   if(!live){state=LOST;reason=1;event=6;}
  }
 }
}
i32 lantern_tick(i32 bits,i32 expired){
 if(state!=PLAY)return state;
 if(expired){state=LOST;reason=2;serial++;event=7;return state;}
 clock_ticks++;event=0;const i32 edge=bits&~held;held=bits;
 if(!started){if(edge&A){started=1;event=8;serial++;}return state;}
 age++;
 if((bits&L)&&!(bits&R))cx-=2*FP;else if((bits&R)&&!(bits&L))cx+=2*FP;
 if((bits&U)&&!(bits&D))cy-=2*FP;else if((bits&D)&&!(bits&U))cy+=2*FP;
 cx=clamp(cx,XMIN,XMAX);cy=clamp(cy,YMIN,YMAX);
 // End of a light's lifetime releases its slot, even if shelter capacity
 // shrank while that already active light remained visible.
 for(i32 i=0;i<MAX_LIGHT;i++)if(glows[i].active){glows[i].age++;if(glows[i].age>=LIFE){glows[i].active=0;expire_count++;serial++;event=5;}}
 if(edge&A)illuminate();
 i32 every=endless?clamp(gap-spawned/10,10,gap):gap;
 if((age-1)%every==0)spawn();
 resolve_pollen();
 if(state==PLAY&&!endless&&spawned==total&&!active_pollen()){
  state=CLEAR;add_score(150*live);serial++;event=9;
 }
 return state;
}
i32 lantern_get(i32 k){
 switch(k){
 case 0:return state;case 1:return stage;case 2:return trial;case 3:return endless;case 4:return started;case 5:return age;case 6:return clock_ticks;case 7:return total;case 8:return spawned;case 9:return resolved;
 case 10:return purified;case 11:return unpurified;case 12:return live;case 13:return mask;case 14:return active_light();case 15:return clamp(live-active_light(),0,MAX_LIGHT);case 16:return cx;case 17:return cy;case 18:return score;case 19:return event;
 case 20:return reason;case 21:return cast_count;case 22:return expire_count;case 23:return denied_count;case 24:return landed;case 25:return gap;case 26:return last_lane;case 27:return serial;case 28:return last_pollen;case 29:return stations;
 }
 if(k>=30&&k<50){Glow*g=&glows[(k-30)/4];switch((k-30)%4){case 0:return g->active;case 1:return g->x;case 2:return g->y;case 3:return g->age;}}
 if(k>=50&&k<150){Pollen*p=&falling[(k-50)/5];switch((k-50)%5){case 0:return p->active;case 1:return p->x;case 2:return p->y;case 3:return p->lane;case 4:return p->speed;}}
 if(k>=150&&k<155){i32 i=k-150;return i<stations?station_x(i):0;}
 if(k==155)return active_pollen();
 if(k==156)return held&A?1:0;
 return 0;
}
#ifdef LANTERN_NATIVE
#include <stdio.h>
int main(void){
 char cmd;int a,b;while(scanf(" %c%d%d",&cmd,&a,&b)==3){
  if(cmd=='b')lantern_begin(a,b);else if(cmd=='t')lantern_tick(a,b);else return 2;
  for(int i=0;i<157;i++)printf("%d%c",lantern_get(i),i==156?'\n':' ');
 }
 return 0;
}
#endif
