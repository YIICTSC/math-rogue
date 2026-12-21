// Original Moonlight Mini-Putt cabinet. See public/arcade/moonlight-mini-putt/SOURCE.txt.
// The scoped MIT pattern is charge -> launch along the aim -> integrate then decay -> stop.
#include "holes.inc"
namespace {
constexpr int Q=128,L=1,R=2,U=4,D=8,A=16,B=32;
constexpr int cs[16]={128,118,91,49,0,-49,-91,-118,-128,-118,-91,-49,0,49,91,118};
constexpr int sn[16]={0,49,91,118,128,118,91,49,0,-49,-91,-118,-128,-118,-91,-49};
struct Ball {int x,y,vx,vy,aim,power,charge,press,rolling,quiet,px,py;};
Ball b{};
int hole,trial,ticks,cups,shots,local,phase,last,repeat,delay,serial,note,banks,sands,splashes,retees,score,maxTime;
int a(int x){return x<0?-x:x;}
int lim(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
const Hole& course(){return trial?practice[hole]:full[hole];}
const Rect& box(int i){return course().ob[i];}
int terrain(int x,int y){
 for(int i=0;i<4;i++){const auto r=box(i);
  if(r.kind&&x>=r.x*Q&&x<(r.x+r.w)*Q&&y>=r.y*Q&&y<(r.y+r.h)*Q)return r.kind;
 }
 return 0;
}
bool wall(int x,int y){return x<4*Q||x>123*Q||y<12*Q||y>59*Q||terrain(x,y)==1;}
void sound(int n){note=n;++serial;}
void setup(){
 const auto h=course();
 b.x=h.tx*Q;b.y=h.ty*Q;b.vx=b.vy=0;b.aim=h.aim;b.power=3;
 b.charge=b.press=b.rolling=b.quiet=0;b.px=b.x;b.py=b.y;
 local=0;repeat=0;delay=0;
}
void newStroke(){
 b.px=b.x;b.py=b.y;
 int cycle=1+(b.charge/5)%8;const int level=b.charge<=4?b.power:cycle>5?10-cycle:cycle;
 int speed=200+116*level;
 b.vx=cs[b.aim]*speed/Q;b.vy=sn[b.aim]*speed/Q;
 b.rolling=1;b.quiet=0;++shots;++local;sound(1);
}
void stop(){b.vx=b.vy=b.rolling=b.quiet=0;}
bool capture(){
 int dx=b.x-course().gx*Q,dy=b.y-course().gy*Q;
 int vx=b.vx,vy=b.vy;
 if(a(dx)>3*Q||a(dy)>3*Q||dx*dx+dy*dy>9*Q*Q||vx*vx+vy*vy>248*248)return false;
 b.x=course().gx*Q;b.y=course().gy*Q;stop();++cups;
 score+=lim(190-18*local,40,190);
 if(trial&&hole==0){delay=20;sound(4);}
 else{phase=1;sound(5);}
 return true;
}
void roll(){
 // Integrate two half-steps to resolve original low bumpers. A water hit resets to shot origin.
 bool bounced=false;
 for(int i=0;i<2;i++){
  int nx=b.x+b.vx/2;
  if(wall(nx,b.y)){b.vx=-b.vx*3/4;bounced=true;++banks;}else b.x=nx;
  int ny=b.y+b.vy/2;
  if(wall(b.x,ny)){b.vy=-b.vy*3/4;bounced=true;++banks;}else b.y=ny;
  if(capture())return;
  if(terrain(b.x,b.y)==3){
   b.x=b.px;b.y=b.py;stop();++splashes;++shots;++local;sound(3);return;
  }
 }
 int factor=239;
 if(terrain(b.x,b.y)==2){factor=212;++sands;}
 b.vx=b.vx*factor/256;b.vy=b.vy*factor/256;
 b.quiet=a(b.vx)+a(b.vy)<14?b.quiet+1:0;
 if(b.quiet>=3)stop();
 if(bounced)sound(2);
}
}
extern "C" {
int mp_start(int which,int demo){
 trial=demo!=0;hole=lim(which,0,trial?1:7);
 ticks=cups=shots=phase=last=repeat=delay=serial=note=banks=sands=splashes=retees=score=0;
 maxTime=demo==1?840:0;setup();return 0;
}
int mp_cancel(){last=repeat=b.charge=b.press=0;return 0;}
int mp_tick(int mask){
 if(phase)return phase;
 if(maxTime&&++ticks>=maxTime){phase=3;b.press=0;stop();sound(6);return phase;}
 if(!maxTime)++ticks;
 int fresh=mask&~last;last=mask;
 if(delay){if(--delay==0){++hole;setup();}return phase;}
 if(b.rolling)roll();
 else if(fresh&B){
  b.press=b.charge=0;b.x=course().tx*Q;b.y=course().ty*Q;b.aim=course().aim;
  b.px=b.x;b.py=b.y;++shots;++local;++retees;sound(3);
 }else if(mask&A){
  if(!b.press&&(fresh&A)){b.press=1;b.charge=0;}
  else if(b.press)b.charge=lim(b.charge+1,0,79);
 }else if(b.press){b.press=0;newStroke();}
 else{
  int turn=(mask&R?1:0)-(mask&L?1:0);
  if(turn){if((fresh&(R|L))||++repeat>=5){b.aim=(b.aim+turn+16)%16;repeat=0;}}else repeat=0;
  if(fresh&U)b.power=lim(b.power+1,1,5);
  if(fresh&D)b.power=lim(b.power-1,1,5);
 }
 if(!phase&&!delay&&trial&&local>=7&&!b.rolling){phase=2;sound(6);}
 return phase;
}
int mp_get(int i){
 const auto h=course();
 int p=1+(b.charge/5)%8;
 switch(i){
 case 0:return phase;case 1:return ticks;case 2:return hole;case 3:return b.x;case 4:return b.y;
 case 5:return b.aim;case 6:return b.power;case 7:return b.press?(b.charge<=4?b.power:p>5?10-p:p):0;
 case 8:return b.rolling;case 9:return cups;case 10:return shots;case 11:return local;
 case 12:return banks;case 13:return sands;case 14:return splashes;case 15:return retees;case 16:return delay;
 case 17:return h.tx;case 18:return h.ty;case 19:return h.gx;case 20:return h.gy;case 21:return h.par;
 case 22:return serial;case 23:return note;case 24:return score;case 25:return maxTime;case 26:return b.vx;case 27:return b.vy;
 default:return 0;
 }
}
int mp_rect(int i){
 if(i<0||i>=20)return 0;
 const auto r=box(i/5);
 switch(i%5){case 0:return r.kind;case 1:return r.x;case 2:return r.y;case 3:return r.w;default:return r.h;}
}
}
