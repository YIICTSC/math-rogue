// Original Learning Rogue fixed-step rules; no upstream code included.
namespace {
constexpr int count=9, end=96;
struct Station { int first, second, third, lanes, charger, start, patrol, patrolLane, speed, pulse, armor; };
constexpr Station route[count]={{22,56,82,2,11,8,77,1,1,36,3},{31,63,16,5,50,87,26,0,1,34,3},{20,70,48,3,34,8,57,1,1,30,3},{71,34,85,4,61,86,39,1,2,40,3},{26,84,55,5,43,9,63,0,2,42,4},{70,26,52,2,58,89,41,0,2,36,3},{21,76,37,6,45,10,67,1,2,32,4},{31,83,15,3,57,11,59,0,2,40,3},{25,66,88,2,16,8,73,1,1,39,3}};
int stage,phase,age,x,lane,dir,sx,slane,marked,charge,armor,grace,event,serial,remaining,need,score,stationTick,charges;
int abs(int n){return n<0?-n:n;}
int sign(int n){return (n>0)-(n<0);}
int max(int a,int b){return a>b?a:b;}
int goal(const Station& r){return marked==0?r.first:marked==1?r.second:r.third;}
void signal(int e){event=e;++serial;}
}
extern "C" void pulse_begin(int room,int brief,int external){
 stage=brief?8:room<0?0:room>7?7:room;
 const auto& r=route[stage];phase=age=lane=marked=charge=event=serial=score=stationTick=charges=0;
 x=r.start;dir=x>80?-1:1;sx=r.patrol;slane=r.patrolLane;armor=r.armor;grace=0;need=brief?2:3;
 remaining=(brief&&!external)?1350:-1;
}
extern "C" int pulse_tick(int edge){
 if(phase)return phase;
 const auto& r=route[stage];++age;
 if(remaining>0&&--remaining==0){phase=3;signal(5);return phase;}
 if(grace>0)--grace;
 if(charge>0)--charge;
 int oldDir=dir,oldLane=lane;
 if(edge&16)dir=-dir;else if(edge&1)dir=-1;else if(edge&2)dir=1;
 if(edge&32)lane=1-lane;else if(edge&4)lane=0;else if(edge&8)lane=1;
 if(dir!=oldDir)signal(7);
 if(lane!=oldLane)signal(1);
 int before=x;x+=dir*2;
 if(x<6||x>end-6){x=x<6?6:end-6;dir=-dir;signal(7);}
 auto crosses=[&](int p){return (before<=p&&x>=p)||(before>=p&&x<=p);};
 if(lane==0&&crosses(r.charger)&&!charge){charge=r.pulse;++charges;signal(2);}
 if(age%3==0){
  ++stationTick;
  if(stationTick%32==0 && !charge)slane=lane;
  int step=sign(x-sx);
  if(charge&&lane==slane)step=-step;
  else if(lane!=slane)step=sign(r.patrol-sx);
  sx+=step*r.speed;
  if(sx<9)sx=9;
  if(sx>87)sx=87;
 }
 if(!grace&&lane==slane&&abs(sx-x)<=3){
  if(charge){sx=x<48?87:9;slane=1-slane;grace=12;signal(4);}
  else {--armor;grace=20;dir=-dir;signal(3);if(!armor){phase=2;return phase;}}
 }
 int g=goal(r);
 if(lane==((r.lanes>>marked)&1)&&crosses(g)&&charge>0){
  ++marked;signal(6);
  if(marked>=need){phase=1;score=100+armor*20+max(0,100-age/2);return phase;}
 }
 return phase;
}
extern "C" int pulse_get(int i){
 const auto& r=route[stage];switch(i){
  case 0:return phase;case 1:return age;case 2:return x;case 3:return lane;case 4:return dir;case 5:return sx;case 6:return slane;
  case 7:return marked;case 8:return charge;case 9:return event;case 10:return serial;case 11:return armor;case 12:return remaining;
  case 13:return need;case 14:return score;case 15:return stage;case 16:return goal(r);case 17:return (r.lanes>>marked)&1;
  case 18:return r.charger;case 19:return grace;case 20:return charges;default:return 0;}
}
