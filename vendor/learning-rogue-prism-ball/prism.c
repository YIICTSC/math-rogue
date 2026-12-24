/*
 * Learning Rogue Prism Ball Lab. Entirely original portable teaching arcade,
 * based only on the abstract pattern-selecting ball rules of Diamonds.
 * No upstream code, course, media, hardware or assets is contained here.
 */
#ifndef __wasm__
#include <stdio.h>
#endif
enum { W=12,H=7,CELLS=84,FP=16,T=128,RAD=24,MAXVX=28,VY=28 };
enum { WALL=1,TARGET=10,SWITCH=20,SEAL=30,HAZARD=31 };
static int tiles[CELLS],stage,trial,host,phase,age,x,y,vx,vy,mode,lives,initial,left,cleared,changes,blocked,sealHits,damage,score,event,serial;
static int baseX,baseY,baseVY,seal;
static int startLives;
typedef struct { int count,flip,cs[5],sealCol,wallCol,wallRow,extraMode,extraCol,extraRow; } Course;
/* All nine layouts are new. Coordinates express an authored progression,
   not imported or extracted source-level data. */
static const Course courses[9]={
 {2,0,{4,8,0,0,0},2,-1,0,-1,0,0},
 {3,0,{3,7,5,0,0},9,-1,0,-1,0,0},
 {3,1,{8,3,6,0,0},2,10,3,-1,0,0},
 {3,0,{6,2,9,0,0},4,5,3,-1,0,0},
 {4,1,{3,8,5,9,0},6,1,3,-1,0,0},
 {4,0,{7,3,9,5,0},2,6,3,1,4,1},
 {5,1,{6,2,8,4,9},3,5,3,-1,0,0},
 {5,0,{2,9,4,7,5},6,10,3,3,3,2},
 {2,0,{5,8,0,0,0},3,-1,0,-1,0,0}
};
static int absn(int n){return n<0?-n:n;}
static int clamp(int n,int lo,int hi){return n<lo?lo:n>hi?hi:n;}
static void put(int c,int r,int t){tiles[r*W+c]=t;}
static void populate(void){
 const Course *q=&courses[stage];
 for(int i=0;i<CELLS;i++)tiles[i]=0;
 int top=q->flip?H-1:0,bottom=q->flip?0:H-1;
 for(int m=0;m<q->count;m++){
  put(q->cs[m],top,TARGET+m);
  put(q->cs[m],bottom,SWITCH+m);
 }
 if(q->extraMode>=0)put(q->extraCol,q->extraRow,TARGET+q->extraMode);
 if(q->wallCol>=0)put(q->wallCol,q->wallRow,WALL);
 put(0,top,HAZARD);put(W-1,bottom,HAZARD);
 seal=bottom*W+q->sealCol;tiles[seal]=SEAL;
 baseX=q->cs[0]*T+T/2;baseY=H*T/2;baseVY=q->flip?VY:-VY;
 initial=q->count+(q->extraMode>=0);left=initial;cleared=0;x=baseX;y=baseY;vx=0;vy=baseVY;mode=0;score=0;
}
void prism_begin(int which,int shortMode,int hostClock){
 trial=!!shortMode;host=!!hostClock;stage=trial?8:clamp(which,0,7);
 startLives=trial?1:4;lives=startLives;phase=age=changes=blocked=sealHits=damage=event=serial=0;
 populate();
}
/* A contact always rebounds against a solid tile, even when the tile just
   changed. Mode matches are represented by an independent geometric mark. */
