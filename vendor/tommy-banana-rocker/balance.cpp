// Original Learning Rogue balance lab built around the pinned MIT direction matching slice.
#include <stdint.h>
#define EX(n) extern "C" __attribute__((used,visibility("default"))) int n
enum Side{CENTER,LEFT,RIGHT};
enum Phase{Idle,Rock,Tipping,Clear,Lost};
enum Event{None,FirstLean,HalfArc,Brake,Tip,Done,Over,Quiescent};
struct Trial{int period,gain,limit,points,arcs,gust;};
// Short workshop and nine original experiments, measured at 30 Hz.
static constexpr Trial plans[]={
 {22,1128,86,24,8,0},
 {24,1116,88,28,9,0},
 {22,1121,87,31,10,0},
 {20,1125,86,35,11,30},
 {19,1130,85,39,12,42},
 {18,1136,83,43,13,62},
 {17,1141,81,48,14,72},
 {16,1145,80,52,15,90},
 {15,1150,78,56,16,105},
 {14,1154,76,62,18,125},
};
static int phase,stamp,frame,energy,angle,points,arcs,played,seq,note,stage,shortMode,brakes,pushes,peak,wind,
 lastMatched,lastBraked,fallTick,steady,streak,scoreArcs,growth,tiltBase;
static Side side,direction;
static Trial map;
static int abs(int k){return k<0?-k:k;}
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static Side other(Side s){return s==LEFT?RIGHT:s==RIGHT?LEFT:CENTER;}
static int sign(Side t){return t==LEFT?-1:t==RIGHT?1:0;}
static void emit(int n){++seq;note=n;}
#include "direction-weight.inc"

EX(br_begin)(int course,int trial){
 shortMode=!!trial;stage=shortMode?0:max(0,min(8,course));map=plans[shortMode?0:stage+1];
 phase=Idle;side=direction=CENTER;
 stamp=frame=energy=angle=points=arcs=played=seq=note=brakes=pushes=peak=wind=
 lastMatched=lastBraked=fallTick=steady=streak=scoreArcs=growth=tiltBase=0;
 return phase;
}
EX(br_tick)(int mask){
 if(phase==Clear||phase==Lost)return phase;
 ++stamp;
 if(phase==Tipping){
  ++fallTick;const int duration=(map.period+1)/2,remain=max(0,duration-fallTick);
  angle=sign(side)*(180-(180-tiltBase)*remain*remain/(duration*duration));
  if(fallTick>=duration){phase=Lost;emit(Over);}
  return phase;
 }
 // Held Left/A or Right/B leans the rider; either vertical button applies damping.
 const Side input=(mask&(1|16))?LEFT:(mask&(2|32))?RIGHT:CENTER;
 const bool brake=(mask&(4|8))!=0;
 const int before=energy;
 lastMatched=lastBraked=0;
 if(phase==Idle){
  if(input==CENTER)return phase;
  side=direction=input;phase=Rock;energy=1500;frame=0;played=1;emit(FirstLean);
 }else{
  const float weight=getWeight(input,direction,frame,map.period);
  if(input!=CENTER&&weight>0){energy=energy*map.gain/1000;++pushes;lastMatched=1;}
 }
 if(brake){energy=energy*9/10;++brakes;lastBraked=1;if(brakes==1||stamp%9==0)emit(Brake);}
 wind=((frame/3)&1)?-map.gust/2:map.gust;
 energy=max(0,min(18000,energy*95/100+wind));growth=energy-before;
 if(energy<=100){
  phase=Idle;side=direction=CENTER;angle=frame=energy=streak=0;emit(Quiescent);return phase;
 }
 const int n=frame+1,p=map.period;
 // Independent smooth finite parabola: zero at either endpoint, peaked at the half swing.
 angle=sign(side)*(energy*85*4*n*(p-n)/(10000*p*p));peak=max(peak,abs(angle));
 if(abs(angle)>=map.limit){phase=Tipping;fallTick=0;tiltBase=abs(angle);direction=side;emit(Tip);return phase;}
 frame=n;
 if(frame==p/2)direction=other(side);
 if(frame>=p){
  frame=0;++arcs;
  if(energy>=1000){
   points+=energy*10/10000;++scoreArcs;++streak;steady=max(steady,streak);emit(HalfArc);
   if(points>=map.points&&scoreArcs>=map.arcs){phase=Clear;angle=0;emit(Done);return phase;}
  }else streak=0;
  side=other(side);direction=side;
 }
 return phase;
}
EX(br_get)(int n){
 switch(n){
  case 0:return phase;case 1:return stamp;case 2:return frame;case 3:return sign(side);case 4:return sign(direction);
  case 5:return energy;case 6:return angle;case 7:return points;case 8:return arcs;case 9:return map.points;case 10:return map.arcs;
  case 11:return map.period;case 12:return played;case 13:return seq;case 14:return note;case 15:return map.limit;case 16:return brakes;
  case 17:return pushes;case 18:return peak;case 19:return stage;case 20:return shortMode;case 21:return wind;case 22:return steady;
  case 23:return growth;case 24:return lastMatched;case 25:return lastBraked;case 26:return scoreArcs;case 27:return fallTick;
 }
 return 0;
}
