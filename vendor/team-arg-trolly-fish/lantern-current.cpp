// All waves, destinations, abilities, collision model and progression are new.
#include "chain-rules.h"
namespace {
enum{Title,Shelf,Play,Pause,Clear,Crash,Time,Finish};
enum{Left=1,Right=2,Up=4,Down=8,A=16,B=32,Menu=64};
enum{Parcel,Ridge,Reserve};
enum{Still,Guard,Beacon};
constexpr int Courses=8,Trial=Courses,Deadline=22*60,SlotCount=10,ShipX=22;
struct Course{int interval,quota,chain,items,offset; int lanes[16];};
constexpr Course stages[Courses+1]={
 {46,5,3,9,0,{1,4,2,0,2,3,1,4,2}},
 {44,6,3,10,1,{0,2,4,3,1,3,2,4,0,3}},
 {42,7,4,11,2,{3,1,4,2,0,4,3,1,0,2,4}},
 {39,8,4,12,3,{1,4,3,0,2,4,1,3,2,0,3,1}},
 {37,8,5,13,4,{2,0,3,1,4,1,3,0,4,2,0,3,4}},
 {35,9,5,13,5,{4,2,3,0,2,4,1,3,0,2,4,1,3}},
 {32,9,6,14,6,{3,1,4,2,0,3,4,1,2,0,3,1,4,2}},
 {31,10,8,16,7,{0,2,4,3,1,4,2,0,4,3,1,0,2,4,1,3}},
 {46,4,4,8,8,{1,3,0,4,3,1,4,0}},
};
constexpr int laneY[5]={16,25,35,45,54},trialRidgeLane[5]={3,4,0,1,0};
struct Obj{int x,y,kind,active,seq;};
Obj objs[SlotCount];
int phase,stage,open,selected,old,frame,progress,y,mode,energy,hull,freeze[3],hits,streak,best,bonus,drop,points,
 powers,qualified,activeCount,spent,expired,invulnerable,serial;
bool tiny,hostDeadline;
const Course& route(){return stages[tiny?Trial:stage];}
constexpr int clamp(int n,int lo,int hi){return n<lo?lo:n>hi?hi:n;}
constexpr int absval(int n){return n<0?-n:n;}
void reset(int s) {
 stage=clamp(s,0,Courses-1);selected=stage;phase=Play;frame=progress=0;y=35;mode=Still;energy=tiny?1:2;hull=3;
 hits=streak=best=bonus=drop=points=powers=qualified=activeCount=spent=expired=invulnerable=serial=0;
 for(int&i:freeze)i=0;
 for(auto&o:objs){o.active=0;o.x=o.y=o.kind=o.seq=0;}
}
void spawn(int a,int yy,int kind,int seq){
 for(auto&o:objs)if(!o.active){o={a,yy,kind,1,seq};return;}
}
void wave(){
 const auto& a=route();
 if(frame<12||(frame-12)%a.interval||progress>=a.items)return;
 const int index=progress++,lane=a.lanes[index],dy=laneY[lane];
 spawn(123,dy,Parcel,index);
 const int other=tiny?trialRidgeLane[lane]:(lane+(index+a.offset%2)%2+2)%5;
 if((index+a.offset)%3!=0||index==0)spawn(131,laneY[other],Ridge,index);
 if(index%4==1)spawn(155,dy,Reserve,index);
}
void activate(){
 if(energy<1||freeze[mode])return;
 --energy;++powers;++spent;
 freeze[mode]=mode==Still?20:mode==Guard?24:18; // 60,72,54 elapsed frames.
}
void parcel(){
 ++hits;++points;qualified=1;++serial;
 const bool mark=trolly_author::catchOne(streak);
 if(mark){++bonus;points+=3;best=8;energy=clamp(energy+1,0,4);}
 else if(streak>best)best=streak;
}
void update(){
 if(trolly_author::timerFrame(frame))for(int&t:freeze)if(trolly_author::tickTimer(t))++expired;
 if(invulnerable>0)--invulnerable;
 activeCount=0;
 for(auto&o:objs){
  if(!o.active)continue;
  if(o.kind==Ridge&&freeze[Still]){++activeCount;continue;}
  const int oldX=o.x;
  const int speed=o.kind==Parcel?3:o.kind==Ridge?(route().offset>=6?4:3):3;
  o.x-=speed;
  if(o.kind==Parcel&&freeze[Beacon]&&o.x<=48&&o.x>=18&&absval(o.y-y)<=15){
   if(o.y<y)++o.y;else if(o.y>y)--o.y;
  }
  const bool near=o.x<=ShipX+4&&oldX>=ShipX-5&&absval(o.y-y)<=(o.kind==Ridge?5:4);
  if(near){
   if(o.kind==Parcel){parcel();o.active=0;continue;}
   if(o.kind==Reserve){energy=clamp(energy+1,0,4);o.active=0;++serial;continue;}
   if(o.kind==Ridge){
    o.active=0;
    if(freeze[Guard]){freeze[Guard]=0;++serial;}
    else if(!invulnerable){--hull;invulnerable=23;++serial;if(hull<=0){phase=Crash;return;}}
    continue;
   }
  }
  if(o.x< -2){
    if(o.kind==Parcel){trolly_author::miss(streak);++drop;++serial;}
    o.active=0;
  }else ++activeCount;
 }
 const auto& a=route();
 if(hits>=a.quota&&best>=a.chain){phase=Clear;if(!tiny&&stage+2>open)open=clamp(stage+2,1,Courses);}
 else if(!tiny&&progress>=a.items&&activeCount==0&&frame>500)phase=Crash;
}
}
extern "C" {
void tc_reset(int available,int trial,int host){
 tiny=trial!=0;hostDeadline=host!=0;open=clamp(available,1,Courses);old=0;reset(0);if(!tiny)phase=Title;
}
void tc_release(){old=0;}
void tc_tick(int mask){
 const int edge=mask&~old;old=mask;
 switch(phase){
 case Title:if(edge&(A|B))phase=Shelf;return;
 case Shelf:
  if(edge&Left)selected=(selected+open-1)%open;
  if(edge&Right)selected=(selected+1)%open;
  if(edge&A)reset(selected);else if(edge&B)phase=Title;return;
 case Pause:if(edge&Menu)phase=Play;return;
 case Clear:
  if(tiny)return;
  if(edge&A){if(stage+1==Courses)phase=Finish;else reset(stage+1);}
  else if(edge&B)phase=Shelf;
  return;
 case Crash:case Time:case Finish:
  if(tiny)return;
  if(edge&A)reset(stage);else if(edge&B)phase=Shelf;return;
 default:break;
 }
 if(!tiny&&(edge&Menu)){phase=Pause;return;}
 if(tiny&&!hostDeadline&&frame>=Deadline){phase=Time;return;}
 if(edge&A)mode=(mode+1)%3;
 if(edge&B)activate();
 const int dy=((mask&Down)?1:0)-((mask&Up)?1:0);
 y=clamp(y+dy*((frame&1)?1:2),13,54);
 ++frame;wave();update();
}
int tc_read(int k){
 const auto& s=route();
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return selected;case 3:return open;case 4:return y;
 case 5:return frame;case 6:return progress;case 7:return mode;case 8:return energy;case 9:return hull;
 case 10:return freeze[0];case 11:return freeze[1];case 12:return freeze[2];
 case 13:return hits;case 14:return streak;case 15:return best;case 16:return bonus;case 17:return drop;
 case 18:return points;case 19:return powers;case 20:return qualified;case 21:return spent;
 case 22:return expired;case 23:return s.quota;case 24:return s.chain;case 25:return invulnerable;
 case 26:return tiny?1:0;case 27:return ShipX;case 28:return serial;case 29:return activeCount;case 30:return s.offset;
 }
 if(k>=40&&k<40+SlotCount*5){const int i=(k-40)/5;const auto&o=objs[i];switch((k-40)%5){case 0:return o.x;case 1:return o.y;case 2:return o.kind;case 3:return o.active;default:return o.seq;}}
 return 0;
}
}
