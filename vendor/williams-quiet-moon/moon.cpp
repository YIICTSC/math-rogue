// Learning Rogue's original fictional capsule engine. Upstream executable and assets are not used.
namespace {
constexpr int Q=12;
constexpr unsigned L=1,R=2,U=4,D=8,A=16,B=32;
struct Stage {int pad,half,gravity,drop,slide,x,h,vx,vy,roll,gust,period,fuel;};
constexpr Stage stages[]={
 {64,16,1,8,5,64,28,0,1,0,0,8,112},
 {46,14,1,8,5,67,32,-3,1,-1,0,8,112},
 {80,13,1,7,4,56,32,4,3,1,1,9,106},
 {51,12,2,9,5,74,31,-3,2,-2,0,8,132},
 {87,12,1,6,4,67,35,2,3,2,-1,11,112},
 {37,11,1,6,4,61,39,-1,1,-1,1,8,114},
 {84,10,2,8,4,55,38,6,2,2,1,10,158},
 {55,9,1,6,3,66,36,-6,3,-1,-1,7,108},
 {64,16,1,8,5,64,28,0,1,0,0,8,194},
};
int stage,x,h,vx,vy,roll,fuel,time,phase,reason,serial,event,points;
bool short_game,external,burning,stabilizing;
int bound(int x,int l,int r){return x<l?l:x>r?r:x;}
int magnitude(int v){return v<0?-v:v;}
int sign(int v){return (v>0)-(v<0);}
const Stage& c(){return stages[stage];}
bool inPad(){return magnitude(x-c().pad*Q)<=(c().half-3)*Q;}
int ridge(){return inPad()?0:24+(x/Q/7%3)*10;}
void announce(int e){event=e;++serial;}
}
extern "C" void moon_begin(int n,int trial,int host_clock){
 short_game=trial!=0;external=host_clock!=0;
 stage=short_game?8:bound(n,0,7);const auto& s=c();
 x=s.x*Q;h=s.h*Q;vx=s.vx;vy=s.vy;roll=s.roll;fuel=s.fuel;
 time=phase=reason=serial=event=points=0;burning=stabilizing=false;
}
extern "C" int moon_tick(unsigned mask){
 if(phase)return 0;
 ++time;
 if(short_game&&!external&&time>=360){phase=3;burning=stabilizing=false;announce(5);return phase;}
 const auto& cfg=c();if(time%cfg.period==0)vx+=cfg.gust;
 const int pedal=((mask&R)?1:0)-((mask&L)?1:0);
 const bool brake=(mask&(B|D))&&fuel>0&&(vx||roll);
 if(brake){
   vx-=sign(vx)*bound(magnitude(vx),0,2);roll-=sign(roll);--fuel;
   if(!stabilizing)announce(2);
 }else{
   vx+=pedal;
   if(pedal)roll=bound(roll+pedal,-4,4);
   else if(time%4==0)roll-=sign(roll);
 }
 stabilizing=brake;
 vx=bound(vx,-15,15);x=bound(x+vx,3*Q,124*Q);
 if(x==3*Q||x==124*Q)vx=0;
 const bool lift=(mask&(A|U))&&fuel>=2;
 if(lift){fuel-=2;if(!burning)announce(1);}
 burning=lift;
 vy=bound(vy+cfg.gravity-(lift?5:0),-20,30);h-=vy;
 if(h>=44*Q){h=44*Q;if(vy<0)vy=0;}
 const int ground=ridge();
 if(h>ground)return 0;
 h=ground;
 if(!inPad())reason=1;
 else if(magnitude(vx)>cfg.slide||vy>cfg.drop)reason=2;
 else if(magnitude(roll)>1)reason=3;
 phase=reason?2:1;burning=stabilizing=false;
 if(!reason)points=220+fuel+((cfg.drop-vy)*7)+((cfg.slide-magnitude(vx))*4)+((1-magnitude(roll))*5);
 announce(reason?3:4);return phase;
}
extern "C" int moon_get(int i){
 const auto& cfg=c();
 switch(i){
 case 0:return phase;case 1:return stage;case 2:return x;case 3:return h;case 4:return vx;case 5:return vy;case 6:return roll;case 7:return fuel;
 case 8:return time;case 9:return reason;case 10:return serial;case 11:return event;case 12:return points;case 13:return cfg.pad;case 14:return cfg.half;
 case 15:return cfg.drop;case 16:return cfg.slide;case 17:return cfg.fuel;case 18:return short_game&&!external?360-time:-1;
 case 19:return burning;case 20:return stabilizing;case 21:return inPad();case 22:return ridge();
 }
 return -1;
}
