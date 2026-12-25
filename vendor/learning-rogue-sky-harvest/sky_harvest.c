/* Independent Learning Rogue canopy collector. No upstream expression or code. */
#include <stdint.h>
#ifndef __wasm__
#include <stdio.h>
#endif
enum{L=1,R=2,A=16,B=32,COLS=15,MAX_ARM=84};
typedef struct{int active,id,col,y,kind;} Leaf;
static Leaf leaf[4];
static const int quotas[9]={4,5,6,7,8,9,10,11,3};
static const int speeds[9]={2,2,3,3,3,3,4,4,2};
static const int gaps[9]={31,29,28,26,24,22,20,19,30};
static int stage,untimed,phase,age,col,cd,arm,dir,panelMask,caught,quota,score,misses,spawned,active,peak,nextSpawn,lastHeight,lastScore,lastCatch,lastDrop,reason,blocked,lo,hi;
static uint32_t serial;
static int absval(int x){return x<0?-x:x;}
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int bit(int i){return i>=0&&i<COLS&&(panelMask&(1<<i));}
static void bounds(void){
 lo=hi=col;
 while(bit(lo-1))lo--;
 while(bit(hi+1))hi++;
}
static int leafcol(void){
 serial=serial*1664525u+1013904223u;
 int p=(int)((serial>>16)%COLS);
 for(int j=0;j<COLS;j++){int n=(p+j)%COLS;if(bit(n))return n;}
 return col;
}
void harvest_begin(int level,int trial,int hostUntimed){
 stage=trial?8:level>=0&&level<8?level:0;untimed=!!hostUntimed;quota=quotas[stage];
 phase=age=cd=arm=caught=score=misses=spawned=active=peak=lastHeight=lastScore=lastCatch=reason=blocked=0;
 lastDrop=-1;col=7;dir=1;panelMask=32767;nextSpawn=1;lo=0;hi=14;serial=(uint32_t)(172+stage*157);
 for(int i=0;i<4;i++){leaf[i].active=leaf[i].id=leaf[i].col=leaf[i].y=leaf[i].kind=0;}
}
static void robot(int held){
 int mov=!!(held&R)-!!(held&L),aim=!!(held&B)-!!(held&A);blocked=0;
 if(cd>0)cd--;
 if(mov&&!cd){
  if(bit(col+mov)){col+=mov;cd=3;}
  else{blocked=col+mov;cd=2;}
 }
 if(aim&&(!arm||aim==dir)){
  dir=aim;arm=min(MAX_ARM,arm+6);
 }else arm=max(0,arm-6);
 bounds();
}
static void spawn(void){
 if(age<nextSpawn)return;
 if(caught+active>=quota){nextSpawn=age+1;return;}
 for(int i=0;i<4;i++)if(!leaf[i].active){
  Leaf *q=&leaf[i];q->active=1;q->id=++spawned;q->col=leafcol();q->kind=(q->id+stage)%3;q->y=16;
  active++;peak=max(peak,active);nextSpawn=age+gaps[stage];return;
 }
}
int harvest_tick(int held,int edge){
 (void)edge;
 if(phase)return phase;
 age++;robot(held);spawn();
 int tx=16+16*col+dir*(arm/2),ty=96-arm;
 for(int i=0;i<4&&!phase;i++){
  Leaf *q=&leaf[i];if(!q->active)continue;q->y+=speeds[stage];
  if(arm>=8&&absval(tx-(16+16*q->col))<=9&&absval(ty-q->y)<=8){
   active--;q->active=0;caught++;lastCatch=q->id;lastHeight=max(0,(108-q->y)/2);lastScore=10+2*lastHeight;score+=lastScore;
   if(caught>=quota){phase=1;break;}
  }else if(q->y>=108){
   active--;q->active=0;misses++;lastDrop=q->col;panelMask&=~(1<<q->col);bounds();
   if(q->col==col){reason=1;phase=2;}
   else if(lo==hi){reason=2;phase=2;}
  }
 }
 return phase;
}
int harvest_get(int k){
 if(k>=28&&k<48){Leaf *q=&leaf[(k-28)/5];switch((k-28)%5){case 0:return q->active;case 1:return q->id;case 2:return q->col;case 3:return q->y;default:return q->kind;}}
 switch(k){
 case 0:return phase;case 1:return age;case 2:return col;case 3:return cd;case 4:return arm;case 5:return dir;
 case 6:return panelMask;case 7:return caught;case 8:return quota;case 9:return score;case 10:return misses;case 11:return spawned;
 case 12:return active;case 13:return peak;case 14:return nextSpawn;case 15:return lastHeight;case 16:return lastScore;
 case 17:return lastCatch;case 18:return lastDrop;case 19:return reason;case 20:return blocked;
 case 21:return lo;case 22:return hi;case 23:return -1;case 24:return untimed;case 25:return stage;case 26:return speeds[stage];case 27:return gaps[stage];default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int k=0;k<48;k++)printf("%d%c",harvest_get(k),k==47?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;harvest_begin(a,b,c);}else if(op==1){if(scanf("%d%d",&a,&b)!=2)return 2;harvest_tick(a,b);}else return 2;emit();}return 0;}
#endif
