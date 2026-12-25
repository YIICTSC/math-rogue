/* Learning Rogue's original non-combat optical cable survey.
   Independent geometry, timing, art and physics; factual game idea only. */
#ifndef __wasm__
#include <stdio.h>
#endif
#define ANGLES 64
#define BASELEN 7
#define MAXLEN 39
#define DROP_WAIT 5
#define DEADLINE 400
#define MAXPINS 11
#define LIVE 0
#define CLEAR 1
#define LOSS 2
#define TIMEOUT 3
#define REST 0
#define REACH 1
#define FALL 2
typedef struct {int x,h;} Pin;
typedef struct {int goal,speed,tolerance,start;Pin p[MAXPINS];} Tower;
/* Entirely new courses, with no copied layout or constants. Height increases upwards.
   Each next point is within physical reach; later routes alternate wider steps. */
static const Tower towers[9]={
 {5,1,4,0,{{47,8},{29,30},{47,54},{69,77},{51,102},{31,126}}},
 {6,1,4,21,{{46,8},{65,32},{49,57},{26,78},{41,102},{63,124},{45,150}}},
 {6,1,3,45,{{52,8},{29,30},{53,52},{74,77},{52,101},{31,125},{55,149}}},
 {7,1,3,17,{{44,8},{44,35},{68,56},{55,84},{28,104},{46,131},{69,154},{50,180}}},
 {7,2,4,5,{{54,8},{31,31},{56,53},{75,80},{52,104},{29,126},{53,150},{70,177}}},
 {8,2,4,30,{{48,8},{22,28},{43,55},{69,76},{46,99},{24,125},{49,148},{74,172},{49,194}}},
 {9,2,3,9,{{47,8},{68,34},{43,55},{19,78},{45,99},{73,120},{54,149},{29,171},{51,197},{71,220}}},
 {10,2,4,55,{{48,8},{27,32},{54,54},{75,80},{50,102},{24,125},{45,151},{69,175},{48,202},{23,226},{46,253}}},
 {3,1,4,0,{{47,8},{28,31},{50,55},{70,80}}}
};
static const int wave[64]={0,100,200,297,392,483,569,650,724,792,851,903,946,980,1004,1019,1024,1019,1004,980,946,903,851,792,724,650,569,483,392,297,200,100,0,-100,-200,-297,-392,-483,-569,-650,-724,-792,-851,-903,-946,-980,-1004,-1019,-1024,-1019,-1004,-980,-946,-903,-851,-792,-724,-650,-569,-483,-392,-297,-200,-100};
static int level,trial,untimed,phase,ticks,anchor,angle,length,mode,lock,px,py,tx,ty,camera,hold,atMax,vy,vx,score,event,reason,started;
static int catchX,catchY,catchDistance,catches,fallTicks,peak;
static int scaled(int v,int l){int n=v*l;return n>=0?(n+512)/1024:-((-n+512)/1024);}
static int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
static int dx(int a,int l){return scaled(wave[a&63],l);}
static int dy(int a,int l){return scaled(wave[(a+16)&63],l);}
static int distance(int x,int y,Pin q){int u=x-q.x,v=y-q.h;return u*u+v*v;}
static const Tower *course(void){return &towers[level];}
static int can_hit(int a,int l){
 const Tower *q=course();if(anchor>=q->goal)return 0;
 return distance(px+dx(a,l),py+dy(a,l),q->p[anchor+1])<=q->tolerance*q->tolerance;
}
static int hint(void){
 if(mode!=REST||phase||lock)return 0;
 int a=angle,l=BASELEN,max=0;
 for(int t=1;t<=24;t++){
  a=(a+course()->speed)&63;l=clamp(l+2,BASELEN,MAXLEN);
  if(can_hit(a,l))return t;
  if(l==MAXLEN&&++max>=DROP_WAIT)break;
 }return 0;
}
static void tip(void){tx=px+dx(angle,length);ty=py+dy(angle,length);}
static void land_anchor(int n){
 const Tower *q=course();anchor=n;px=q->p[anchor].x;py=q->p[anchor].h;
 if(py>peak)peak=py;
 camera=py>14?py-14:0;
 length=BASELEN;mode=REST;hold=atMax=vy=vx=0;tip();
}
void rotary_begin(int stage,int shortTrial,int hostUntimed){
 trial=!!shortTrial;level=trial?8:(stage>=0&&stage<8?stage:0);untimed=!!hostUntimed;
 phase=ticks=lock=score=event=reason=started=catches=fallTicks=peak=0;
 catchX=catchY=-1;catchDistance=-1;angle=course()->start;land_anchor(0);
}
static void fall(int why){
 mode=FALL;reason=why;event=2;vy=1;
 vx=(tx>px)?1:(tx<px?-1:0);length=0;fallTicks=0;tx=px;ty=py;
}
int rotary_tick(int mask){
 if(phase)return phase;
 ticks++;event=0;const Tower *q=course();
 if(trial&&!untimed&&ticks>=DEADLINE){phase=TIMEOUT;reason=3;return phase;}
 if(mode==FALL){
  fallTicks++;vy--;px=clamp(px+vx,4,94);py+=vy;tx=px;ty=py;
  if(py<camera-4){phase=LOSS;event=3;}return phase;
 }
 angle=(angle+q->speed)&63;
 if(lock){if(!(mask&16))lock=0;tip();return phase;}
 if(mask&16){
  if(mode==REST){mode=REACH;hold=atMax=0;}
  hold++;started=1;length=clamp(length+2,BASELEN,MAXLEN);tip();
  if(can_hit(angle,length)){
   const Pin n=q->p[anchor+1];catchX=tx;catchY=ty;catchDistance=distance(tx,ty,n);
   catches++;score=catches*100;event=1;lock=1;land_anchor(anchor+1);
   if(anchor==q->goal){phase=CLEAR;score+=50;}
   return phase;
  }
  if(length==MAXLEN&&++atMax>=DROP_WAIT){fall(2);return phase;}
 }else if(mode==REACH){
  if(length>=13){fall(1);return phase;}
  mode=REST;hold=atMax=0;length=BASELEN;tip();
 }else tip();
 return phase;
}
/* Host/UI suspension is not a missed player release. Preserve attachment or an
   already-falling pod; discard only the interrupted extension and input latch. */
