// LAB relay, instrument sampling, routes, terrain and leap geometry are original.
#include "drive-rules.h"
namespace {
enum{Title,Shelf,Play,Pause,Clear,Crash,Time,Finish};
enum{Left=1,Right=2,A=16,B=32,Menu=64};
enum{Low,Air,Trench,Check};
constexpr int Count=8, Deadline=22*60, Slots=12;
struct Mark{int at,kind;};
struct Route{int finish,quota,need,count;Mark marks[Slots];};
constexpr Route routes[Count+1]={
 {2350,4,1,8,{{250,Low},{520,Trench},{780,Low},{1040,Air},{1280,Low},{1570,Trench},{1870,Check},{2130,Low}}},
 {2700,5,1,10,{{270,Check},{520,Low},{740,Air},{960,Trench},{1190,Low},{1430,Check},{1700,Trench},{1930,Air},{2170,Low},{2460,Low}}},
 {2970,5,2,11,{{220,Low},{445,Trench},{690,Air},{920,Low},{1150,Trench},{1410,Check},{1630,Air},{1840,Trench},{2080,Low},{2350,Check},{2670,Low}}},
 {3170,6,2,12,{{260,Air},{510,Trench},{760,Check},{1000,Low},{1250,Air},{1460,Trench},{1700,Low},{1920,Check},{2150,Trench},{2390,Air},{2620,Low},{2930,Low}}},
 {3300,6,2,11,{{280,Check},{530,Air},{780,Trench},{1020,Low},{1280,Trench},{1530,Air},{1780,Check},{2030,Trench},{2290,Air},{2550,Low},{2900,Low}}},
 {3440,6,2,12,{{250,Low},{495,Trench},{745,Air},{990,Trench},{1250,Check},{1480,Low},{1740,Air},{1980,Trench},{2230,Check},{2460,Low},{2740,Air},{3100,Low}}},
 {3600,7,3,12,{{270,Trench},{530,Low},{790,Trench},{1040,Air},{1290,Check},{1560,Trench},{1840,Air},{2100,Low},{2350,Check},{2610,Trench},{2900,Air},{3230,Low}}},
 {3900,7,3,12,{{260,Air},{545,Trench},{810,Air},{1090,Check},{1370,Trench},{1655,Low},{1940,Trench},{2225,Check},{2505,Air},{2780,Trench},{3100,Check},{3500,Low}}},
 {1750,3,1,6,{{245,Low},{480,Trench},{730,Low},{980,Air},{1230,Trench},{1490,Check}}},
};
constexpr int leapHeight[24]={0,3,6,9,11,13,15,16,17,17,17,16,15,14,13,12,11,10,8,7,5,3,1,0};
const Route& route();
int phase,stage,selected,open,frame,progress,x,px,spd,leap,edges,old,hull,samples,bridged,damage,qualified,scans,score,signal,serial;
int status[Slots];
bool trial,hostDeadline;
const Route& route(){return routes[trial?Count:stage];}
constexpr int trim(int n,int lo,int hi){return n<lo?lo:n>hi?hi:n;}
constexpr int absv(int n){return n<0?-n:n;}
int height(){return leap?leapHeight[leap]:0;}
void start(int i){
 stage=selected=trim(i,0,Count-1);phase=Play;frame=progress=edges=signal=serial=0;
 x=3;px=19;spd=2;leap=0;hull=3;samples=bridged=damage=qualified=scans=score=0;
 for(int&v:status)v=0;
}
void survey(int index,int mark){
 status[index]=1;++samples;qualified=1;score+=(mark==Air?20:mark==Check?17:12);signal=16;++serial;
}
void damageRover(int index){
 status[index]=2;--hull;++damage;signal=-17;++serial;
 if(hull==0)phase=Crash;
}
}
extern "C" {
void ab_reset(int available,int shortTrial,int host){
 trial=shortTrial!=0;hostDeadline=host!=0;open=trim(available,1,Count);old=0;start(0);if(!trial)phase=Title;
}
void ab_release(){old=0;}
void ab_tick(int input){
 const int edge=input&~old;old=input;
 switch(phase){
 case Title:if(edge&(A|B))phase=Shelf;return;
 case Shelf:
  if(edge&Left)selected=(selected+open-1)%open;
  if(edge&Right)selected=(selected+1)%open;
  if(edge&A)start(selected);else if(edge&B)phase=Title;return;
 case Pause:if(edge&Menu)phase=Play;return;
 case Clear:if(trial)return;if(edge&A){if(stage+1==Count)phase=Finish;else start(stage+1);}else if(edge&B)phase=Shelf;return;
 case Crash:case Time:case Finish:if(trial)return;if(edge&A)start(stage);else if(edge&B)phase=Shelf;return;
 default:break;
 }
 if(!trial&&(edge&Menu)){phase=Pause;return;}
 if(frame>=Deadline&&(!trial||!hostDeadline)){phase=Time;return;}
 ++frame;
 if(signal>0)--signal;else if(signal<0)++signal;
 if(leap){if(++leap==23)leap=0;}
 if(ardu_buggy_author::hop((edge&B)!=0,leap!=0)){leap=1;++edges;}
 ardu_buggy_author::input(x,frame,(input&Right)!=0,(input&Left)!=0);
 spd=ardu_buggy_author::speed(x);px=17+x/2;const int before=progress;progress+=spd;
 const auto& r=route();const int lift=height();
 if(edge&A){++scans;int best=-1,dist=35;
  for(int i=0;i<r.count;i++){
   const auto m=r.marks[i];const int d=absv(m.at-progress);
   if(status[i]||m.kind==Trench||d>=dist)continue;
   if((m.kind==Low&&lift<=3)||(m.kind==Air&&lift>=7)||(m.kind==Check&&lift<=3&&spd<=5)){best=i;dist=d;}
  }
  if(best>=0)survey(best,r.marks[best].kind);else if(!signal)signal=5;
 }
 for(int i=0;i<r.count;i++){
  const auto m=r.marks[i];if(status[i])continue;
  if(m.kind==Trench&&before<m.at&&progress>=m.at){
   if(lift>=7){status[i]=1;++bridged;qualified=1;score+=10;signal=14;++serial;}
   else damageRover(i);
  }else if(m.kind!=Trench&&progress>m.at+34)status[i]=2;
 }
 if(phase==Play&&progress>=r.finish){
  if(samples>=r.quota&&bridged>=r.need){
   phase=Clear;score+=hull*15;if(!trial&&stage+2>open)open=trim(stage+2,1,Count);
  }else phase=Crash;
 }
}
int ab_read(int k){
 const auto& r=route();
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return selected;case 3:return open;
 case 4:return progress;case 5:return frame;case 6:return x;case 7:return spd;
 case 8:return height();case 9:return hull;case 10:return edges;case 11:return samples;
 case 12:return bridged;case 13:return damage;case 14:return qualified;case 15:return scans;
 case 16:return score;case 17:return signal;case 18:return r.quota;case 19:return r.need;
 case 20:return r.finish;case 21:return px;case 22:return serial;case 23:return trial?1:0;
 case 24:return r.count;case 25:return leap;
 }
 if(k>=40&&k<40+r.count*3){const int i=(k-40)/3,n=(k-40)%3;return n==0?r.marks[i].at:n==1?r.marks[i].kind:status[i];}
 return 0;
}
}
