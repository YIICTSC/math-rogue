// Original Learning Rogue glider. See public/arcade/cloud-height-control/SOURCE.txt.
#ifdef __wasm__
#define API __attribute__((visibility("default")))
#else
#define API
#endif
struct Gate { int altitude, cloud; };
static constexpr Gate route[9][4]={
 {{18,34},{50,34},{34,34},{34,34}},{{18,34},{50,34},{34,34},{18,50}},
 {{50,18},{34,50},{18,18},{50,34}},{{34,18},{18,50},{50,50},{34,18}},
 {{50,34},{18,18},{34,50},{18,34}},{{34,34},{50,18},{18,18},{34,50}},
 {{18,50},{34,18},{50,50},{18,18}},{{50,50},{34,50},{18,34},{34,18}},
 {{34,34},{18,18},{50,18},{50,50}},
};
enum {Left=1,Right=2,Up=4,Down=8,A=16,B=32,Menu=64};
enum {Flight=0,Clear=1,Time=2,Grounded=3};
enum {Nothing=0,ArmHigh=1,ArmLow=2,Entry=3,Pass=4,Strike=5,Win=6,Stop=7,Pause=8};
static struct {int stage,x,y,count,gate,miss,ticks,age,tag,phase,entered,score,cue,paused,rest;} s;
static int clamp(int n,int lo,int hi){return n<lo?lo:n>hi?hi:n;}
static Gate gate(){return route[s.stage][s.gate<s.count?s.gate:s.count-1];}
static void relaunch(){s.x=14;s.y=34;s.tag=0;s.entered=0;}
extern "C" {
API void height_begin(int stage,int duration){
 s.stage=clamp(stage,0,8);s.count=s.stage==0?2:4;s.ticks=s.stage==0&&duration>0?duration:-1;
 s.gate=s.miss=s.age=s.phase=s.score=s.cue=s.paused=s.rest=0;relaunch();
}
API int height_end(){if(s.phase==Flight){s.phase=Time;s.paused=0;s.cue=Stop;}return s.phase;}
API int height_step(int held,int edge){
 s.cue=Nothing;if(s.phase!=Flight)return 0;
 if(edge&Menu){s.paused=!s.paused;return s.cue=Pause;}
 if(s.paused)return 0;
 if(s.age<1000000000)++s.age;
 if(s.ticks>0&&!--s.ticks){height_end();return s.cue;}
 if(s.rest>0)--s.rest;
 const int tag=edge&(A|B);
 if(tag==A){s.tag=1;s.cue=ArmHigh;}
 if(tag==B){s.tag=2;s.cue=ArmLow;}
 if(s.rest>0)return s.cue;
 const int prior=s.x, aim=held|edge;
 const int dx=(!!(aim&Right)-!!(aim&Left))*3,dy=(!!(aim&Down)-!!(aim&Up))*2;
 const Gate g=gate();
 s.x=clamp(s.x+dx,8,109);s.y=clamp(s.y+dy,16,52);
 if(s.x>=74&&prior<=98){
  const int need=g.altitude<=g.cloud?1:2;
  if(s.y<g.altitude-5||s.y>g.altitude+5||s.tag!=need){
   if(++s.miss>=3){s.phase=Grounded;s.cue=Stop;}
   else {relaunch();s.rest=8;s.cue=Strike;}
   return s.cue;
  }
  if(!s.entered){s.entered=1;s.cue=Entry;}
 }
 if(s.x<74)s.entered=0;
 if(s.entered&&prior<98&&s.x>=98&&dx>0){
  ++s.gate;s.score+=100+(s.miss==0?20:0)+(s.y==g.altitude?20:0);
  if(s.gate==s.count){s.phase=Clear;return s.cue=Win;}
  relaunch();s.rest=8;return s.cue=Pass;
 }
 return s.cue;
}
API int height_get(int f){
 switch(f){
 case 0:return s.phase;case 1:return s.stage;case 2:return s.gate;case 3:return s.count;case 4:return s.miss;
 case 5:return s.x;case 6:return s.y;case 7:return gate().altitude;case 8:return gate().cloud;case 9:return s.tag;
 case 10:return s.ticks;case 11:return s.age;case 12:return s.paused;case 13:return s.cue;
 case 14:return s.score;case 15:return s.entered;case 16:return s.rest;default:return -1;
 }
}
}
