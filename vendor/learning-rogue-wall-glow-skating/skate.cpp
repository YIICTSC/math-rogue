// Original Learning Rogue 30 Hz fixed integer sports simulation. No upstream code.
namespace skate {
constexpr int L=1,R=2,U=4,D=8,A=16,B=32,M=64;
constexpr int Q=16,X0=6*Q,X1=121*Q,Y0=14*Q,Y1=51*Q,CX=64*Q,CY=33*Q;
constexpr int MAX=72, SAFE=40, HIT=64;
enum Signal {NONE=0,KICK=1,SOFT=2,LAMP=3,FAULT=4,STOP=5,OVER=6,TIME=7,PAUSE=8};
enum Side {E,N,W,S,NO=-1};
struct Marker {Side side;int at,width;};
struct Drill {int count;Marker marks[4];};
constexpr Drill drills[]={
 {2,{{E,33,8},{N,64,9},{NO,0,0},{NO,0,0}}},
 {3,{{E,33,8},{N,64,9},{W,33,8},{NO,0,0}}},
 {3,{{W,37,7},{S,57,8},{E,27,7},{NO,0,0}}},
 {3,{{N,71,7},{E,36,6},{S,57,8},{NO,0,0}}},
 {4,{{W,28,6},{E,36,6},{N,75,7},{S,56,6}}},
 {4,{{S,49,7},{N,80,7},{W,29,6},{E,38,7}}},
 {4,{{N,82,6},{W,27,6},{S,43,6},{E,37,7}}},
 {4,{{E,26,6},{W,39,6},{N,49,7},{S,78,6}}},
 {4,{{S,77,6},{E,38,6},{N,48,5},{W,26,6}}}
};
struct State {
 int drill,x,y,vx,vy,face,age,left,brake,phase,pause,lit,mistakes,focus,flash,at,
    charge,cue,cueDelay,stopping,score,bounces;
};
State s;
int sign(int n){return (n>0)-(n<0);}
int abs(int n){return n<0?-n:n;}
int range(int n,int min,int max){return n<min?min:n>max?max:n;}
int drag(int v,int n){return sign(v)*range(abs(v)-n,0,MAX);}
int emit(int code){s.cue=code;s.cueDelay=22;return code;}
const Marker& target(){return drills[s.drill].marks[range(s.lit,0,3)];}
bool park(){return abs(s.x-CX)<=7*Q&&abs(s.y-CY)<=5*Q;}
int impact(Side side,int coordinate,int speed){
 if(speed<28)return NONE;
 s.focus=side;s.at=(coordinate+Q/2)/Q;s.flash=12;++s.bounces;
 if(speed<HIT)return emit(SOFT);
 const Drill& drill=drills[s.drill];
 if(s.lit>=drill.count)return emit(SOFT);
 const Marker& mark=target();
 if(side==mark.side&&abs(coordinate-mark.at*Q)<=mark.width*Q){
  ++s.lit;return emit(LAMP);
 }
 if(++s.mistakes>=3){s.phase=3;return emit(OVER);}
 return emit(FAULT);
}
}
extern "C" {
void skate_begin(int drill,int time){
 using namespace skate;

 auto* bytes=reinterpret_cast<volatile unsigned char*>(&s);
 for(unsigned i=0;i<sizeof(s);++i)bytes[i]=0;
 s.drill=range(drill,0,8);s.x=CX;s.y=CY;s.face=E;s.left=time>0?time:-1;s.focus=NO;
}
void skate_end(){using namespace skate;if(!s.phase){s.phase=2;s.stopping=0;emit(TIME);}}
int skate_step(int held,int edge){
 using namespace skate;if(s.phase)return NONE;
 if(edge&M){s.pause^=1;return emit(PAUSE);}
 if(s.pause)return NONE;
 ++s.age;if(s.left>0&&!--s.left){skate_end();return TIME;}
 if(s.flash>0)--s.flash;
 if(s.cueDelay>0&&!--s.cueDelay)s.cue=NONE;
 if(s.charge>0)--s.charge;
 const int mask=held|edge,ax=!!(mask&R)-!!(mask&L),ay=!!(mask&D)-!!(mask&U);
 int signal=NONE;
 s.brake=!!(held&B);
 if(s.brake){s.vx=drag(s.vx,24);s.vy=drag(s.vy,24);}
 else{
  if(ax)s.face=ax>0?E:W;if(ay)s.face=ay>0?S:N;
  s.vx=ax?range(s.vx+ax*(ay?9:12),-MAX,MAX):drag(s.vx,(s.age%2)==0?2:1);
  s.vy=ay?range(s.vy+ay*(ax?9:12),-MAX,MAX):drag(s.vy,(s.age%2)==0?2:1);
  if((edge&A)&&!s.charge){
   const int x=s.face==E?1:s.face==W?-1:0,y=s.face==S?1:s.face==N?-1:0;
   s.vx=range(s.vx+x*52,-MAX,MAX);s.vy=range(s.vy+y*52,-MAX,MAX);s.charge=18;signal=emit(KICK);
  }
 }
 s.x+=s.vx;s.y+=s.vy;
 if(s.x<X0||s.x>X1){const int sp=abs(s.vx),wall=s.x>X1;
  s.x=wall?X1:X0;s.vx=-s.vx*3/4;
  if(s.age>1)signal=impact(wall?E:W,range(s.y,Y0,Y1),sp);
 }
 if(s.y<Y0||s.y>Y1){const int sp=abs(s.vy),wall=s.y>Y1;
  s.y=wall?Y1:Y0;s.vy=-s.vy*3/4;
  if(s.phase==0)signal=impact(wall?S:N,range(s.x,X0,X1),sp);
 }
 if(s.phase)return signal;
 if(s.lit==drills[s.drill].count&&s.brake&&park()&&abs(s.vx)+abs(s.vy)<=SAFE/2){
  if(++s.stopping>=8){s.phase=1;s.score=s.lit*220+(3-s.mistakes)*45;return emit(STOP);}
 }else s.stopping=0;
 return signal;
}
int skate_get(int i){
 using namespace skate;
 const Drill& d=drills[s.drill];const Marker& m=target();const bool done=s.lit>=d.count;
 switch(i){case 0:return s.phase;case 1:return s.age;case 2:return s.left;
 case 3:return s.x;case 4:return s.y;case 5:return s.vx;case 6:return s.vy;case 7:return s.face;
 case 8:return s.lit;case 9:return d.count;case 10:return s.mistakes;case 11:return s.brake;
 case 12:return done?NO:m.side;case 13:return done?0:m.at;case 14:return done?0:m.width;
 case 15:return s.focus;case 16:return s.flash;case 17:return s.at;case 18:return s.charge;
 case 19:return s.stopping;case 20:return s.score;case 21:return s.pause;case 22:return s.cue;
 case 23:return s.bounces;case 24:return park();default:return 0;}
}
}
