// The rotation queue and drag/thrust ordering adapt Escape From Earth.ino
// L372–407 (excluding stunt scoring and original constants), copyright 2026 jaychugstein, MIT.
// All fixtures and fixed-point collision/docking/trim rules below are original.
#define OUT extern "C" __attribute__((visibility("default")))
struct Gate{int x,y,a,w;};
struct Route{int n;Gate gate[4];};
constexpr Route routes[]={
 {3,{{44,28,15,13},{101,41,1,13},{161,31,0,12}}},
 {3,{{46,22,14,12},{100,37,1,12},{168,25,15,12}}},
 {3,{{45,44,2,12},{97,29,15,11},{159,19,14,13}}},
 {3,{{40,22,15,12},{99,40,2,12},{172,28,0,11}}},
 {4,{{47,40,1,12},{104,24,15,12},{159,40,2,11},{219,27,15,12}}},
 {4,{{44,23,14,12},{110,39,0,11},{163,23,15,10},{227,40,1,11}}},
 {4,{{50,38,2,11},{104,22,14,11},{163,35,1,11},{232,20,15,10}}},
 {4,{{48,23,15,11},{107,42,2,11},{175,21,14,10},{239,35,0,10}}}
};
constexpr Route trialRoute={2,{{38,29,15,13},{98,40,1,13}}};
constexpr int Q=256;
constexpr int dx[]={256,236,181,98,0,-98,-181,-236,-256,-236,-181,-98,0,98,181,236};
constexpr int dy[]={0,98,181,236,256,236,181,98,0,-98,-181,-236,-256,-236,-181,-98};
static struct{const Route*r;int x,y,vx,vy,angle,queue,mask,held,age,pass,phase,trial,errors,score,boost,turn,event,serial; }st;
static bool untimed;
static int limit(int a,int lo,int hi){return a<lo?lo:a>hi?hi:a;}
static int abs_(int a){return a<0?-a:a;}
static void note(int n){st.event=n;++st.serial;}
OUT void gl_start(int stage,int trial){
 st.r=trial?&trialRoute:&routes[limit(stage,0,7)];
 st.x=12*Q;st.y=34*Q;st.vx=0;st.vy=0;st.angle=st.queue=st.mask=st.held=0;
 st.age=st.pass=st.phase=st.errors=st.score=st.boost=st.turn=st.event=st.serial=0;st.trial=trial?1:0;untimed=trial==2;
}
OUT void gl_release(){st.mask=st.held=0;}
OUT void gl_tick(int mask){
 if(!st.r||st.phase)return;
 ++st.age;
 const int fresh=mask&~st.mask;
 if(fresh&16){st.queue=limit(st.queue+4,0,12);note(1);}
 const int steering=((mask&2)?1:0)-((mask&1)?1:0);
 if(steering!=0){if((fresh&3)||((++st.held)>=8)){if(!st.queue){st.angle=(st.angle+steering+16)&15;++st.turn;note(1);}st.held=0;}}else st.held=0;
 if(st.queue){st.angle=(st.angle+15)&15;--st.queue;++st.turn;}
 st.mask=mask;
 const Gate &g=st.r->gate[st.pass];
 const bool boost=(mask&32)!=0;
 if(!boost&&!st.boost){
  if(st.trial&&!untimed&&st.age>=750){st.phase=3;note(8);}
  return;
 }
 int trim=((mask&8)?1:0)-((mask&4)?1:0);
 st.vy+=4+trim*85;
 if(boost){st.vx+=dx[st.angle]*53/Q;st.vy+=dy[st.angle]*53/Q;++st.boost;if(fresh&32)note(2);}
 // Fixed-point drag. Trim remains effective even with the throttle held.
 st.vx=limit(st.vx*240/Q,-300,700);
 st.vy=limit(st.vy*220/Q,-475,475);
 const int prev=st.x;
 st.x=limit(st.x+st.vx,8*Q,280*Q);
 st.y+=st.vy;
 if(st.y<12*Q){st.y=12*Q;st.vy=0;}else if(st.y>57*Q){st.y=57*Q;st.vy=0;}
 if(prev<g.x*Q&&st.x>=g.x*Q){
  int yerr=abs_(st.y-g.y*Q);
  if(st.angle==g.a&&yerr<=g.w*Q){
   ++st.pass;st.score+=100+((g.w*Q-yerr)/Q)*3;note(3);
   if(st.pass==st.r->n){st.phase=1;st.score+=st.trial&&!untimed?limit((750-st.age)/5,0,150):100;note(4);}
  }else{
   ++st.errors;note(st.angle==g.a?6:5);st.x=(g.x-19)*Q;st.vx=64;st.vy=0;
   if(st.errors>=(st.trial?4:6)){st.phase=2;note(7);}
  }
 }
 if(!st.phase&&st.trial&&!untimed&&st.age>=750){st.phase=3;note(8);}
}
OUT int gl_get(int k){
 if(!st.r)return 0;
 int index=st.pass<st.r->n?st.pass:st.r->n-1;
 const Gate &g=st.r->gate[index];
 switch(k){case 0:return st.phase;case 1:return st.age;case 2:return st.x/Q;case 3:return st.y/Q;
 case 4:return st.angle;case 5:return st.queue;case 6:return st.pass;case 7:return st.r->n;
 case 8:return g.x;case 9:return g.y;case 10:return g.a;case 11:return g.w;case 12:return st.errors;case 13:return st.score;
 case 14:return st.boost;case 15:return st.turn;case 16:return st.event;case 17:return st.serial;case 18:return st.trial;case 19:return st.trial?750:0;
 case 20:return st.vx;case 21:return st.vy;}return 0;
}
