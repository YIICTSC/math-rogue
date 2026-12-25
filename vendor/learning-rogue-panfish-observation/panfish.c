/* Learning Rogue's independently authored non-invasive underwater observation
   puzzle. Only factual mechanical ideas from a pinned public README. */
#ifndef __wasm__
#include <stdio.h>
#endif
#define W 16
#define MAXF 5
#define LIVE 0
#define CLEAR 1
#define LOSS 2
#define STATIC_MOTION 0
#define HORIZONTAL 1
#define SLOW 2
#define VERTICAL 3
#define SETTLING 4
typedef struct {int kind,x,depth,motion;} FishSeed;
typedef struct {int count;FishSeed fish[MAXF];int weeds[W];} Course;
typedef struct {int kind,x,depth,need,interest,latch;} Fish;
static const Course courses[9]={
 {3,{{0,3,2,HORIZONTAL},{1,9,4,SLOW},{2,13,5,STATIC_MOTION}},{0,0,0,0,0,0,0,3,0,0,0,0,6,0,0,0}},
 {3,{{2,2,4,STATIC_MOTION},{0,8,2,HORIZONTAL},{3,13,5,VERTICAL}},{0,0,0,0,0,3,0,0,0,0,4,0,0,0,0,0}},
 {4,{{0,3,3,HORIZONTAL},{1,6,5,SLOW},{2,10,4,STATIC_MOTION},{3,13,2,VERTICAL}},{0,0,0,0,4,0,0,0,3,0,0,0,5,0,0,0}},
 {4,{{0,5,2,HORIZONTAL},{4,7,4,SLOW},{2,13,6,STATIC_MOTION},{3,2,5,VERTICAL}},{0,0,0,3,0,0,0,0,0,4,0,3,0,0,0,0}},
 {5,{{0,2,2,HORIZONTAL},{1,6,4,SLOW},{2,10,5,STATIC_MOTION},{3,14,3,VERTICAL},{4,5,6,SLOW}},{0,0,0,0,2,0,0,0,4,0,0,0,3,0,0,0}},
 {5,{{5,12,2,HORIZONTAL},{1,3,5,SLOW},{6,8,3,STATIC_MOTION},{3,13,6,VERTICAL},{4,6,4,SLOW}},{0,0,4,0,0,3,0,0,0,4,0,5,0,0,0,0}},
 {5,{{0,13,3,HORIZONTAL},{4,9,6,SLOW},{6,3,4,STATIC_MOTION},{7,6,2,VERTICAL},{2,11,5,STATIC_MOTION}},{0,0,0,0,3,0,0,2,0,0,4,0,0,0,5,0}},
 {5,{{5,4,2,HORIZONTAL},{1,11,4,SLOW},{6,7,6,STATIC_MOTION},{7,13,5,VERTICAL},{4,2,3,SLOW}},{0,0,0,0,0,3,0,0,0,4,0,0,3,0,0,0}},
 {2,{{0,5,2,HORIZONTAL},{2,12,4,STATIC_MOTION}},{0,0,0,0,0,0,0,0,3,0,5,0,0,0,0,0}}
};
static Fish fishes[MAXF];
static int weeds[W];
static int level,trial,untimed,phase,ticks,x,depth,slow,delay,still,motion,integrity,count,found,score,observed,moved,duplicates,obstructions,lastEvent,lastFish,reason,retracts,slowMoves,reactMask;
static int absolute(int x){return x<0?-x:x;}
static int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
void panfish_begin(int stage,int shortTrial,int hostUntimed){
 trial=!!shortTrial;level=trial?8:(stage>=0&&stage<8?stage:0);untimed=!!hostUntimed;
 phase=ticks=depth=slow=delay=still=found=score=observed=moved=duplicates=obstructions=lastEvent=reason=retracts=slowMoves=reactMask=0;
 lastFish=-1;motion=SETTLING;integrity=3;x=7;count=courses[level].count;
 for(int i=0;i<W;i++)weeds[i]=courses[level].weeds[i];
 for(int i=0;i<MAXF;i++){
  FishSeed q=courses[level].fish[i];fishes[i]=(Fish){q.kind,q.x,q.depth,q.motion,0,0};
 }
}
static void penalty(int why){integrity--;depth=0;delay=0;still=0;motion=SETTLING;lastEvent=why;if(!integrity){phase=LOSS;reason=why;}}
static void check_fish(void){
 reactMask=0;
 for(int i=0;i<count&&phase==LIVE;i++){
  Fish *f=&fishes[i];
  if(f->latch){if(depth!=f->depth||absolute(x-f->x)>1)f->latch=0;f->interest=0;continue;}
  int responds=depth==f->depth&&absolute(x-f->x)<=4&&motion==f->need;
  if(!responds){if(f->interest)f->interest--;continue;}
  if(f->interest<3)f->interest++;
  reactMask|=1<<i;
  if(f->interest<(f->need==STATIC_MOTION?2:1))continue;
  if(f->x<x)f->x++;else if(f->x>x)f->x--;
  if(f->x!=x||f->depth!=depth)continue;
  f->latch=1;f->interest=0;lastFish=i;
  if(observed&(1<<i)){duplicates++;penalty(2);return;}
  observed|=1<<i;found++;score=found*100;lastEvent=1;
 }
 if(found==count&&phase==LIVE){phase=CLEAR;score+=integrity*50;}
}
int panfish_tick(int mask){
 if(phase)return phase;
 ticks++;lastEvent=0;moved=0;
 if(mask&16){slow=!slow;delay=0;}
 if(mask&32){depth=0;delay=0;still=0;motion=SETTLING;retracts++;check_fish();return phase;}
 int dx=(mask&1)&&!(mask&2)?-1:(mask&2)&&!(mask&1)?1:0;
 int dy=(mask&4)&&!(mask&8)?-1:(mask&8)&&!(mask&4)?1:0;
 int nx=x,nd=depth;
 if(slow&&delay){delay--;}else if(dx||dy){
  nx=clamp(x+dx,1,W-2);nd=clamp(depth+dy,0,6);
  if(nx!=x||nd!=depth){moved=1;if(slow){delay=1;slowMoves++;}still=0;motion=slow?SLOW:nd!=depth?VERTICAL:HORIZONTAL;}
 }
 if(!moved){still++;motion=still>=3?STATIC_MOTION:SETTLING;}
 x=nx;depth=nd;
 if(weeds[x]>0&&depth>=weeds[x]){obstructions++;lastFish=-1;reactMask=0;penalty(3);return phase;}
 check_fish();return phase;
}
int panfish_get(int i){
 if(i>=32&&i<48)return weeds[i-32];
 if(i>=48&&i<78){int q=(i-48)/6,k=(i-48)%6;Fish *f=&fishes[q];if(q>=count)return -1;
  switch(k){case 0:return f->kind;case 1:return f->x;case 2:return f->depth;case 3:return f->need;case 4:return f->interest;default:return f->latch;}}
 switch(i){
 case 0:return phase;case 1:return ticks;case 2:return x;case 3:return depth;case 4:return slow;case 5:return delay;case 6:return still;case 7:return motion;
 case 8:return integrity;case 9:return count;case 10:return found;case 11:return score;case 12:return observed;case 13:return moved;case 14:return duplicates;case 15:return obstructions;
 case 16:return lastEvent;case 17:return lastFish;case 18:return reason;case 19:return level;case 20:return trial;case 21:return untimed;case 22:return -1;
 case 23:return retracts;case 24:return slowMoves;case 25:return reactMask;default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int i=0;i<78;i++)printf("%d%c",panfish_get(i),i==77?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;panfish_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;panfish_tick(a);}else return 2;emit();}return 0;}
#endif
