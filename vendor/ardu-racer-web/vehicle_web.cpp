// Original platform adapter, track geometry and state. No upstream hardware headers.
using FIXPOINT=int;
static constexpr double PI=3.14159265;
static constexpr double TrueHalfPi=1.57079632679489661923;
static constexpr float Q=65536.0f;
static FIXPOINT FLOAT_TO_FIXP(double n){return static_cast<FIXPOINT>(static_cast<float>(n)*Q);}
static FIXPOINT INT_TO_FIXP(int n){return n*65536;}
static int FIXP_TO_INT(FIXPOINT n){return n>=0?n/65536:-((65535-n)/65536);}
static float floatQ(FIXPOINT n){return static_cast<float>(n)/Q;}
#ifdef AR_ORACLE
#include <cmath>
static float routeSin(float a){return std::sin(a);}
static float routeCos(float a){return std::cos(a);}
#else
// Fresh sine/cosine implementation: reduce to the nearest quadrant then use short Taylor series.
// The core combination of float Q16 inputs and truncating products matches the author's vehicle ABI.
static float trig(float argument,bool cosine){
 double t=argument;
 const int quad=static_cast<int>(t/TrueHalfPi+(t<0?-.5:.5));
 t-=quad*TrueHalfPi;
 const double z=t*t;
 const double s=t*(1.0+z*(-1.0/6.0+z*(1.0/120.0+z*(-1.0/5040.0+z*(1.0/362880.0+z*(-1.0/39916800.0+z*(1.0/6227020800.0)))))));
 const double c=1.0+z*(-1.0/2.0+z*(1.0/24.0+z*(-1.0/720.0+z*(1.0/40320.0+z*(-1.0/3628800.0+z*(1.0/479001600.0))))));
 switch((quad+int(cosine))&3){case 0:return static_cast<float>(s);case 1:return static_cast<float>(c);case 2:return static_cast<float>(-s);default:return static_cast<float>(-c);}
}
static float routeSin(float a){return trig(a,false);}
static float routeCos(float a){return trig(a,true);}
#endif
static FIXPOINT xVec2(FIXPOINT speed,FIXPOINT angle){return static_cast<FIXPOINT>(static_cast<float>(speed)*routeSin(floatQ(angle)));}
static FIXPOINT yVec2(FIXPOINT speed,FIXPOINT angle){return static_cast<FIXPOINT>(-static_cast<float>(speed)*routeCos(floatQ(angle)));}
struct Player {FIXPOINT X,Y;double rotation;struct {FIXPOINT force;} acceleration;bool offRoad;};
struct LapContext {Player player1;};
static LapContext run;
static LapContext* gameState=&run;
static unsigned tFrameMs=30;
static bool untimedTrial;
static int controls,phase,stage,trial,nextGate,lap,totalGates,elapsed,bestLap,lapBegin,finishTime,previousBits;
static bool cross_input_left(){return controls&1;}
static bool cross_input_right(){return controls&2;}
static bool cross_input_a(){return controls&4;}
static bool cross_input_b(){return controls&8;}
static void driver(){
#include "../ardu-racer/steer.inc"
#include "../ardu-racer/pedals.inc"
}
static void chassis(){
#include "../ardu-racer/vehicle.inc"
}
#include "campus_courses.inc"
static constexpr int trackCount=sizeof(tracks)/sizeof(tracks[0]);
static double dot(double a,double b){return a*a+b*b;}
static double segmentD2(double x,double y,Waypoint a,Waypoint b){
  const double dx=b.x-a.x,dy=b.y-a.y;
  double t=((x-a.x)*dx+(y-a.y)*dy)/dot(dx,dy);
  if(t<0)t=0;else if(t>1)t=1;
  return dot((x-a.x)-t*dx,(y-a.y)-t*dy);
}
static bool onRoad(double x,double y,const Circuit& c){
  for(int i=0;i<c.n;++i)
    if(segmentD2(x,y,c.points[i],c.points[(i+1)%c.n])<=c.road*c.road)return true;
  return false;
}
static double startAngle(int id){
  static constexpr double firstHeading[]={1.57079632679,1.57079632679,1.833133,1.364114,1.484182,1.700498};
  return firstHeading[id];
}
static void start(int id,bool oneScene){
  const auto& c=tracks[id];
  stage=id;trial=oneScene;phase=0;controls=0;nextGate=1;lap=0;totalGates=0;
  elapsed=lapBegin=finishTime=bestLap=previousBits=0;
  run.player1={INT_TO_FIXP(c.points[0].x),INT_TO_FIXP(c.points[0].y),startAngle(id),{0},false};
}
// Bits: left/right/throttle/brake/up/down. Up pauses, A resumes, Down returns to selection.
static void step(int keys,int dt){
 if(dt<16||dt>50)return;
 controls=keys&15;tFrameMs=static_cast<unsigned>(dt);
 const int wentDown=(keys&63)&~previousBits;previousBits=keys&63;
 if(phase==4||phase==5)return;
 if(phase==1){
   if(wentDown&32)phase=5;
   else if(wentDown&4)phase=0;
   return;
 }
 if(!trial&&(wentDown&16)){phase=1;return;}
 const Circuit& c=tracks[stage];auto& p=run.player1;
 p.offRoad=!onRoad(floatQ(p.X),floatQ(p.Y),c);
 driver();chassis();
 if(elapsed<120000)elapsed+=dt;
 const Waypoint wanted=c.points[nextGate];
 if(dot(floatQ(p.X)-wanted.x,floatQ(p.Y)-wanted.y)<=c.gate*c.gate){
   ++totalGates;
   if(trial&&totalGates>=2){finishTime=elapsed;phase=4;return;}
   if(nextGate==0){
     ++lap;const int lapTime=elapsed-lapBegin;lapBegin=elapsed;
     if(!bestLap||lapTime<bestLap)bestLap=lapTime;
     if(lap>=c.laps){finishTime=elapsed;phase=4;return;}
   }
   nextGate=(nextGate+1)%c.n;
 }
 if(!untimedTrial&&elapsed>=120000){finishTime=elapsed;phase=5;}
}
#if defined(__wasm__)
 #define API(n) extern "C" __attribute__((export_name(#n))) int n
#else
 #define API(n) extern "C" int n
#endif
API(ar_start)(int id,int single){if(id<0||id>=trackCount)return 0;start(id,single!=0);untimedTrial=single==2;return 1;}
API(ar_step)(int keys,int dt){step(keys,dt);return phase;}
API(ar_get)(int n){
 const auto& p=run.player1;
 switch(n){
  case 0:return p.X;case 1:return p.Y;case 2:return static_cast<int>(p.rotation*1000000+0.5);
  case 3:return p.acceleration.force;case 4:return p.offRoad;case 5:return elapsed;
  case 6:return stage;case 7:return phase;case 8:return nextGate;case 9:return totalGates;
  case 10:return lap;case 11:return bestLap;case 12:return finishTime;case 13:return trackCount;
  default:return -1;
 }
}
API(ar_route)(int id,int i,int axis){
 if(id<0||id>=trackCount||i>9)return -1;
 const auto& c=tracks[id];
 if(i<0){switch(axis){case 0:return c.n;case 1:return c.road;case 2:return c.gate;case 3:return c.laps;default:return -1;}}
 return i<c.n?(axis==0?c.points[i].x:axis==1?c.points[i].y:-1):-1;
}
API(ar_component)(int speedQ,int angleQ,int axis){
 if(angleQ<0||angleQ>411775||speedQ< -131072||speedQ>327680)return 0;
 return axis?yVec2(speedQ,angleQ):xVec2(speedQ,angleQ);
}
