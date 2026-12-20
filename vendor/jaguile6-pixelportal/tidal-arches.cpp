// Authored rooms, terrain, physics adapter and art state. Only paired-rules.h is upstream-derived.
#include "paired-rules.h"
namespace {
enum {Title,Shelf,Play,Pause,Clear,Drop,Time,Finish};
enum {Left=1,Right=2,Up=4,Down=8,A=16,B=32,Menu=64};
struct Stage{
 int startX,startY,inX,inY,outX,outY,invert,chipX,chipY,doorX,doorY,startEnd,startFloor,endStart,endFloor,feature;
};
// Training rooms deliberately require normal ascent, inverted descent, normal
// descent or inverted ascent in distinct geometries. Last row is trial only.
constexpr int Count=8,Trial=Count,Deadline=22*60;
constexpr Stage rooms[Count+1]={
 {13,21,49,43,77,40,1,93,21,113,32,25,23,90,34,0},
 {13,49,39,29,76,39,0,90,23,112,30,62,51,88,32,1},
 {10,20,44,40,73,15,0,84,29,114,43,21,22,82,45,2},
 {14,47,38,27,76,15,1,90,35,115,46,60,49,88,48,3},
 {11,18,45,40,77,42,1,91,20,114,32,21,20,89,34,4},
 {12,52,42,27,76,41,0,91,24,113,32,60,54,91,34,5},
 {10,19,50,43,72,15,0,82,30,115,46,25,21,81,48,6},
 {17,48,41,27,77,16,1,91,36,112,45,60,50,90,47,7},
 {11,25,45,47,78,42,1,93,23,116,36,22,27,91,38,8},
};
int phase,stage,selection,open,frame,roomFrame,old,cooldown,transfers,collected,jumps,qualified,lastKind,resetCount;
bool grounded,tiny,hostDeadline;
float x,y,vx,vy,transferBefore,transferAfter,transferX;
constexpr float min(float a,float b){return a<b?a:b;}
constexpr float max(float a,float b){return a>b?a:b;}
constexpr float limit(float a,float lo,float hi){return min(max(a,lo),hi);}
constexpr float absval(float a){return a<0?-a:a;}
constexpr int clamp(int a,int lo,int hi){return a<lo?lo:a>hi?hi:a;}
const Stage& room(){return rooms[tiny?Trial:stage];}
void start(int s,bool preserve=false){
 stage=clamp(s,0,Count-1);selection=stage;phase=Play;x=room().startX;y=room().startY;vx=vy=0;
 grounded=true;cooldown=transfers=collected=jumps=lastKind=0;transferBefore=transferAfter=transferX=0;roomFrame=0;
 if(!preserve){frame=qualified=resetCount=0;}
}
bool near(float px,float py,int cx,int cy,float rx,float ry){return absval(px-cx)<=rx&&absval(py-cy)<=ry;}
void floorAt(float before,int a,int b,int h){
 if(vy>=0&&x>a-1&&x<b+1&&before<=h-1&&y>=h-1){y=h-1;vy=0;grounded=true;}
}
void transfer(bool forward,float oldvy){
 const auto& s=room();x=forward?s.outX:s.inX;y=forward?s.outY:s.inY;
 transferBefore=oldvy;
 const bool invert=forward&&s.invert;
 vx=pixel_author::carryX(vx);vy=pixel_author::carryY(oldvy,invert);
 transferAfter=vy;transferX=vx;lastKind=invert?2:1;cooldown=pixel_author::blockedFrames;++transfers;qualified=1;grounded=false;
}
void run(int input,int edge){
 const auto& s=room();
 if((edge&B)){++resetCount;start(stage,true);return;}
 if(((edge&(A|Up))&&grounded)){vy=-3.4f;grounded=false;++jumps;}
 const bool left=input&Left,right=input&Right;const float beforeY=y;
 if(left!=right)vx=limit(vx+(right?.25f:-.25f),-1.52f,1.52f);
 else vx*=.80f;
 if(absval(vx)<.025f)vx=0;
 const float oldvy=vy;
 x=limit(x+vx,2,125);
 if(x>61&&x<67){
  x=vx>0?61:67;vx=0;
 }
 y+=vy;vy=min(vy+.13f,4.6f);grounded=false;
 if(y<13){y=13;if(vy<0)vy=0;}
 floorAt(beforeY,1,s.startEnd,s.startFloor);
 floorAt(beforeY,s.endStart,126,s.endFloor);
 // Low catch ledges differ between rooms; a wrong arrival is recoverable, but
 // the transparent trench itself can never be crossed except through the gate.
 if(s.feature%3==0)floorAt(beforeY,50,59,55);
 if(s.feature%3==1)floorAt(beforeY,69,77,56);
 if(s.feature%3==2)floorAt(beforeY,49,59,57);
 cooldown=pixel_author::cool(cooldown);
 if(!cooldown){
  if(near(x,y,s.inX,s.inY,3.8f,3.4f))transfer(true,oldvy);
  else if(near(x,y,s.outX,s.outY,3.8f,3.4f))transfer(false,oldvy);
 }
 if(transfers&&near(x,y,s.chipX,s.chipY,4.1f,4.1f))collected=1;
 if(collected&&near(x,y,s.doorX,s.doorY,4.2f,4.8f)){
  phase=Clear;if(!tiny&&stage+2>open)open=clamp(stage+2,1,Count);return;
 }
 if(y>63)phase=Drop;
}
}
extern "C" {
void pa_reset(int available,int trialMode,int host){
 open=clamp(available,1,Count);tiny=trialMode!=0;hostDeadline=host!=0;old=0;start(0);if(!tiny)phase=Title;
}
void pa_release(){old=0;}
void pa_tick(int input){
 const int edge=input&~old;old=input;
 switch(phase){
 case Title:if(edge&(A|B))phase=Shelf;return;
 case Shelf:
  if(edge&Left)selection=(selection+open-1)%open;
  if(edge&Right)selection=(selection+1)%open;
  if(edge&A)start(selection);else if(edge&B)phase=Title;
  return;
 case Pause:if(edge&Menu)phase=Play;return;
 case Clear:
  if(tiny)return;
  if(edge&A){if(stage+1==Count)phase=Finish;else start(stage+1);}
  else if(edge&B)phase=Shelf;
  return;
 case Drop:case Time:case Finish:
  if(tiny)return;
  if(edge&A)start(stage);else if(edge&B)phase=Shelf;
  return;
 default:break;
 }
 if(!tiny&&(edge&Menu)){phase=Pause;return;}
 if(tiny&&!hostDeadline&&frame>=Deadline){phase=Time;return;}
 ++frame;++roomFrame;run(input,edge);
}
int pa_read(int k){
 const auto& s=room();
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return selection;case 3:return open;
 case 4:return int(x*100);case 5:return int(y*100);case 6:return int(vx*1000);case 7:return int(vy*1000);
 case 8:return grounded?1:0;case 9:return frame;case 10:return roomFrame;case 11:return cooldown;
 case 12:return transfers;case 13:return collected;case 14:return jumps;case 15:return qualified;case 16:return lastKind;
 case 17:return int(transferBefore*1000);case 18:return int(transferAfter*1000);case 19:return int(transferX*1000);case 20:return resetCount;
 case 21:return s.inX;case 22:return s.inY;case 23:return s.outX;case 24:return s.outY;case 25:return s.invert;
 case 26:return s.chipX;case 27:return s.chipY;case 28:return s.doorX;case 29:return s.doorY;case 30:return s.startEnd;
 case 31:return s.startFloor;case 32:return s.endStart;case 33:return s.endFloor;case 34:return s.feature;
 case 35:return tiny?1:0;
 default:return 0;
 }
}
}
