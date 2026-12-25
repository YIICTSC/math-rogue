/* Learning Rogue original Rotation Atelier. Independent rules-only interpretation. */
#include <stdint.h>
#ifndef __wasm__
#include <stdio.h>
#endif
#define L 1
#define R 2
#define U 4
#define D 8
#define A 16
#define B 32
enum { PHASE,STAGE,COLS,COUNT,CURSOR,MOVES,MINIMUM,BUDGET,REMAINING,MATCHED,
 SCORE,STARS,TRIAL,VARIANT,LEFT,UNTIMED,REASON,TURNS,LAST,EVENT,SERIAL };
#define SHAPE_AT 24
#define ORIENT_AT 32
#define TARGET_AT 40
#define FIELD_COUNT 48
static int stage,cols,count,cursor,moves,minimum,budget,matched,score,stars,trial,variant,phase,turns,last,event,serial;
static int shape[8],orient[8],target[8];
static int distance(int a,int b){int d=(b-a+4)%4;return d>2?4-d:d;}
static int valid(int x,int y){return x>=0&&x<cols&&y>=0&&y<2;}
static void recalc(void){
 matched=0;
 for(int i=0;i<count;i++)if(orient[i]==target[i])matched++;
 if(matched==count){
  phase=1;stars=moves==minimum?3:moves<=minimum+1?2:1;
  score=100+20*count+30*stars+5*(budget-moves);event=3;
 }else if(moves>=budget){phase=2;score=0;stars=0;event=4;}
}
void shape_begin(int level,int short_trial,int seed){
 trial=short_trial?1:0;stage=trial?8:(level<0?0:level>7?7:level);
 variant=(int)((uint32_t)seed&7u);
 if(!trial)variant=0;
 cols=trial?2:stage<2?2:stage<5?3:4;count=2*cols;
 cursor=0;moves=minimum=budget=matched=score=stars=phase=turns=last=event=serial=0;
 const int aligned=(stage+variant)%count;
 for(int i=0;i<8;i++){shape[i]=orient[i]=target[i]=-1;}
 for(int i=0;i<count;i++){
  shape[i]=(i+3*stage+variant)%8;
  target[i]=(stage+3*variant+2*i+(i*i)%3)%4;
  int offset=i==aligned?0:1+(stage+variant+5*i+i*i)%3;
  orient[i]=(target[i]+offset)%4;
  minimum+=distance(orient[i],target[i]);
 }
 budget=minimum+(trial?2:2+stage/3);
 recalc();
}
int shape_press(int button){
 if(phase)return phase;
 /* No simultaneous action is allowed to consume budget or discover a trial. */
 if(button!=L&&button!=R&&button!=U&&button!=D&&button!=A&&button!=B)return phase;
 int x=cursor%cols,y=cursor/cols,nx=x,ny=y;
 if(button==L)nx--;else if(button==R)nx++;else if(button==U)ny--;else if(button==D)ny++;
 if(button==A||button==B){
  orient[cursor]=(orient[cursor]+(button==A?3:1))%4;
  moves++;turns++;serial++;last=button;event=2;recalc();
 }else if(valid(nx,ny)){
  cursor=ny*cols+nx;turns++;serial++;last=button;event=1;
 }
 return phase;
}
int shape_get(int field){
 switch(field){
 case PHASE:return phase;case STAGE:return stage;case COLS:return cols;case COUNT:return count;
 case CURSOR:return cursor;case MOVES:return moves;case MINIMUM:return minimum;case BUDGET:return budget;
 case REMAINING:return budget-moves;case MATCHED:return matched;case SCORE:return score;case STARS:return stars;
 case TRIAL:return trial;case VARIANT:return variant;case LEFT:return -1;case UNTIMED:return 1;
 case REASON:return phase==2?1:0;case TURNS:return turns;case LAST:return last;case EVENT:return event;case SERIAL:return serial;
 default:break;
 }
 if(field>=SHAPE_AT&&field<ORIENT_AT)return shape[field-SHAPE_AT];
 if(field>=ORIENT_AT&&field<TARGET_AT)return orient[field-ORIENT_AT];
 if(field>=TARGET_AT&&field<FIELD_COUNT)return target[field-TARGET_AT];
 return 0;
}
#ifndef __wasm__
static void snapshot(void){for(int i=0;i<FIELD_COUNT;i++)printf(i?" %d":"%d",shape_get(i));puts("");}
int main(void){
 char mode;
 while(scanf(" %c",&mode)==1){
  int stage_arg=0,trial_arg=0,seed_arg=0,mask=0;
  if(mode=='b'){if(scanf("%d%d%d",&stage_arg,&trial_arg,&seed_arg)!=3)return 1;shape_begin(stage_arg,trial_arg,seed_arg);}
  else if(mode=='p'){if(scanf("%d",&mask)!=1)return 2;shape_press(mask);}
  else return 3;
  snapshot();
 }
 return 0;
}
#endif
