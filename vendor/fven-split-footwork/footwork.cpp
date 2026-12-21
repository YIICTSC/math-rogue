// Original Split Footwork rules and authored mats, not source-game code.
namespace {
enum{PLAY=1,WIN=2,MISS=3,TIME=4,L=1,R=2,U=4,D=8,SHORT=16,LONG=32};
struct Mat{int x,lane,foot,width;};
struct Course{int n;Mat mats[5];};
constexpr Course routes[]={
 {3,{{25,0,1,2},{50,2,0,3},{75,1,0,3}}},
 {3,{{22,2,1,3},{44,0,0,2},{73,2,0,3}}},
 {4,{{31,1,1,2},{57,0,1,2},{78,1,0,2},{100,2,1,3}}},
 {4,{{20,0,0,2},{51,2,0,2},{79,0,1,2},{104,1,1,3}}},
 {4,{{24,2,1,2},{47,0,1,2},{65,2,0,1},{89,0,1,2}}},
 {4,{{22,1,1,2},{50,0,0,1},{68,1,0,1},{97,2,1,2}}},
 {5,{{18,2,0,1},{44,0,0,1},{63,2,1,2},{83,0,0,1},{110,1,1,2}}},
 {5,{{24,0,1,1},{43,2,0,1},{65,1,0,1},{89,2,1,1},{109,0,0,2}}},
 {2,{{24,0,1,2},{43,2,0,2}}},
};
struct Session{
 int phase,route,trial,host,stamp,ticks,x,lane,last,base,baseFoot,reserve,cool,serial,event,score,steps,bad,delta;
}g;
int clamp(int x,int l,int h){return x<l?l:x>h?h:x;}
const Course& course(){return routes[g.route];}
const Mat& mark(){return course().mats[g.stamp<course().n?g.stamp:course().n-1];}
int limit(){return g.trial?255:1500;}
void tone(int x){g.event=x;++g.serial;}
void fault(){
 ++g.bad;
 if(--g.reserve<=0){g.phase=MISS;tone(5);}
 else{g.x=g.base;g.last=g.baseFoot;tone(4);}
}
}
extern "C" void footwork_begin(int stage,int trial,int host){
 g.route=trial?8:clamp(stage,0,7);g.trial=trial!=0;g.host=host!=0;g.phase=PLAY;
 g.stamp=g.ticks=g.cool=g.serial=g.event=g.score=g.steps=g.bad=g.delta=0;g.x=g.base=8;
 g.lane=1;g.last=g.baseFoot=1;g.reserve=2;
}
extern "C" int footwork_tick(int held,int edge){
 if(g.phase!=PLAY)return g.phase;
 if(!g.host&&++g.ticks>=limit()){g.phase=TIME;tone(5);return g.phase;}
 if(g.host&&g.ticks<360000)++g.ticks;
 if((edge&12)==U)g.lane=clamp(g.lane-1,0,2);
 else if((edge&12)==D)g.lane=clamp(g.lane+1,0,2);
 if(g.cool>0)--g.cool;
 const int pressed=edge&48;
 if(!pressed||g.cool>0)return g.phase;
 g.cool=2;
 const int foot=pressed==LONG?1:0;
 if(pressed==48||foot==g.last){fault();return g.phase;}
 const int trim=(held&3)==R?1:(held&3)==L?-1:0;
 g.delta=(foot==0?3:5)+trim;
 const int next=g.x+g.delta;
 const auto& m=mark();
 ++g.steps;
 if(next<m.x){g.x=next;g.last=foot;tone(1);return g.phase;}
 if(next>m.x+m.width||g.lane!=m.lane||foot!=m.foot){fault();return g.phase;}
 g.x=g.base=next;g.last=g.baseFoot=foot;
 g.score+=next==m.x?125:100;
 g.reserve=clamp(g.reserve+1,0,3);
 if(++g.stamp==course().n){g.phase=WIN;tone(3);}
 else tone(2);
 return g.phase;
}
extern "C" int footwork_get(int n){
 switch(n){
 case 0:return g.phase;case 1:return g.route;case 2:return g.x;case 3:return g.lane;case 4:return g.last;
 case 5:return g.stamp;case 6:return course().n;case 7:return g.reserve;case 8:return g.serial;case 9:return g.event;
 case 10:return g.score;case 11:return g.host?-1:limit()-g.ticks;case 12:return mark().x;case 13:return mark().lane;
 case 14:return mark().foot;case 15:return mark().width;case 16:return g.cool;case 17:return g.base;case 18:return g.baseFoot;
 case 19:return g.steps;case 20:return g.bad;case 21:return g.ticks;case 22:return g.delta;default:return 0;
 }
}
