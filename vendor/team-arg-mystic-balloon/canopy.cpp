// New Learning Rogue stage maps, motion, inputs, bead gates and progress.
#include "fall-cap.h"
namespace {
enum {Title,Shelf,Play,Pause,Clear,Drop,Time,Finish};
enum {Left=1,Right=2,A=16,B=32,Menu=64};
constexpr int Stages=8,MaxPlatforms=7,MaxBeads=6,Deadline=22*60;
struct Platform{int a,b,h;}; struct Bead{int x,low,high;};
struct Room{int exit,air,platforms,beads;Platform soil[MaxPlatforms];Bead rings[MaxBeads];};
constexpr Room rooms[Stages+1]={
 {215,42,3,2,{{0,44,0},{92,131,0},{180,223,0}},{{72,8,30},{157,8,30}}},
 {246,38,3,2,{{0,55,0},{101,145,4},{197,255,0}},{{78,8,30},{174,12,33}}},
 {303,34,4,3,{{0,40,0},{92,128,7},{174,213,2},{263,310,4}},{{66,8,30},{153,15,37},{240,10,33}}},
 {309,39,4,3,{{0,44,2},{98,145,0},{193,231,9},{274,321,0}},{{73,10,33},{170,8,30},{254,17,39}}},
 {380,34,5,4,{{0,42,0},{88,117,4},{163,211,9},{259,294,5},{344,390,0}},{{66,8,30},{142,12,34},{235,17,40},{319,13,35}}},
 {395,38,5,4,{{0,52,6},{112,150,0},{194,229,5},{273,315,10},{360,405,4}},{{82,12,37},{175,8,30},{253,13,37},{339,18,42}}},
 {473,35,6,5,{{0,46,0},{89,129,9},{176,212,3},{262,302,13},{346,388,5},{442,487,0}},{{69,8,30},{154,17,40},{239,11,34},{325,21,43},{416,13,37}}},
 {597,37,7,6,{{0,45,3},{98,139,0},{190,236,9},{279,318,5},{366,418,14},{464,512,3},{562,606,0}},{{73,11,35},{165,8,30},{259,17,40},{346,13,38},{442,22,46},{539,11,35}}},
 {139,42,2,1,{{0,40,0},{87,147,0}},{{64,8,30}}}
};
int phase,stage,choice,unlocked,old,frame,x,y,vy,ground,balloon,air,offset,caught,bits,falls,points,qualified,glided,jumps,feathers,peak,signal;
bool trial,host;
const Room& room(){return rooms[trial?Stages:stage];}
int mini(int a,int b){return a<b?a:b;}int maxi(int a,int b){return a>b?a:b;}
int clip(int a,int l,int h){return mini(maxi(a,l),h);}
int floorAt(int x0){for(int i=0;i<room().platforms;i++){const auto&p=room().soil[i];if(x0>=p.a&&x0<=p.b)return p.h;}return -99;}
void initial(int n){
 stage=choice=clip(n,0,Stages-1);phase=Play;x=8;y=room().soil[0].h;vy=0;ground=1;air=room().air;
 frame=balloon=offset=caught=bits=falls=points=qualified=glided=jumps=feathers=peak=signal=0;
}
}
extern "C" {
int mb_ref(int v,int n,int offset,int active,int g,int limit){
 const auto z=mystic_author::descend(v,offset,n,active!=0,g,limit);return (z.v+128)*256+z.offset+128;
}
void mb_reset(int open,int shortMode,int externalClock){
 trial=shortMode!=0;host=externalClock!=0;unlocked=clip(open,1,Stages);old=0;initial(0);if(!trial)phase=Title;
}
void mb_release(){old=0;}
void mb_tick(int input){
 const int edge=input&~old;old=input;
 switch(phase){
 case Title:if(edge&(A|B))phase=Shelf;return;
 case Shelf:
  if(edge&Left)choice=(choice+unlocked-1)%unlocked;
  if(edge&Right)choice=(choice+1)%unlocked;
  if(edge&A)initial(choice);else if(edge&B)phase=Title;return;
 case Pause:if(edge&Menu)phase=Play;return;
 case Clear:
  if(trial)return;
  if(edge&A){if(stage+1==Stages)phase=Finish;else initial(stage+1);}
  else if(edge&B){phase=Shelf;}
  return;
 case Drop:case Time:case Finish:
  if(trial)return;
  if(edge&A)initial(stage);else if(edge&B){phase=Shelf;}
  return;
 default:break;
 }
 if(!trial&&(edge&Menu)){phase=Pause;return;}
 if(frame>=Deadline&&(!trial||!host)){phase=Time;return;}
 ++frame;if(signal)--signal;
 int dir=((input&Right)?1:0)-((input&Left)?1:0);
 int x2=clip(x+dir*2,0,room().exit+4),floor=floorAt(x2);
 // New one-way terrace supports: a lower surface drops away; a taller edge stops ground walk.
 if(ground&&floor>y&&!(edge&A)){x2=x;floor=floorAt(x);}
 x=x2;
 if(ground&&(edge&A)){++jumps;ground=0;vy=8;peak=y;glided=0;}
 if(ground&&floor!=y){ground=0;glided=0;vy=0;}
 if(!ground){
  const bool floated=(input&B)&&vy<=0&&air>0;
  if(floated&&!balloon)offset=4;
  balloon=floated; if(floated)--air;
  const auto step=mystic_author::descend(vy,offset,4,floated,1,7);
  const int plain=vy>-7?vy-1:-7;
  if(floated&&step.v>plain){glided=1;++feathers;}
  vy=step.v;offset=step.offset;
  const int next=y+vy;
  if(vy<=0&&floor!=-99&&y>=floor&&next<=floor){
   y=floor;vy=0;ground=1;balloon=offset=0;air=room().air;
  }else{y=next;peak=maxi(peak,y);}
 }else{balloon=0;offset=0;}
 if(balloon&&glided){
  for(int i=0;i<room().beads;i++){
   const auto& g=room().rings[i];
   if(!(bits&(1<<i))&&x>=g.x-2&&x<=g.x+2&&y>=g.low&&y<=g.high){
    bits|=1<<i;++caught;points+=25;qualified=1;signal=18;
   }
  }
 }
 if(y< -22){++falls;phase=Drop;return;}
 if(x>=room().exit&&ground){
  if(caught==room().beads){phase=Clear;points+=100+air;signal=30;if(!trial&&stage+2>unlocked)unlocked=clip(stage+2,1,Stages);}
  else phase=Drop;
 }
}
int mb_read(int k){
 const auto&r=room();
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return choice;case 3:return unlocked;case 4:return frame;case 5:return x;case 6:return y;case 7:return vy;
 case 8:return ground;case 9:return balloon;case 10:return air;case 11:return caught;case 12:return bits;case 13:return falls;
 case 14:return points;case 15:return qualified;case 16:return glided;case 17:return jumps;case 18:return feathers;case 19:return peak;
 case 20:return r.exit;case 21:return r.air;case 22:return r.platforms;case 23:return r.beads;case 24:return signal;
 }
 if(k>=40&&k<40+r.platforms*3){const auto&p=r.soil[(k-40)/3];return (k-40)%3==0?p.a:(k-40)%3==1?p.b:p.h;}
 if(k>=70&&k<70+r.beads*3){const auto&g=r.rings[(k-70)/3];return (k-70)%3==0?g.x:(k-70)%3==1?g.low:g.high;}
 return 0;
}
}
