// Original Aurora Circuit courses, controls, visual data and race progression.
#include "ring-rules.h"
namespace {
enum{Title,Shelf,Play,Pause,Clear,Crash,Time,Finish};
enum{Left=1,Right=2,A=16,B=32,Menu=64};
constexpr int Tracks=8,Slots=12,Deadline=22*60;
struct Gate{int at,kind,center;};
struct Track{int finish,need,needCharge,count;Gate track[Slots];};
constexpr Track stages[Tracks+1]={
 {2900,4,1,6,{{390,1,0},{835,3,97},{1235,2,48},{1645,1,122},{2035,0,0},{2410,2,212}}},
 {3150,4,2,7,{{430,2,4},{810,3,70},{1180,1,218},{1560,1,11},{1990,3,190},{2400,2,115},{2800,0,0}}},
 {3410,5,1,8,{{440,1,18},{820,2,81},{1240,3,220},{1640,1,140},{2050,2,14},{2490,1,52},{2850,3,97},{3130,0,0}}},
 {3550,5,2,8,{{400,1,42},{800,3,159},{1200,2,199},{1600,1,80},{1980,3,43},{2370,2,99},{2730,1,179},{3110,2,13}}},
 {3780,6,2,9,{{430,2,10},{825,1,57},{1240,3,203},{1660,2,94},{2070,1,168},{2470,3,224},{2860,2,41},{3230,1,125},{3510,0,0}}},
 {4080,7,2,10,{{440,1,26},{820,2,123},{1190,3,12},{1600,2,37},{2010,1,160},{2410,2,201},{2820,3,67},{3200,1,131},{3570,2,11},{3850,2,202}}},
 {4320,7,2,10,{{450,1,0},{840,2,132},{1230,1,84},{1640,3,183},{2045,2,235},{2435,1,64},{2830,3,30},{3230,2,65},{3630,1,151},{4040,2,215}}},
 {4610,8,2,11,{{440,2,1},{815,1,255},{1200,2,95},{1580,3,200},{1990,1,48},{2410,2,124},{2820,3,88},{3230,1,174},{3630,2,1},{4010,1,125},{4375,2,226}}},
 {2490,3,1,5,{{410,1,236},{850,3,235},{1250,2,85},{1660,1,70},{2040,2,214}}}
};
int phase,stage,select,open,frame,distance,thrust,heading,old,hull,passed,charged,charge,boost,hits,turns,powers,points,qualified,last,signal;
int status[Slots];
bool trial,hostClock;
const Track& track(){return stages[trial?Tracks:stage];}
int clip(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
void ready(int s){
 stage=select=clip(s,0,Tracks-1);phase=Play;frame=distance=heading=0;thrust=7;hull=3;
 passed=charged=charge=boost=hits=turns=powers=points=qualified=last=signal=0;
 for(int&i:status)i=0;
}
void pass(const Gate& g,int slot){
 const int result=fast_author::band(g.kind,fast_author::angle(heading,g.center),charge);
 if(result<0){
  status[slot]=2;++hits;--hull;last=-1;signal=24;
  if(hull==0)phase=Crash;
 }else if(g.kind==3){
  if(result>charge){
   charge=result;++charged;points+=25;status[slot]=1;last=2;signal=20;if(turns)qualified=1;
  }else{status[slot]=2;last=-2;signal=14;}
 }else{
  status[slot]=1;
  if(g.kind){++passed;points+=10;last=1;signal=14;if(turns)qualified=1;}
 }
}
}
extern "C" {
int fc_rule(int kind,int relative,int reserve){return fast_author::band(kind,relative&255,reserve);}
void fc_reset(int available,int tiny,int host){trial=tiny!=0;hostClock=host!=0;open=clip(available,1,Tracks);old=0;ready(0);if(!trial)phase=Title;}
void fc_release(){old=0;}
void fc_tick(int mask){
 const int edge=mask&~old;old=mask;
 switch(phase){
 case Title:if(edge&(A|B))phase=Shelf;return;
 case Shelf:
  if(edge&Left)select=(select+open-1)%open;
  if(edge&Right)select=(select+1)%open;
  if(edge&A)ready(select);else if(edge&B)phase=Title;return;
 case Pause:if(edge&Menu)phase=Play;return;
 case Clear:
  if(trial)return;
  if(edge&A){if(stage+1==Tracks)phase=Finish;else ready(stage+1);}else if(edge&B)phase=Shelf;
  return;
 case Crash:case Time:case Finish:
  if(trial)return;
  if(edge&A)ready(stage);else if(edge&B)phase=Shelf;
  return;
 default:break;
 }
 if(!trial&&(edge&Menu)){phase=Pause;return;}
 if(frame>=Deadline&&(!trial||!hostClock)){phase=Time;return;}
 ++frame;if(signal)--signal;
 const int turn=((mask&Right)?1:0)-((mask&Left)?1:0);
 if(turn){heading=(heading+turn*4)&255;++turns;}
 if((edge&B)&&charge>=20&&!boost){charge-=20;boost=48;++powers;signal=20;last=3;}
 const int ideal=(mask&A)?4:boost?11:7;
 if(frame%3==0){if(thrust<ideal)++thrust;else if(thrust>ideal)--thrust;}
 if(boost)--boost;
 const int before=distance;distance+=thrust;
 const auto&r=track();
 for(int i=0;i<r.count&&phase==Play;i++){
  const auto&g=r.track[i];if(!status[i]&&g.at>before&&g.at<=distance)pass(g,i);
 }
 if(phase==Play&&distance>=r.finish){
  if(passed>=r.need&&charged>=r.needCharge){
   phase=Clear;points+=hull*15;
   if(!trial&&stage+2>open)open=clip(stage+2,1,Tracks);
  }else phase=Crash;
 }
}
int fc_read(int k){
 const auto&r=track();
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return select;case 3:return open;case 4:return frame;
 case 5:return distance;case 6:return heading;case 7:return thrust;case 8:return hull;case 9:return passed;
 case 10:return charged;case 11:return charge;case 12:return boost;case 13:return hits;case 14:return turns;case 15:return powers;
 case 16:return points;case 17:return qualified;case 18:return last;case 19:return signal;case 20:return r.finish;case 21:return r.need;
 case 22:return r.needCharge;case 23:return trial?1:0;case 24:return r.count;
 }
 if(k>=40&&k<40+r.count*4){
  const int i=(k-40)/4,p=(k-40)%4;return p==0?r.track[i].at:p==1?r.track[i].kind:p==2?r.track[i].center:status[i];
 }
 return 0;
}
}
