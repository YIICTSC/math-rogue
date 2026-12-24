/* Learning Rogue: Bounce Gravity Observatory, independently written.
   This fixed-point simulation contains no upstream source, level, art or sound. */
typedef int i32;
enum { LEFT=1, RIGHT=2, UP=4, DOWN=8, A=16, B=32, FIELD=0, CLEAR=1, LOST=2 };
enum { FP=256, XMIN=7*FP, XMAX=121*FP, YMIN=15*FP, YMAX=56*FP, RAD=3*FP };
typedef struct { i32 x1,y1,x2,y2; } Rect;
typedef struct { i32 start, targets[4], hazards[2], hn, blocks; Rect b[2]; } Route;
/* New boards designed for the 128x64 observatory: stamps alternate floor and
   ceiling; the fourth marked surface is the exit. Hazards lie away from marks. */
static const Route boards[]={
 {12,{36,94,30,115},{65,65},0,0,{{0}}},
 {117,{89,27,102,13},{55,78},1,1,{{54,28,69,36},{0}}},
 {13,{31,105,57,117},{83,67},1,1,{{61,27,73,39},{0}}},
 {115,{95,32,84,16},{60,58},1,2,{{42,25,55,33},{82,39,97,46}}},
 {11,{44,105,23,112},{73,53},1,2,{{52,34,67,42},{78,20,91,28}}},
 {117,{98,22,79,13},{59,50},1,2,{{48,32,62,40},{79,19,92,27}}},
 {14,{30,90,48,116},{72,67},2,2,{{53,25,66,36},{86,35,98,43}}},
 {114,{82,29,96,15},{60,112},2,2,{{45,31,58,43},{79,22,96,29}}},
};
static const Route shortBoards[]={
 {12,{37,91,115,0},{66,15},2,0,{{0}}},
 {116,{86,31,13,0},{59,113},2,1,{{54,26,67,37},{0}}},
};
static i32 short_run,stage,score,lives,state,phase,target_count,gravity;
static i32 x,y,vx,vy,jump_ready,age,serial,bounces,wall_bounces,jumps,brakes,last,reason;
static i32 current_press;
static i32 clamp(i32 x,i32 low,i32 high){return x<low?low:x>high?high:x;}
static i32 absn(i32 x){return x<0?-x:x;}
static const Route *route(void){return short_run?&shortBoards[stage]:&boards[stage];}
static i32 inside(i32 v,i32 lo,i32 hi){return v>lo&&v<hi;}
static void reset_ball(void){
  const Route *r=route();
  x=r->start*FP; y=gravity>0?YMIN+5*FP:YMAX-5*FP;
  vx=0;vy=gravity*120;jump_ready=0;last=0;
}
void bounce_begin(i32 s,i32 level){
  short_run=s!=0;stage=short_run?(level&1):clamp(level,0,7);
  score=0;lives=3;state=FIELD;phase=0;target_count=short_run?3:4;
  gravity=1;age=serial=bounces=wall_bounces=jumps=brakes=reason=current_press=0;
  reset_ball();
}
static i32 in_mark(i32 px,i32 mark){return absn(px-mark*FP)<=7*FP;}
static i32 in_heat(i32 px,i32 polarity){
 const Route *r=route();
 if(r->hn==0)return 0;
 if(polarity>0 && in_mark(px,r->hazards[0]))return 1;
 if(polarity<0 && r->hn>1 && in_mark(px,r->hazards[1]))return 1;
 return 0;
}
static void damage(void){
 lives--;serial++;reason=1;
 if(lives<=0){state=LOST;return;}
 reset_ball();
}
static void surface(i32 polarity,i32 px){
  bounces++;serial++;last=1;jump_ready=1;
  if(polarity!=gravity)return;
  const Route *r=route();
  // Only physically reaching the active, gravity-facing surface can ink a mark.
  if(in_mark(px,r->targets[phase])){
    if(phase==target_count-1){score+=120+40*lives;phase++;state=CLEAR;last=4;return;}
    score+=100;phase++;gravity=-gravity;last=3;return;
  }
  if(in_heat(px,polarity)){damage();last=5;}
}
static void bounce_x(i32 n){
  vx= -n*3/4;
  if(absn(vx)<180)vx=n>0?-180:180;
  if(vx==0)vx=180;
  wall_bounces++;serial++;last=2;jump_ready=1;
}
static void bounce_y(i32 n){
  i32 speed=absn(n)*3/4;
  if(speed<370)speed=370;
  vy=n>0?-speed:speed;
}
i32 bounce_tick(i32 bits,i32 expired){
 if(state!=FIELD)return state;
 if(expired){state=LOST;reason=2;serial++;return state;}
 age++;
 i32 edge=bits&~current_press;current_press=bits;last=0;
 if((bits&LEFT)&&!(bits&RIGHT))vx-=38;
 else if((bits&RIGHT)&&!(bits&LEFT))vx+=38;
 else vx=vx*31/32;
 if(bits&(B|DOWN)){
   vx=vx*4/5; if(vy*gravity < -400)vy=-gravity*400;
   brakes++;
 }
 if((edge&A)&&jump_ready){
   vy=-gravity*1100; jump_ready=0;jumps++;serial++;last=6;
 }
 vx=clamp(vx,-650,650);
 vy=clamp(vy+gravity*33,-1180,1180);
 const Route *r=route();
 // Axis-separated fixed-point collision: the fast step cannot cross a solid
 // obstacle wider than its maximum displacement. No floating point required.
 i32 nx=x+vx;
 if(nx<XMIN){x=XMIN;bounce_x(vx);}
 else if(nx>XMAX){x=XMAX;bounce_x(vx);}
 else{
  i32 hit=0;
  for(i32 k=0;k<r->blocks;k++){
   const Rect *o=&r->b[k]; i32 l=o->x1*FP-RAD,rr=o->x2*FP+RAD,top=o->y1*FP-RAD,bot=o->y2*FP+RAD;
   if(!inside(y,top,bot))continue;
   if(vx>0&&x<=l&&nx>l){x=l;bounce_x(vx);hit=1;break;}
   if(vx<0&&x>=rr&&nx<rr){x=rr;bounce_x(vx);hit=1;break;}
  }
  if(!hit)x=nx;
 }
 i32 ny=y+vy;
 if(ny<YMIN){y=YMIN;bounce_y(vy);surface(-1,x);}
 else if(ny>YMAX){y=YMAX;bounce_y(vy);surface(1,x);}
 else{
  i32 hit=0;
  for(i32 k=0;k<r->blocks;k++){
   const Rect *o=&r->b[k];i32 l=o->x1*FP-RAD,rr=o->x2*FP+RAD,top=o->y1*FP-RAD,bot=o->y2*FP+RAD;
   if(!inside(x,l,rr))continue;
   if(vy>0&&y<=top&&ny>top){y=top;bounce_y(vy);serial++;bounces++;jump_ready=1;last=1;hit=1;break;}
   if(vy<0&&y>=bot&&ny<bot){y=bot;bounce_y(vy);serial++;bounces++;jump_ready=1;last=1;hit=1;break;}
  }
  if(!hit)y=ny;
 }
 return state;
}
i32 bounce_get(i32 k){
 const Route *r=route();
 switch(k){
 case 0:return state;case 1:return stage;case 2:return short_run;case 3:return phase;case 4:return target_count;
 case 5:return gravity;case 6:return x;case 7:return y;case 8:return vx;case 9:return vy;case 10:return lives;
 case 11:return score;case 12:return age;case 13:return jump_ready;case 14:return serial;case 15:return last;
 case 16:return bounces;case 17:return wall_bounces;case 18:return jumps;case 19:return brakes;case 20:return reason;
 case 21:return r->targets[0];case 22:return r->targets[1];case 23:return r->targets[2];case 24:return r->targets[3];
 case 25:return r->hazards[0];case 26:return r->hazards[1];case 27:return r->hn;case 28:return r->blocks;
 case 29:return r->b[0].x1;case 30:return r->b[0].y1;case 31:return r->b[0].x2;case 32:return r->b[0].y2;
 case 33:return r->b[1].x1;case 34:return r->b[1].y1;case 35:return r->b[1].x2;case 36:return r->b[1].y2;
 default:return 0;
 }
}
#ifdef BOUNCE_NATIVE
#include <stdio.h>
int main(void){
 char cmd; int a,b;
 while(scanf(" %c%d%d",&cmd,&a,&b)==3){
  if(cmd=='b')bounce_begin(a,b);else if(cmd=='t')bounce_tick(a,b);else return 2;
  for(int i=0;i<37;i++)printf("%d%c",bounce_get(i),i==36?'\n':' ');
 }
 return 0;
}
#endif