void rotary_quiesce(void){if(phase)return;if(mode==REACH){mode=REST;length=BASELEN;hold=atMax=0;tip();}lock=0;}
int rotary_get(int i){
 if(i>=40&&i<40+MAXPINS*2){int k=(i-40)/2;if(k>course()->goal)return -1;return (i-40)%2?course()->p[k].h:course()->p[k].x;}
 switch(i){
 case 0:return phase;case 1:return ticks;case 2:return anchor;case 3:return course()->goal;
 case 4:return angle;case 5:return length;case 6:return mode;case 7:return lock;
 case 8:return px;case 9:return py;case 10:return tx;case 11:return ty;case 12:return camera;
 case 13:return hold;case 14:return atMax;case 15:return vy;case 16:return vx;case 17:return score;
 case 18:return event;case 19:return reason;case 20:return started;
 case 21:return catchX;case 22:return catchY;case 23:return catchDistance;case 24:return catches;
 case 25:return fallTicks;case 26:return peak;case 27:return level;case 28:return trial;case 29:return untimed;
 case 30:return hint();case 31:return course()->speed;case 32:return course()->tolerance;
 case 33:return trial&&!untimed?DEADLINE-ticks:-1;
 case 34:return MAXLEN;case 35:return BASELEN;default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int i=0;i<62;i++)printf("%d%c",rotary_get(i),i==61?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;rotary_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;rotary_tick(a);}else if(op==2)rotary_quiesce();else return 2;emit();}return 0;}
#endif
