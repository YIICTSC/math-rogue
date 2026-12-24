/* Learning Rogue: Lift Pulse Relay. Independent fixed-point implementation.
   No source, art, level, sound, ROM or original game assets are incorporated. */
typedef int i32;
enum{FP=256,A=16,PLAY=0,CLEAR=1,LOST=2,LEFT=0,RIGHT=1};
enum{XLO=9*FP,XHI=119*FP,YLO=14*FP,YHI=57*FP,RAD=2*FP};
typedef struct {i32 half,speed,rate,goal,from[2],seq[2][6];} Course;
static const Course courses[]={
 {12,460,40,8,{34,34},{{29,39,27,40,33,42},{37,32,43,29,38,31}}},
 {12,480,44,8,{29,40},{{39,25,40,32,37,27},{28,39,26,43,31,36}}},
 {11,495,48,9,{37,29},{{25,41,30,45,28,38},{40,26,44,30,39,25}}},
 {11,515,50,9,{30,38},{{42,28,37,24,41,30},{27,41,25,36,30,44}}},
 {10,530,54,10,{36,30},{{27,43,32,25,41,35},{42,25,37,29,44,31}}},
 {10,550,57,10,{28,41},{{40,26,45,30,42,27},{25,44,32,39,27,42}}},
 {9,565,60,11,{40,28},{{29,44,26,40,31,45},{43,29,45,26,40,32}}},
 {9,585,64,12,{30,39},{{43,26,41,29,45,32},{27,45,31,42,25,37}}},
};
static const Course trials[]={
 {12,460,40,4,{34,34},{{29,40,28,39,32,42},{37,30,42,29,39,31}}},
 {11,500,48,4,{37,27},{{27,42,30,38,25,41},{41,27,44,29,37,26}}},
};
static i32 stage,short_run,status,reason,started,age,clock_ticks,x,y,vx,vy,side,travel,contacts,score,centered,jumps,last,pressed,serial;
static i32 center[2],dest[2],next_index[2],rate,half,goal;
static i32 absn(i32 a){return a<0?-a:a;}
static i32 clamp(i32 n,i32 lo,i32 hi){return n<lo?lo:n>hi?hi:n;}
static const Course *course(void){return short_run?&trials[stage]:&courses[stage];}
static void step_receiver(i32 i){
 i32 d=dest[i]-center[i];
 if(absn(d)<=rate)center[i]=dest[i];
 else center[i]+=d>0?rate:-rate;
}
void relay_begin(i32 s,i32 level){
 short_run=s!=0;stage=short_run?(level&1):clamp(level,0,7);const Course *c=course();
 status=reason=started=age=clock_ticks=travel=contacts=score=centered=jumps=last=pressed=serial=0;
 side=stage&1?LEFT:RIGHT;x=64*FP;y=35*FP;
 vx=side==RIGHT?c->speed:-c->speed;vy=0;
 half=c->half*FP;rate=c->rate;goal=c->goal;
 for(i32 i=0;i<2;i++){center[i]=c->from[i]*FP;dest[i]=c->seq[i][0]*FP;next_index[i]=1;}
}
static void fail(i32 why){status=LOST;reason=why;last=5;serial++;}
static void receiver_contact(void){
 i32 i=side;
 // Hit acceptance is physical center/ball overlap at the actual rail, not a
 // button score or a proximity timer. One wall arrival gives at most one point.
 if(absn(y-center[i])>half+RAD){fail(1);return;}
 contacts++;score+=100;last=2;serial++;
 if(absn(y-center[i])<=3*FP){score+=20;centered++;last=3;}
 if(contacts>=goal){status=CLEAR;last=4;return;}
 const Course*c=course();dest[i]=c->seq[i][next_index[i]++%6]*FP;
 side=1-i;
 i32 speed=clamp(absn(vx)+11,0,760);vx=side==RIGHT?speed:-speed;
 travel=0;
 // As the route progresses, rail height narrows gently, but is always readable.
 if(!short_run&&contacts%3==0&&half>8*FP)half-=FP/2;
}
i32 relay_tick(i32 bits,i32 expired){
 if(status!=PLAY)return status;
 if(expired){fail(4);return status;}
 clock_ticks++;last=0;const i32 edge=bits&~pressed;pressed=bits;
 if(!started){if(edge&A){started=1;last=1;serial++;}return status;}
 age++;travel++;
 if(edge&A){vy=-510;jumps++;last=1;serial++;}
 for(i32 j=0;j<2;j++)step_receiver(j);
 vy=clamp(vy+27,-510,800);y+=vy;
 if(y<YLO){y=YLO;fail(2);return status;}
 if(y>YHI){y=YHI;fail(3);return status;}
 x+=vx;
 if(side==RIGHT&&x>=XHI){x=XHI;receiver_contact();}
 else if(side==LEFT&&x<=XLO){x=XLO;receiver_contact();}
 return status;
}
i32 relay_get(i32 k){
 switch(k){
 case 0:return status;case 1:return stage;case 2:return short_run;case 3:return started;case 4:return goal;
 case 5:return side;case 6:return x;case 7:return y;case 8:return vx;case 9:return vy;
 case 10:return contacts;case 11:return score;case 12:return age;case 13:return clock_ticks;
 case 14:return centered;case 15:return jumps;case 16:return last;case 17:return reason;
 case 18:return center[0];case 19:return center[1];case 20:return dest[0];case 21:return dest[1];
 case 22:return half;case 23:return rate;case 24:return travel;case 25:return serial;case 26:return pressed&A?1:0;
 case 27:return XLO;case 28:return XHI;case 29:return YLO;case 30:return YHI;
 default:return 0;
 }
}
#ifdef RELAY_NATIVE
#include <stdio.h>
int main(void){
 char cmd; int a,b;
 while(scanf(" %c%d%d",&cmd,&a,&b)==3){
  if(cmd=='b')relay_begin(a,b);else if(cmd=='t')relay_tick(a,b);else return 2;
  for(int i=0;i<31;i++)printf("%d%c",relay_get(i),i==30?'\n':' ');
 }
 return 0;
}
#endif
