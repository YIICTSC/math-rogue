#include "stages.inc"
namespace {
constexpr int L=1,R=2,U=4,D=8,A=16,B=32,MAX=8,LOCK=7,LIMIT=750;
// Each new mode chooses a pair of offsets for independent tuning pads.
static constexpr int stations[3][4]={{-8,0,8,0},{0,-8,0,8},{-6,6,6,-6}};
struct State{int stage,trial,untimedTrial,phase,tick,x,y,sx,sy,tx,ty,form,stable,done,score,miss,change,event,note,mask,bumps;} s;
const Route& route(){return routes[s.trial?MAX:s.stage];}
int dist(int p){return p<0?-p:p;}
int clamp(int n,int min,int max){return n<min?min:n>max?max:n;}
void cue(int n){s.note=n;++s.event;}
bool torus(int x,int y){for(const Boulder& b:route().debris)if(dist(x-b.x)<=b.r&&dist(y-b.y)<=b.r)return false;return true;}

// Numeric per-axis one-step convergence, and ordered wrap below, are the
// only adapted behavior: Freezing Snail, MIT (2023), lilship.cpp L50-68,
// ship.cpp L202-205 at a319c779f01b9c8dd4e95d70e3eb47a4fa92e890.
int stepToward(int x,int target){return x+(x<target)-(x>target);}
int nextMode(int n){++n;return n==3?0:n;}
}
extern "C" {
int rl_begin(int stage,int trial){
 auto* bytes=reinterpret_cast<volatile unsigned char*>(&s);
 for(unsigned i=0;i<sizeof(s);++i)bytes[i]=0;
 s.stage=clamp(stage,0,MAX-1);s.trial=!!trial;s.untimedTrial=trial==2;
 s.x=16;s.y=22;s.sx=-8;s.tx=8;return route().count;
}
int rl_cancel(){s.mask=0;return s.phase;}
int rl_tick(int input){
 if(s.phase)return s.phase;
 const int edge=input&~s.mask;s.mask=input;++s.tick;
 if(edge&B){s.form=nextMode(s.form);s.stable=0;++s.change;cue(1);}
 const int xx=clamp(s.x+2*((!!(input&R))-(!!(input&L))),10,116);
 const int yy=clamp(s.y+2*((!!(input&D))-(!!(input&U))),10,34);
 if(xx!=s.x){if(torus(xx,s.y))s.x=xx;else ++s.bumps;}
 if(yy!=s.y){if(torus(s.x,yy))s.y=yy;else ++s.bumps;}
 const auto& p=stations[s.form];
 s.sx=stepToward(s.sx,p[0]);s.sy=stepToward(s.sy,p[1]);s.tx=stepToward(s.tx,p[2]);s.ty=stepToward(s.ty,p[3]);
 const auto& g=route().nodes[s.done];
 const bool aligned=s.form==g.form&&dist(s.x-g.x)<=2&&dist(s.y-g.y)<=2&&s.sx==p[0]&&s.sy==p[1]&&s.tx==p[2]&&s.ty==p[3];
 s.stable=aligned?clamp(s.stable+1,0,LOCK):0;
 if(edge&A){
  if(s.stable>=LOCK){
   ++s.done;s.score+=200+clamp(120-s.tick/10,0,120);s.stable=0;cue(3);
   if(s.done==route().count){s.phase=1;cue(4);}
  }else{++s.miss;cue(2);}
 }
 if(!s.phase&&s.trial&&!s.untimedTrial&&s.tick>=LIMIT){s.phase=2;cue(5);}
 return s.phase;
}
int rl_get(int n){
 const int i=clamp(s.done,0,route().count-1);const Beacon& g=route().nodes[i];
 switch(n){
  case 0:return s.phase;case 1:return s.tick;case 2:return s.x;case 3:return s.y;case 4:return s.sx;case 5:return s.sy;
  case 6:return s.tx;case 7:return s.ty;case 8:return s.form;case 9:return s.stable;case 10:return s.done;case 11:return route().count;
  case 12:return s.score;case 13:return s.miss;case 14:return s.change;case 15:return g.x;case 16:return g.y;case 17:return g.form;
  case 18:return s.event;case 19:return s.note;case 20:return s.stage+1;case 21:return s.trial&&!s.untimedTrial?LIMIT:0;case 22:return s.trial;
  case 23:return s.bumps;default:return -999;
 }
}
int rl_object(int i,int field){
 if(i<0||i>=6)return -999;
 if(i<2){const Boulder& b=route().debris[i];return field==0?b.x:field==1?b.y:b.r;}
 if(i-2>=route().count)return -999;
 const Beacon& b=route().nodes[i-2];return field==0?b.x:field==1?b.y:b.form;
}
}
