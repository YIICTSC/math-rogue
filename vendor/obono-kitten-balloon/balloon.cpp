// Original bounded, fixed-timestep Balloon Relay simulation. Not the source game's code.
namespace {
enum { Q=8, Floor=54*Q, WAIT=0, PLAY=1, WIN=2, MISS=3, TIME=4, L=1, R=2, HIGH=16, SOFT=32 };
struct Toss {int x, hoop, high;};
struct Route { int count, gap; Toss part[5]; };
constexpr Route routes[]={
 {3,6, {{56,47,0},{71,83,1},{61,69,0}}},
 {3,6, {{69,83,1},{57,47,0},{74,66,0}}},
 {4,6, {{54,62,0},{72,56,1},{65,75,0},{58,73,1}}},
 {4,5, {{74,64,0},{58,74,1},{68,57,0},{56,44,1}}},
 {4,5, {{49,62,1},{73,62,0},{66,82,1},{58,49,0}}},
 {4,5, {{70,61,0},{56,72,1},{71,82,0},{59,46,1}}},
 {5,4, {{55,42,1},{73,85,0},{49,58,0},{76,60,1},{64,78,1}}},
 {5,4, {{72,56,1},{54,64,0},{75,63,0},{50,66,1},{66,78,1}}},
 {2,6, {{56,47,0},{69,82,1}}},
};
struct Game {
 int route,trial,host,phase,step,ticks,player,x,y,vx,vy,power,fall,serial,event,score,returns,serve;
} g;
int clamp(int n,int low,int high){return n<low?low:n>high?high:n;}
int mag(int x){return x<0?-x:x;}
const Route& route(){return routes[g.route];}
const Toss& toss(){return route().part[g.step<route().count?g.step:route().count-1];}
int hoopY(){return toss().high?36*Q:49*Q;}
int limit(){return g.trial?600:2220;}
void signal(int event){g.event=event;++g.serial;}
void ball(){g.player=64;g.x=toss().x*Q;g.y=19*Q;g.vx=0;g.vy=2;g.power=0;g.serve=36;}
void fault(){if(++g.fall>=3){g.phase=MISS;signal(5);}else{ball();signal(4);}}
}
extern "C" void balloon_begin(int stage,int trial,int host){
 g.trial=trial!=0;g.route=g.trial?8:clamp(stage,0,7);g.host=host!=0;
 g.phase=PLAY;g.step=0;g.ticks=0;g.fall=0;g.serial=0;g.event=0;g.score=0;g.returns=0;ball();
}
extern "C" int balloon_tick(int input){
 if(g.phase!=PLAY)return g.phase;
 if(!g.host&&++g.ticks>=limit()){g.phase=TIME;signal(5);return g.phase;}
 if(g.host&&g.ticks<360000)++g.ticks;
 g.player=clamp(g.player+((input&R)!=0)-((input&L)!=0),10,118);
 if(g.serve>0){--g.serve;return g.phase;}
 const int y0=g.y;
 g.x+=g.vx;g.y+=g.vy;g.vy+=1;
 if(g.x<4*Q){g.x=4*Q;g.vx=mag(g.vx);}
 if(g.x>124*Q){g.x=124*Q;g.vx=-mag(g.vx);}
 if(g.power&&y0>hoopY()&&g.y<=hoopY()){
   const int gap=mag(g.x-toss().hoop*Q);
   if(g.power==(toss().high?2:1)&&gap<=route().gap*Q){
     g.score+=100+(gap<=2*Q?40:0);
     if(++g.step==route().count){g.phase=WIN;signal(3);}
     else{ball();signal(2);}
     return g.phase;
   }
 }
 if(y0<Floor&&g.y>=Floor){
   const int gap=g.x-g.player*Q, mode=input&HIGH?2:input&SOFT?1:0;
   if(mode&&mag(gap)<=9*Q){
     g.y=Floor;g.power=mode;g.vy=mode==2?-19:-10;
     g.vx=clamp(gap/5,-14,14);++g.returns;signal(1);
   }else fault();
 }
 return g.phase;
}
extern "C" int balloon_get(int n){
 switch(n){
  case 0:return g.phase;case 1:return g.route;case 2:return g.player;case 3:return g.x;case 4:return g.y;
  case 5:return g.step;case 6:return route().count;case 7:return g.fall;case 8:return g.serial;case 9:return g.event;
  case 10:return g.score;case 11:return g.host?-1:limit()-g.ticks;case 12:return g.power;
  case 13:return toss().hoop;case 14:return hoopY();case 15:return toss().high;case 16:return g.vy;case 17:return g.vx;
  case 18:return g.returns;case 19:return route().gap;case 20:return g.serve;case 21:return g.ticks;
  default:return 0;
 }
}
