// Dawn Gear Courier: original delivery routes and energy simulation.
// Road Trip's first-party BSD-3-Clause gear bounds, downshift cap and RPM
// thresholds are conceptual references only. See public SOURCE and COPYING.
namespace {
constexpr int coursesN=8, high=4;
constexpr int cap[]={0,37,61,85,112}, floorSpeed[]={0,0,17,33,51};
enum Buttons{Left=1,Right=2,Up=4,Down=8,Throttle=16,Brake=32};
enum Result{Driving=0,Delivered=1,Missed=2,Deadline=3,Drained=4};
enum Cue{NoCue=0,Shift=1,Stamp=2,Finish=3,BadGate=4,Flat=5,Expired=6};
struct Gate { int at,lane,gear,min; };
#include "routes.inc"
struct Drive {
 int stage,trial,autoBox,lane,gear,speed,distance,charge,capacity,cool,
    tick,limit,index,good,bad,result,mistake,recovery,
    note,serial,shiftCount,score;
};
Drive d;
int clamp(int a,int b,int c){return a<b?b:a>c?c:a;}
int count(){return d.trial?2:3;}
Gate gate(){return d.index<count()?(d.trial?brief[d.index]:courses[d.stage][d.index]):Gate{0,0,0,0};}
void cue(int event){d.note=event;++d.serial;}
int rpm(){
 int floor=floorSpeed[d.gear],span=cap[d.gear]-floor;
 return span>0?clamp((d.speed-floor)*100/span,0,100):0;
}
void engage(int g){
 const int next=clamp(g,0,high);
 if(next==d.gear)return;
 d.gear=next;
 if(d.speed>cap[next])d.speed=cap[next];
 d.cool=12;++d.shiftCount;cue(Shift);
}
int grade(){
 // Independent mountain-grade map; car handling is not a speed race.
 return ((d.distance/1900+d.stage*2)%5==2)?1:0;
}
}
extern "C" int dawn_begin(int stage,int trial,int automatic){
 d.stage=clamp(stage,0,coursesN-1);d.trial=!!trial;d.autoBox=!trial&&automatic;
 d.lane=1;d.gear=1;d.speed=0;d.distance=0;d.cool=0;d.tick=0;d.index=0;
 d.good=0;d.bad=0;d.result=0;d.mistake=0;d.recovery=0;d.note=0;d.serial=0;d.shiftCount=0;d.score=0;
 d.capacity=d.trial?1090:supplies[d.stage];d.charge=d.capacity;
 d.limit=trial==2?0:30*(d.trial?24:shiftsIn[d.stage]);return d.limit;
}
extern "C" int dawn_tick(int edges,int held){
 if(d.result)return d.result;
 ++d.tick;if(d.cool>0)--d.cool;
 if((edges&Left)&&!(edges&Right))d.lane=clamp(d.lane-1,0,2);
 if((edges&Right)&&!(edges&Left))d.lane=clamp(d.lane+1,0,2);
 const bool push=held&Throttle,brake=held&Brake;
 if(!d.autoBox){
  if((edges&Up)&&!(edges&Down))engage(d.gear+1);
  if((edges&Down)&&!(edges&Up))engage(d.gear-1);
 }else if(!d.cool){
  if(push&&!brake&&d.gear<high&&rpm()>=91)engage(d.gear+1);
  else if((brake||!push)&&d.gear>1&&d.speed<floorSpeed[d.gear])engage(d.gear-1);
 }
 const int slope=grade(),load=d.speed<floorSpeed[d.gear],old=d.speed;
 if(brake)d.speed=clamp(d.speed-7,0,cap[d.gear]);
 else if(push&&d.gear)d.speed=clamp(d.speed+(load?1:(4-slope)),0,cap[d.gear]);
 else if(d.speed&&!(d.tick%3))--d.speed;
 if(push&&!brake&&d.gear)d.charge-=1+slope+(load?2:0)+(rpm()>93?1:0);
 else if(brake&&old>=24&&d.speed<old)d.charge=clamp(d.charge+1,0,d.capacity);
 d.charge=clamp(d.charge,0,d.capacity);
 d.distance+=d.speed;
 const Gate g=gate();
 if(d.index<count()&&d.distance>=g.at){
  if(d.lane!=g.lane||d.gear!=g.gear||d.speed<g.min){
   d.mistake=(d.lane!=g.lane?1:0)|(d.gear!=g.gear?2:0)|(d.speed<g.min?4:0);
   ++d.bad;d.result=Missed;cue(BadGate);return d.result;
  }
  ++d.good;++d.index;d.score+=100;
  const int former=d.charge;d.charge=clamp(d.charge+90,0,d.capacity);d.recovery=d.charge-former;
  if(d.index==count()){d.result=Delivered; cue(Finish);return d.result;}
  cue(Stamp);
 }
 if(!d.charge){d.result=Drained;cue(Flat);}
 else if(d.limit&&d.tick>=d.limit){d.result=Deadline;cue(Expired);}
 return d.result;
}
extern "C" int dawn_get(int i){
 const Gate g=gate();
 switch(i){
 case 0:return d.result;case 1:return d.tick;case 2:return d.limit;case 3:return d.lane;
 case 4:return d.gear;case 5:return d.speed;case 6:return d.distance;case 7:return d.charge;
 case 8:return d.capacity;case 9:return d.index;case 10:return d.good;case 11:return d.bad;
 case 12:return count();case 13:return d.mistake;case 14:return d.recovery;case 15:return d.note;
 case 16:return d.serial;case 17:return d.shiftCount;case 18:return d.score;case 19:return d.stage;
 case 20:return d.trial;case 21:return d.autoBox;case 22:return g.at;case 23:return g.lane;
 case 24:return g.gear;case 25:return g.min;case 26:return rpm();case 27:return grade();
 }
 return -1;
}
