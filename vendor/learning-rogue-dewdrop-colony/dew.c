/* Learning Rogue Dewdrop Colony. New C11 game based only on abstract
   size/absorption/division facts in the author's Orbs README.
   No upstream source, original design, ROM, music, artwork or assets used. */
#ifndef __wasm__
#include <stdio.h>
#endif
enum { FP=16,W=96,H=56,N=16,L=1,R=2,U=4,D=8,A=16,B=32,MARK=100 };
typedef struct { int x,y,dx,dy,mass,settle; } Drop;
typedef struct { int x,y,mass,dx,dy; } Seed;
typedef struct { int px,py,start,n; Seed seeds[6]; } Course;
static const Course courses[9]={
 {19,29,25,3,{{32,15,9,-1,1},{39,43,16,0,-1},{73,27,64,-1,0}}},
 {15,15,25,4,{{32,13,8,1,0},{31,42,12,-1,-1},{50,29,16,0,1},{77,34,81,-1,0}}},
 {21,42,25,4,{{28,15,9,1,1},{42,37,12,-1,0},{63,12,16,0,1},{77,35,81,-1,-1}}},
 {46,29,25,4,{{18,12,9,1,0},{18,44,9,1,-1},{74,12,16,-1,0},{73,42,81,-1,1}}},
 {16,29,25,5,{{25,11,9,1,0},{37,47,9,0,-1},{49,19,16,-1,1},{68,12,20,0,1},{75,39,100,-1,0}}},
 {76,29,25,5,{{62,15,9,-1,1},{57,44,12,1,-1},{39,13,8,1,0},{29,40,16,0,-1},{19,24,100,1,0}}},
 {48,13,25,5,{{15,25,9,1,1},{30,44,16,0,-1},{54,41,16,-1,0},{74,15,9,-1,1},{78,40,100,-1,-1}}},
 {48,42,25,6,{{15,11,8,1,1},{15,42,12,1,-1},{35,12,9,0,1},{65,12,16,0,1},{77,34,20,-1,0},{47,25,100,1,-1}}},
 {20,28,25,3,{{32,16,9,-1,1},{38,42,16,0,-1},{72,27,81,-1,0}}}
};
static Drop d[N];
static int stage,trial,host,phase,age,px,py,mass,mode,grace,aimX,aimY;
static int pulseX,pulseY,pulseDX,pulseDY,pulseLife,pulseWait;
static int splits,absorbed,merged,damage,score,initialMass,totalStart,emitCount,rejects,event,serial;
static int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
static int sign(int x){return (x>0)-(x<0);}
static int radius(int m){if(m<=0)return 0;int r=1;while(r*r<m)r++;return r;}
static int count(void){int n=0;for(int i=0;i<N;i++)n+=d[i].mass>0;return n;}
static int sum(void){int n=mass;for(int i=0;i<N;i++)n+=d[i].mass;return n;}
static int distance2(int ax,int ay,int bx,int by){int x=ax-bx,y=ay-by;return x*x+y*y;}
static int touch(int ax,int ay,int ra,int bx,int by,int rb){int r=(ra+rb)*FP;return distance2(ax,ay,bx,by)<=r*r;}
static void confine(Drop *o){
 int r=radius(o->mass)*FP;
 if(o->x<r){o->x=r;o->dx=1;}if(o->x>W*FP-r){o->x=W*FP-r;o->dx=-1;}
 if(o->y<r){o->y=r;o->dy=1;}if(o->y>H*FP-r){o->y=H*FP-r;o->dy=-1;}
}
static void confinePlayer(void){int r=radius(mass)*FP;px=clamp(px,r,W*FP-r);py=clamp(py,r,H*FP-r);}
static void install(int i,int x,int y,int m,int dx,int dy,int settle){
 d[i].x=x;d[i].y=y;d[i].mass=m;d[i].dx=dx;d[i].dy=dy;d[i].settle=settle;confine(&d[i]);
}
void dew_begin(int which,int shortMode,int hostClock){
 trial=!!shortMode;host=!!hostClock;stage=trial?8:clamp(which,0,7);
 const Course *q=&courses[stage];phase=age=mode=pulseX=pulseY=pulseDX=pulseDY=pulseLife=pulseWait=0;
 splits=absorbed=merged=damage=score=emitCount=rejects=event=serial=0;
 mass=initialMass=q->start;px=q->px*FP;py=q->py*FP;grace=8;aimX=1;aimY=0;
 for(int i=0;i<N;i++){d[i].mass=d[i].x=d[i].y=d[i].dx=d[i].dy=d[i].settle=0;}
 for(int i=0;i<q->n;i++)install(i,q->seeds[i].x*FP,q->seeds[i].y*FP,q->seeds[i].mass,q->seeds[i].dx,q->seeds[i].dy,0);
 totalStart=sum();confinePlayer();
}
static int drift(int m){return clamp(18-radius(m),4,15);}
static int speed(void){return clamp(36-radius(mass),15,31);}
static void moveDrops(void){
 for(int i=0;i<N;i++)if(d[i].mass){
  Drop *o=&d[i];if(o->settle>0)o->settle--;
  int v=drift(o->mass);if(o->dx&&o->dy)v=v*3/4;
  o->x+=o->dx*v;o->y+=o->dy*v;confine(o);
 }
 for(int i=0;i<N;i++)if(d[i].mass&&!d[i].settle)for(int j=i+1;j<N;j++)if(d[i].mass&&d[j].mass&&!d[i].settle&&!d[j].settle){
  Drop *p=&d[i],*q=&d[j];if(!touch(p->x,p->y,radius(p->mass),q->x,q->y,radius(q->mass)))continue;
  if(p->mass==q->mass){
   // Equal size: separate gently instead of declaring a larger orb.
   int sx=sign(q->x-p->x),sy=sign(q->y-p->y);if(!sx&&!sy)sx=1;
   p->dx=-sx;p->dy=-sy;q->dx=sx;q->dy=sy;p->settle=q->settle=7;
  }else {
   Drop *large=p->mass>q->mass?p:q,*little=large==p?q:p;
   large->mass+=little->mass;little->mass=0;large->settle=5;confine(large);
   merged++;event=4;serial++;
  }
 }
}
static int freeSlot(void){for(int j=0;j<N;j++)if(!d[j].mass)return j;return -1;}
static void divide(int i){
 Drop *o=&d[i];int j=freeSlot();if(j<0||o->mass<16||o->settle>0){rejects++;event=6;serial++;return;}
 int a=o->mass/2,b=o->mass-a,oldX=o->x,oldY=o->y;
 // Send the two fresh droplets gently apart in opposite perpendicular
 // directions; a short rejoining delay is part of this original lab.
 int sx=-pulseDY,sy=pulseDX;if(!sx&&!sy)sy=1;
 int spread=(radius(a)+radius(b)+2)*FP/2;
 if(sx&&sy)spread=spread*3/4;
 install(i,oldX-sx*spread,oldY-sy*spread,a,-sx,-sy,12);
 install(j,oldX+sx*spread,oldY+sy*spread,b,sx,sy,12);
 splits++;event=1;serial++;
}
static void launch(void){
 if(!mode||pulseLife||pulseWait||(!aimX&&!aimY))return;
 pulseX=px; pulseY=py;pulseDX=aimX;pulseDY=aimY;pulseLife=26;pulseWait=6;
 emitCount++;event=5;serial++;
}
static void movePulse(void){
 if(pulseWait>0)pulseWait--;
 if(!pulseLife)return;
 int mv=(pulseDX&&pulseDY)?45:64;
 // Small steps make contacts with a moving drop genuine, not grid skips.
 for(int k=0;k<4;k++){
  pulseX+=pulseDX*(mv/4);pulseY+=pulseDY*(mv/4);
  if(pulseX<0||pulseX>W*FP||pulseY<0||pulseY>H*FP){pulseLife=0;return;}
  for(int i=0;i<N;i++)if(d[i].mass&&touch(pulseX,pulseY,1,d[i].x,d[i].y,radius(d[i].mass))){
   pulseLife=0;divide(i);return;
  }
 }
 pulseLife--;
}
static void absorbOrShrink(void){
 if(mode||grace>0)return;
 for(int i=0;i<N;i++)if(d[i].mass&&touch(px,py,radius(mass),d[i].x,d[i].y,radius(d[i].mass))){
  if(mass>d[i].mass){mass+=d[i].mass;d[i].mass=0;absorbed++;event=2;serial++;confinePlayer();}
  else if(mass<d[i].mass){
   int amount=mass<=8?mass:5;mass-=amount;d[i].mass+=amount;confine(&d[i]);
   damage++;event=3;serial++;
   if(mass<4){phase=2;mass=0;score=0;return;}
   grace=9;confinePlayer();return;
  }else{
   // A same-sized collision cannot award a sample or reduce the player.
   int dx=sign(px-d[i].x),dy=sign(py-d[i].y);if(!dx&&!dy)dx=1;
   px+=dx*FP;py+=dy*FP;confinePlayer();
   d[i].dx=-dx;d[i].dy=-dy;d[i].settle=4;
  }
 }
}
int dew_tick(int held,int edge){
 if(phase)return phase;
 age++;event=0;
 if(edge&B){mode=!mode;if(!mode){grace=5;pulseLife=0;}}
 int dx=((held&R)!=0)-((held&L)!=0),dy=((held&D)!=0)-((held&U)!=0);
 if(mode){
  if(dx||dy){aimX=dx;aimY=dy;}
  // Direction steers the non-musical, fictional light dot. A can send
  // another dot along the current aim when its previous one has finished.
  if(dx||dy||edge&A)launch();
 }else{
  if(dx||dy){aimX=dx;aimY=dy;}
  int v=speed();if(dx&&dy)v=v*3/4;px+=dx*v;py+=dy*v;confinePlayer();
 }
 if(grace>0)grace--;
 moveDrops();movePulse();absorbOrShrink();
 if(!phase&&count()==0&&splits>0){phase=1;score=mass+absorbed*15+splits*5+80;event=7;serial++;}
 return phase;
}
int dew_get(int i){
 switch(i){
 case 0:return phase;case 1:return age;case 2:return px;case 3:return py;case 4:return mass;case 5:return radius(mass);case 6:return mode;case 7:return grace;
 case 8:return aimX;case 9:return aimY;case 10:return pulseX;case 11:return pulseY;case 12:return pulseLife;
 case 13:return pulseWait;case 14:return splits;case 15:return absorbed;case 16:return merged;case 17:return damage;case 18:return count();
 case 19:return score;case 20:return -1;case 21:return host;case 22:return stage;case 23:return event;case 24:return serial;case 25:return totalStart;
 case 26:return sum();case 27:return emitCount;case 28:return rejects;case 29:return trial;case 30:return initialMass;case 31:return speed();
 default:if(i>=MARK&&i<MARK+N*6){Drop *o=&d[(i-MARK)/6];switch((i-MARK)%6){case 0:return o->mass;case 1:return o->x;case 2:return o->y;case 3:return o->dx;case 4:return o->dy;default:return o->settle;}}return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int i=0;i<32;i++)printf("%d,",dew_get(i));for(int i=0;i<N*6;i++)printf("%d%c",dew_get(MARK+i),i==N*6-1?'\n':',');fflush(stdout);}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;dew_begin(a,b,c);}else if(op==1){if(scanf("%d%d",&a,&b)!=2)return 2;dew_tick(a,b);}else return 2;emit();}return 0;}
#endif
