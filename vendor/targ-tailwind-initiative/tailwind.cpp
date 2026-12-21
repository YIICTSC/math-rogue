// Rule reference only: TEAM a.r.g., Arduventure, MIT initiative from ARDU_AB/battles.h L416–426.
// Brand-new noncombat relay schedules, arithmetic, ordering, energy and marks.
#include <stdint.h>
namespace {
constexpr int FULL=8,TRIAL=8,FRAME_LIMIT=570,LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
constexpr int pace[]{1,4,8},effort[]{0,1,3};
struct Checkpoint {int partner,wind,minGap,maxGap;};
struct Course {int charge,need,stations;Checkpoint gate[6];};
constexpr Course courses[]{
 {5,4,5,{{4,1,1,3},{7,0,-3,-1},{7,0,1,3},{4,0,-3,-1},{6,1,-2,-1},{0,0,0,0}}},
 {4,4,5,{{3,1,1,6},{4,-1,-2,-1},{8,2,1,3},{5,-1,-2,-1},{3,-1,-4,-1},{0,0,0,0}}},
 {6,5,6,{{2,0,1,2},{5,2,1,2},{6,-1,1,2},{7,1,-3,-1},{3,2,1,3},{5,-2,-4,-2}}},
 {7,5,6,{{9,2,1,2},{5,-1,-3,-1},{6,0,-2,-1},{4,2,1,4},{6,-1,1,2},{3,0,-2,-1}}},
 {5,5,6,{{4,1,1,6},{6,0,-3,-1},{3,-2,-5,-1},{7,0,1,3},{4,2,-2,-1},{8,1,-3,-1}}},
 {6,6,6,{{3,2,1,5},{4,0,-3,-1},{7,1,1,2},{9,0,-2,-1},{6,1,-2,-1},{2,-1,-2,-1}}},
 {7,6,6,{{2,-1,-3,-1},{6,2,1,4},{8,2,1,3},{6,-2,-4,-1},{4,1,1,5},{9,2,-3,-2}}},
 {7,6,6,{{5,-2,1,3},{5,1,-4,-1},{7,1,1,2},{4,-2,-3,-1},{4,2,1,7},{8,1,-3,-2}}},
 {4,3,3,{{5,2,1,2},{4,1,-3,-1},{7,1,1,3},{0,0,0,0},{0,0,0,0},{0,0,0,0}}}
};
struct State {int course,trial,tick,phase,time,choice,station,charge,pass,refill,last,lastGap,event,note;};
State s;
const Course& route(){return courses[s.course];}
const Checkpoint& gate(){return route().gate[s.station<route().stations?s.station:route().stations-1];}
int predicted(){return pace[s.choice]+gate().wind-gate().partner;}
void ring(int note){++s.event;s.note=note;}
void miss(int phase){s.phase=phase;ring(6);}
int score(){return s.phase==1?s.pass*100+s.charge*12+(s.refill?0:25):0;}
}
extern "C" {
int tailwind_begin(int stage,int trial){
 s.course=trial?TRIAL:(stage>=0&&stage<FULL?stage:0);s.trial=trial?1:0;
 s.tick=s.phase=s.choice=s.station=s.pass=s.refill=s.last=s.lastGap=s.event=s.note=0;
 s.time=trial==1?FRAME_LIMIT:0;s.charge=route().charge;return s.course;
}
int tailwind_tick(int key){
 if(s.phase)return s.phase;
 ++s.tick;if(s.time>0&&--s.time==0){s.time=0;miss(2);return s.phase;}
 if(key==LEFT||key==UP){s.choice=(s.choice+2)%3;return 0;}
 if(key==RIGHT||key==DOWN){s.choice=(s.choice+1)%3;return 0;}
 if(key==B){
  if(!s.refill&&s.charge<route().charge){
   const int charge=s.charge+2;s.charge=charge>route().charge?route().charge:charge;s.refill=1;ring(5);
  }
  return 0;
 }
 if(key!=A)return 0;
 const int need=effort[s.choice];
 if(need>s.charge){s.last=3;ring(1);return 0;}
 s.charge-=need;s.lastGap=predicted();
 const bool fit=s.lastGap>=gate().minGap&&s.lastGap<=gate().maxGap;
 if(fit){++s.pass;s.last=1;ring(2);}
 else {s.last=2;ring(1);}
 ++s.station;
 if(s.pass+route().stations-s.station<route().need){miss(3);return s.phase;}
 if(s.station==route().stations){s.phase=1;ring(4);}
 return s.phase;
}
int tailwind_get(int field){
 switch(field){
 case 0:return s.phase;case 1:return s.tick;case 2:return s.time;case 3:return s.choice;case 4:return s.station;
 case 5:return s.charge;case 6:return route().charge;case 7:return s.pass;case 8:return route().need;case 9:return route().stations;
 case 10:return gate().partner;case 11:return gate().wind;case 12:return gate().minGap;case 13:return gate().maxGap;
 case 14:return predicted();case 15:return s.refill;case 16:return s.last;case 17:return s.lastGap;case 18:return s.event;
 case 19:return s.note;case 20:return score();case 21:return effort[s.choice];default:return 0;
 }
}
}
