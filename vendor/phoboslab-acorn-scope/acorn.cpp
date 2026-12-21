// Independent circular seed sorting and time-based catch implementation. Only the broad edge-wrap and
// capped-refill ideas are informed by phoboslab's pinned MIT Crate Confusion sketch; all other content is original.
#include "acorn.hpp"
struct Drop {int lane,kind,frames;};
struct Course {Drop drops[7];};
static constexpr Course course[]={
 {{{7,1,116},{2,0,132},{5,1,118},{4,0,128},{0,1,130},{3,0,106},{6,1,137}}},
 {{{1,0,127},{6,1,132},{4,1,112},{0,0,128},{5,1,136},{7,0,115},{2,1,106}}},
 {{{5,1,114},{7,1,130},{3,0,109},{0,1,125},{6,0,120},{2,1,110},{4,0,117}}},
 {{{3,0,111},{5,1,118},{1,1,118},{6,0,121},{7,1,116},{2,1,110},{0,0,121}}},
 {{{6,1,116},{1,0,114},{5,0,109},{2,1,113},{7,1,128},{4,0,112},{0,1,119}}},
 {{{2,1,111},{7,0,107},{4,1,115},{1,0,109},{6,1,111},{5,0,105},{0,1,116}}},
 {{{7,0,111},{3,1,113},{6,0,115},{2,1,117},{5,1,107},{0,0,110},{4,1,119}}},
 {{{4,1,107},{0,0,119},{5,1,105},{2,0,115},{7,1,113},{3,0,102},{6,1,118}}},
 {{{7,1,128},{2,0,132},{5,1,128},{1,0,136},{6,1,136},{0,0,0},{0,0,0}}},
};
static_assert(sizeof(course)/sizeof(*course)==9);
struct State {int stage,trial,phase,lane,kind,power,next,left,period,caught,missed,wrong,moveDir,delay,holdAge,open,event,serial,why,time,score,wrapped;};
static State s;
static int goal(){return s.trial?3:5;}
static int total(){return s.trial?5:7;}
static const Drop& drop(){return course[s.trial?8:s.stage].drops[s.next<total()?s.next:total()-1];}
static void signal(int note){s.event=note;++s.serial;}
extern "C" void acorn_begin(int stage,int trial){
 auto* raw=reinterpret_cast<volatile unsigned char*>(&s);
 for(unsigned i=0;i<sizeof(State);++i)raw[i]=0;
 s.stage=stage<0?0:stage>7?7:stage;s.trial=!!trial;s.power=10;s.left=drop().frames;s.period=s.left;
}
extern "C" int acorn_tick(int held,int edge){
 if(s.phase)return s.phase;
 ++s.time;
 if(edge&32){s.kind^=1;signal(1);}
 const int anchor=held&16;
 if(anchor){
   if(s.holdAge%14==0){
    s.open=s.power>0;
    if(s.open)--s.power;
   }
   ++s.holdAge;s.moveDir=0;s.delay=0;
 }else{
   s.open=0;s.holdAge=0;
   const int d=(held&1)?-1:(held&2)?1:0;
   if(!d){s.moveDir=0;s.delay=0;}
   else if(s.power>0){
    if(d!=s.moveDir)s.delay=0;
    s.moveDir=d;
    if(s.delay<=0){
     const int next=s.lane+d;s.lane=(next+8)%8;--s.power;s.delay=7;
     if(next<0||next>=8)++s.wrapped;
    }
    --s.delay;
   }
 }
 if(--s.left>0)return 0;
 if(s.lane==drop().lane&&s.open&&s.kind==drop().kind){
   ++s.caught;s.power=s.power+6>14?14:s.power+6;s.why=1;signal(3);
   if(s.caught==goal()){
    s.score=s.caught*110+s.power*6+17*(total()-s.next);
    signal(5);return s.phase=1;
   }
 }else if(s.lane==drop().lane&&s.open){
   ++s.wrong;s.why=2;signal(2);
   if(s.wrong>=2)return s.phase=2;
 }else {++s.missed;s.why=3;signal(4);}
 if(++s.next>=total())return s.phase=s.trial?3:2;
 s.left=drop().frames;s.period=s.left;
 return 0;
}
extern "C" int acorn_get(int k){
 switch(k){
 case 0:return s.phase;case 1:return s.trial;case 2:return s.stage;case 3:return s.lane;case 4:return s.kind;case 5:return s.power;
 case 6:return s.next;case 7:return s.left;case 8:return s.period;case 9:return s.caught;case 10:return s.missed;case 11:return s.wrong;
 case 12:return s.open;case 13:return s.event;case 14:return s.serial;case 15:return s.why;case 16:return s.time;case 17:return s.score;
 case 18:return drop().lane;case 19:return drop().kind;case 20:return goal();case 21:return total();case 22:return s.wrapped;
 default:return -1;
 }
}
