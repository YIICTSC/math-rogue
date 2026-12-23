// Original Learning Rogue rally rules. See public/arcade/reflection-club-relay/SOURCE.txt.
namespace {
constexpr int Unit=256, LeftX=13*Unit, RightX=114*Unit, MidX=64*Unit;
constexpr int Top=13*Unit, Bottom=56*Unit, Mask=63;
constexpr int Left=1, Right=2, Up=4, Down=8, A=16, B=32;
constexpr int Live=0, Win=1, Lose=2, HostTime=3;
constexpr int Serve=1, Contact=2, Gate=3, BadGate=4, Miss=5, Clear=6, Out=7, TimedOut=8;
struct Course {int origin,goal,half,window,speed;int gates[7];};
constexpr Course courses[]={
 {32,3,10,8,348,{32,36,31,0,0,0,0}},
 {28,4,9,8,360,{33,44,36,27,0,0,0}},
 {38,4,9,7,374,{38,29,35,44,0,0,0}},
 {30,5,9,7,380,{30,36,40,35,30,0,0}},
 {36,5,8,7,397,{36,31,33,38,34,0,0}},
 {28,6,8,6,409,{30,38,35,30,37,35,0}},
 {37,6,8,6,424,{37,30,37,36,31,36,0}},
 {35,7,7,6,438,{34,40,34,30,36,38,34}},
 {32,3,10,8,348,{32,37,32,0,0,0,0}},
};
struct Run {
 int course,untimed,trial,phase,ready,life,left,right,selected;
 int x,y,vx,vy,chain,contacts,passed,score,previous,event,serial,age;
};
Run r;
int clip(int n,int lo,int hi){return n<lo?lo:n>hi?hi:n;}
int absInt(int n){return n<0?-n:n;}
int reflect(int y){return y<Top?2*Top-y:y>Bottom?2*Bottom-y:y;}
const Course& layout(){return courses[r.course];}
int pad(int side){return side?r.right:r.left;}
int gateAt(int i){return layout().gates[clip(i,0,layout().goal-1)];}
int speedFor(int contacts){return clip(layout().speed+26*(contacts-1),layout().speed,614);}
void cue(int value){r.event=value;++r.serial;}
int impact(int plane){return reflect(r.y+r.vy*(plane-r.x)/r.vx);}
void park(){r.x=MidX;r.y=layout().origin*Unit;r.vx=r.vy=0;r.ready=1;r.selected=0;r.chain=r.contacts=r.passed=0;}
void wrong(int why){--r.life;if(r.life==0){r.phase=Lose;cue(Out);return;}park();cue(why);}
bool crossed(int a,int b,int plane){return (a<plane&&b>=plane)||(a>plane&&b<=plane);}
}
extern "C" void relay_begin(int course,int untimed){
 r.course=clip(course,0,8);r.trial=r.course==8;r.untimed=untimed?1:0;
 r.phase=Live;r.score=r.previous=r.event=r.serial=r.age=0;
 r.life=r.trial?2:3;r.left=layout().origin;r.right=layout().origin;
 park();
}
extern "C" int relay_tick(int keys,int cutoff){
 if(r.phase!=Live)return r.phase;
 if(cutoff&&!r.untimed){r.phase=HostTime;cue(TimedOut);return r.phase;}
 keys&=Mask;++r.age;
 const int edge=keys&~r.previous;r.previous=keys;
 if((keys&(Left|Right))==Left)r.selected=0;
 else if((keys&(Left|Right))==Right)r.selected=1;
 const int move=(keys&(Down|Up))==Down?1:(keys&(Down|Up))==Up?-1:0;
 int& selected=r.selected?r.right:r.left;
 selected=clip(selected+move,16,53);
 const int action=keys&(A|B);
 if(r.ready){
  if((edge&(A|B))&& (action==A||action==B)){
   r.ready=0;r.vx=-layout().speed;r.vy=0;cue(Serve);
  }
  return r.phase;
 }
 const int nextX=r.x+r.vx;
 if(r.contacts&&crossed(r.x,nextX,MidX)){
  if(absInt(impact(MidX)-gateAt(r.chain)*Unit)>layout().window*Unit){wrong(BadGate);return r.phase;}
  r.passed=1;cue(Gate);
 }
 const int receiving=r.vx>0?1:0,plane=receiving?RightX:LeftX;
 if(crossed(r.x,nextX,plane)){
  const int y=impact(plane),offset=y-pad(receiving)*Unit;
  if(absInt(offset)>layout().half*Unit||r.selected!=receiving||action!=(receiving?B:A)){
   wrong(Miss);return r.phase;
  }
  if(r.contacts&&!r.passed){wrong(BadGate);return r.phase;}
  r.x=plane;r.y=y;++r.contacts;
  if(r.passed)++r.chain;
  r.passed=0;
  if(r.chain==layout().goal){
   r.phase=Win;r.score=r.chain*54+r.life*13+(!r.trial?r.course*11:0);cue(Clear);return r.phase;
  }
  const int speed=speedFor(r.contacts);
  r.vx=receiving?-speed:speed;
  r.vy=clip(offset*speed/(20*Unit),-256,256);
  cue(Contact);return r.phase;
 }
 const int nextY=r.y+r.vy;
 if(nextY<Top||nextY>Bottom)r.vy=-r.vy;
 r.x=nextX;r.y=reflect(nextY);
 return r.phase;
}
extern "C" int relay_get(int key){
 switch(key){
  case 0:return r.phase;case 1:return r.ready;case 2:return r.x;case 3:return r.y;
  case 4:return r.vx;case 5:return r.vy;case 6:return r.left;case 7:return r.right;
  case 8:return r.selected;case 9:return r.chain;case 10:return r.contacts;
  case 11:return r.passed;case 12:return r.life;case 13:return r.score;
  case 14:return r.event;case 15:return r.serial;case 16:return gateAt(r.chain);
  case 17:return gateAt(r.chain+1);case 18:return layout().goal;case 19:return layout().half;
  case 20:return layout().window;case 21:return r.age;case 22:return r.untimed;
  case 23:return speedFor(r.contacts+1);case 24:return r.course;
  default:return -999;
 }
}