static void contact(int i){
 int t=tiles[i];if(t>=TARGET&&t<TARGET+5){
  if(t-TARGET==mode){tiles[i]=0;left--;cleared++;score=cleared*15;event=1;serial++;}
  else {blocked++;event=2;serial++;}
 }else if(t>=SWITCH&&t<SWITCH+5){
  if(mode!=t-SWITCH){mode=t-SWITCH;changes++;event=3;serial++;}
 }else if(t==SEAL){
  sealHits++;serial++;
  if(left==0){phase=1;score=cleared*15+80+lives*10;event=5;}
  else {event=4;}
 }else if(t==HAZARD){
  lives--;damage++;serial++;event=6;
  if(lives<=0){lives=0;phase=2;score=0;}
  else populate();
 }
}
/* Axis separated swept one-pixel contacts. Only the boundary crossed along
   that axis reflects. At most one tile operation per substep. */
static int overlaps(int xx,int yy,int col,int row){
 return xx+RAD>col*T&&xx-RAD<(col+1)*T&&yy+RAD>row*T&&yy-RAD<(row+1)*T;
}
static int tileAt(int xx,int yy,int axis,int sign){
 int l=clamp((xx-RAD)/T,0,W-1),r=clamp((xx+RAD)/T,0,W-1);
 int t=clamp((yy-RAD)/T,0,H-1),b=clamp((yy+RAD)/T,0,H-1);
 // If the leading edge overlaps more than one tile, use the closest
 // tile centre across the perpendicular axis rather than index order.
 int best=-1,dist=100000;
 for(int row=t;row<=b;row++)for(int col=l;col<=r;col++){
  int i=row*W+col;
  if(!tiles[i]||!overlaps(xx,yy,col,row))continue;
  int d=axis?absn(xx-(col*T+T/2)):absn(yy-(row*T+T/2));
  int edge=axis?row:col;
  if(best<0||d<dist||(d==dist&&((sign>0&&edge<(axis?best/W:best%W))||(sign<0&&edge>(axis?best/W:best%W))))){best=i;dist=d;}
 }
 return best;
}
static void moveAxis(int axis,int delta){
 if(!delta||phase)return;
 int sign=delta>0?1:-1,remain=absn(delta);
 while(remain>0){
  int step=remain>FP?FP:remain;remain-=step;
  int xx=x+(axis?0:sign*step),yy=y+(axis?sign*step:0);
  if(xx<RAD||xx>W*T-RAD||yy<RAD||yy>H*T-RAD){
   if(axis)vy=-vy;else vx=-vx;
   return;
  }
  int i=tileAt(xx,yy,axis,sign);
  if(i>=0){
   if(axis)vy=-vy;else vx=-vx;
   contact(i);return;
  }
  x=xx;y=yy;
 }
}
int prism_tick(int held){
 if(phase)return phase;
 age++;event=0;
 // Held left/right accelerates; no input brakes with inertia, never jumps.
 int dir=((held&2)!=0)-((held&1)!=0);
 if(dir)vx=clamp(vx+dir*5,-MAXVX,MAXVX);
 else if(vx>0)vx=clamp(vx-5,0,MAXVX);
 else if(vx<0)vx=clamp(vx+5,-MAXVX,0);
 int old=damage;
 moveAxis(0,vx);
 if(damage==old&&!phase)moveAxis(1,vy);
 return phase;
}
int prism_get(int i){
 switch(i){
 case 0:return phase;case 1:return age;case 2:return x;case 3:return y;case 4:return vx;case 5:return vy;case 6:return mode;
 case 7:return lives;case 8:return left;case 9:return initial;case 10:return cleared;case 11:return changes;case 12:return blocked;
 case 13:return sealHits;case 14:return damage;case 15:return score;case 16:return -1;case 17:return host;case 18:return stage;
 case 19:return event;case 20:return serial;case 21:return seal;case 22:return trial;case 23:return startLives;case 24:return courses[stage].count;
 default:return i>=100&&i<100+CELLS?tiles[i-100]:-1;
 }
}
#ifndef __wasm__
static void emit(void){ for(int i=0;i<25;i++)printf("%d,",prism_get(i));for(int i=0;i<CELLS;i++)printf("%d%c",tiles[i],i==CELLS-1?'\n':','); }
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;prism_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;prism_tick(a);}else return 2;emit();}return 0;}
#endif
