#include "proximity-rules.h"
extern "C" {
#define CP __attribute__((visibility("default")))
namespace {
constexpr int L=1,R=2,U=4,D=8;
constexpr int CAPACITY=22, LEVELS=6;
enum { PLAY, PASS, CROWD, TIME };
struct Point { int x,y; };
struct Patch { int x,y,kind; bool live; };
struct Level { int seconds, goal, cap, total, every, offset; Point sites[16]; };
constexpr Level beds[LEVELS]={
 {14,10,8,12,47,13,{{21,29},{40,23},{63,23},{85,26},{114,25},{100,49},{79,52},{56,51},{28,50},{19,42},{43,34},{89,40}}},
 {15,11,8,13,48,14,{{16,47},{36,49},{56,40},{42,24},{72,25},{96,23},{115,39},{108,54},{79,46},{68,36},{41,38},{23,28},{12,36}}},
 {16,12,8,14,45,17,{{16,25},{39,31},{61,24},{82,24},{108,33},{116,48},{86,50},{66,46},{37,49},{18,47},{28,38},{51,35},{91,34},{112,26}}},
 {18,13,7,15,51,14,{{111,32},{92,24},{76,40},{54,48},{27,44},{15,26},{26,22},{54,26},{76,26},{105,48},{113,55},{84,52},{52,37},{28,51},{11,39}}},
 {20,14,7,16,55,11,{{20,22},{46,27},{67,24},{88,37},{111,49},{88,51},{63,50},{39,47},{17,48},{13,28},{34,29},{63,39},{99,25},{119,32},{81,40},{55,54}}},
 {22,15,7,16,53,15,{{13,49},{30,38},{55,23},{82,24},{113,32},{119,53},{92,52},{70,51},{49,39},{27,50},{11,32},{33,24},{62,28},{86,37},{104,23},{68,48}}}
};
constexpr Point shortSites[]={{53,32},{41,29},{75,24},{94,41},{44,50},{22,37},{113,30},{80,53},{35,26},{62,49}};
constexpr int shortTimes[]={12,50,98,151,215,269,327,395,436,478};
struct Run {
 Patch item[CAPACITY];
 int x,y,level,brief,tick,limit,goal,limitPending,state,next,total,cleaned,steps;
 int peak,pending,qualify,lastX,lastY,event,streak,highChain,lastPick,face;
} g;
int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
int maxv(int a,int b){return a>b?a:b;}
int timeFor(int i){const Level& l=beds[g.level];return g.brief?shortTimes[i]:l.offset+i*l.every+(i%3)*8;}
void spawn(){
 const int i=g.next;const Point p=g.brief?shortSites[i]:beds[g.level].sites[i];
 g.item[i]={p.x,p.y,(i+g.level)%3,true};++g.next;
}
void sweep(){
 for(int i=0;i<g.next;++i){
  Patch& p=g.item[i];
  if(!p.live||!park_rules::in_reach(p.x,p.y,g.x,g.y))continue;
  p.live=false;
  if(g.lastPick>=0&&g.tick-g.lastPick<=105)++g.streak;else g.streak=1;
  g.highChain=maxv(g.highChain,g.streak);g.lastPick=g.tick;
  g.lastX=p.x;g.lastY=p.y;++g.cleaned;++g.event;
  if(g.steps>0)g.qualify=1;
 }
 bool pending[CAPACITY];
 for(int i=0;i<g.next;++i)pending[i]=g.item[i].live;
 g.pending=park_rules::remaining(pending,g.next);
 g.peak=maxv(g.peak,g.pending);
}
}
CP void cp_begin(int level,int brief){
 g.x=63;g.y=39;g.face=1;g.level=clamp(level,0,LEVELS-1);g.brief=brief?1:0;
 const Level& l=beds[g.level];
 g.limit=brief==2?0:g.brief?540:l.seconds*60;g.goal=g.brief?7:l.goal;g.limitPending=g.brief?7:l.cap;
 g.total=g.brief?10:l.total;
 g.tick=g.state=g.next=g.steps=g.cleaned=g.peak=g.pending=g.qualify=g.event=g.streak=g.highChain=0;
 g.lastX=g.lastY=g.lastPick=-1;
 for(int i=0;i<CAPACITY;++i)g.item[i].live=false;
}
CP void cp_tick(int bits){
 if(g.state!=PLAY)return;
 const int dx=!!(bits&R)-!!(bits&L),dy=!!(bits&D)-!!(bits&U);
 const int nx=clamp(g.x+dx,8,120),ny=clamp(g.y+dy,20,55);
 if(nx!=g.x||ny!=g.y){++g.steps;g.x=nx;g.y=ny;}
 if(dx)g.face=dx<0?0:1;
 ++g.tick;
 while(g.next<g.total&&g.tick>=timeFor(g.next))spawn();
 sweep();
 if(g.pending>=g.limitPending)g.state=CROWD;
 else if(!g.limit&&g.cleaned>=g.goal)g.state=PASS;
 else if(g.limit&&g.tick>=g.limit)g.state=g.cleaned>=g.goal?PASS:TIME;
}
CP int cp_get(int i){
 switch(i){
 case 0:return g.state;case 1:return g.x;case 2:return g.y;case 3:return g.tick;case 4:return g.limit;
 case 5:return g.goal;case 6:return g.limitPending;case 7:return g.next;case 8:return g.pending;case 9:return g.cleaned;
 case 10:return g.steps;case 11:return g.qualify;case 12:return g.event;case 13:return g.lastX;case 14:return g.lastY;
 case 15:return g.streak;case 16:return g.highChain;case 17:return g.peak;case 18:return g.level;case 19:return g.brief;
 case 20:return g.total;case 21:return g.face;case 22:return g.lastPick;case 23:return (g.cleaned*60+g.highChain*12)-g.peak*3;
 }
 return -1;
}
CP int cp_item(int i,int j){
 if(i<0||i>=g.next)return -1;
 const Patch& q=g.item[i];
 return j==0?q.x:j==1?q.y:j==2?q.kind:j==3?int(q.live):-1;
}
CP int cp_near(int x,int y){return park_rules::in_reach(x,y,0,0);}
}
