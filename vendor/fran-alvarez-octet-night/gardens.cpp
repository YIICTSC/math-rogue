// Original 8 × 5 garden campaign. Only Cycle.h below is upstream.
using uint8_t=unsigned char;
#define CYCLE_TIME 15
#include "Cycle.h"
namespace {
enum { Title,Shelf,Play,Pause,Clear,End,Time };
enum { L=1,R=2,U=4,D=8,A=16,B=32 };
constexpr int Width=8, Height=5, Cells=Width*Height, Stages=8, Trial=Stages, Deadline=22*60, Ripe=5;
constexpr char maps[Stages+1][Cells+1]={
 "#########@s..mD##..#...##.m..s.#########",
 "#########@...=D##.##.#.##s..m.s#########",
 "#########@s:#mD##.##...##.m..s.#########",
 "#########@m:#.D##.s..#.##..=sm.#########",
 "#########@.s:.D##.#.#..##m..m.s#########",
 "#########@.s#mD##.#=...##m..:.s#########",
 "#########@.:s.D##.#=#..##m.s.m.#########",
 "#########@s#:mD##.m=...##s.:.m.#########",
 "#########@s..mD##..s.m.##......#########"
};
Cycle wave{};
int phase,segment,stage,unlocked,x,y,facing,inputLast,moveHeld,motionClock,seeds,sun,moon,delivered,species;
int elapsed,serial,acted,lastAction,selected;
bool shortGame,hostDeadline;
uint8_t beds[Cells];
constexpr int min(int a,int b){return a<b?a:b;}
constexpr int max(int a,int b){return a>b?a:b;}
constexpr int clamp(int n,int lo,int hi){return min(hi,max(lo,n));}
int goal(){return shortGame?2:2+stage/3;}
bool isNight(){return segment>=4;}
int where(){return y*Width+x;}
char tile(int index){return maps[shortGame?Trial:stage][index];}
void enter(int requested){
 stage=clamp(requested,0,Stages-1);
 selected=stage;
 phase=Play;wave.init();segment=0;
 for(int i=0;i<Cells;i++){beds[i]=0;if(tile(i)=='@'){x=i%Width;y=i/Width;}}
 seeds=goal()+2;sun=moon=delivered=species=elapsed=moveHeld=motionClock=lastAction=0;
 facing=R;
}
void move(int dir){
 const int nx=x+(dir==R)-(dir==L),ny=y+(dir==D)-(dir==U);facing=dir;
 if(nx<0||nx>=Width||ny<0||ny>=Height)return;
 const char what=tile(ny*Width+nx);
 if(what=='#'||(what=='='&&isNight())||(what==':'&&!isNight()))return;
 x=nx;y=ny;
}
void usePlot(){
 const int i=where();const char what=tile(i);
 if(what=='s'||what=='m'){
  if(!beds[i]&&seeds>0){--seeds;beds[i]=1;lastAction=1;acted=1;}
  else if(beds[i]>=Ripe){beds[i]=0;if(what=='s')++sun;else ++moon;lastAction=2;acted=1;}
 }else if(what=='D'){
  if(sun||moon){
   const int total=sun+moon;
   delivered+=total;species|=(sun?1:0)|(moon?2:0);seeds+=total;sun=moon=0;lastAction=3;
   if(delivered>=goal()&&species==3){
    phase=Clear;++serial;
    if(!shortGame)unlocked=max(unlocked,min(Stages,stage+2));
   }
  }else if(seeds==0){
   // Accessible recovery for a player who spent their last seed.
   seeds=1;lastAction=4;
  }
 }
}
}
extern "C" {
void oct_reset(int openCount,int isTrial,int hostTiming){
 shortGame=isTrial!=0;hostDeadline=hostTiming!=0;
 unlocked=shortGame?1:clamp(openCount,1,Stages);
 serial=acted=inputLast=0;
 enter(0);
 if(!shortGame)phase=Title;
}
void oct_release(){inputLast=moveHeld=motionClock=0;}
void oct_tick(int mask){
 mask&=63;const int edge=mask&~inputLast;inputLast=mask;
 switch(phase){
  case Title:
   if(edge&(A|B))phase=Shelf;
   return;
  case Shelf:
   if(edge&L)selected=(selected+unlocked-1)%unlocked;
   else if(edge&R)selected=(selected+1)%unlocked;
   else if(edge&A)enter(selected);
   else if(edge&B)phase=Title;
   return;
  case Pause:if(edge&A)phase=Play;return;
  case Clear:
   if(shortGame)return;
   if(edge&A){if(stage==Stages-1)phase=End;else enter(stage+1);}
   else if(edge&B)phase=Shelf;
   return;
  case End:if(edge&(A|B))phase=Shelf;return;
  case Time:return;
 }
 if(edge&A){phase=Pause;return;}
 ++elapsed;
 if(shortGame&&!hostDeadline&&elapsed>=Deadline){phase=Time;return;}
 // This is the original counter and half-cycle clock, reused as a rhythm for the new garden.
 wave.tick();
 if(wave.cycle==CYCLE_TIME){
  segment=(segment+1)%8;
  for(int i=0;i<Cells;i++)if(beds[i]>0&&beds[i]<Ripe){
   const char earth=tile(i);
   if((earth=='s'&&!isNight())||(earth=='m'&&isNight()))++beds[i];
  }
 }
 int dir=(mask&R)&&!(mask&L)?R:(mask&L)&&!(mask&R)?L:(mask&D)&&!(mask&U)?D:(mask&U)&&!(mask&D)?U:0;
 if(dir){
  if(dir!=moveHeld||motionClock<=0){move(dir);motionClock=8;}
  --motionClock;
 }else motionClock=0;
 moveHeld=dir;
 if(edge&B)usePlot();
}
int oct_read(int key){
 switch(key){
 case 0:return phase;case 1:return stage;case 2:return unlocked;case 3:return x;case 4:return y;
 case 5:return seeds;case 6:return sun;case 7:return moon;case 8:return delivered;case 9:return species;
 case 10:return wave.cycle;case 11:return wave.halfCycleCheck();case 12:return segment;case 13:return goal();
 case 14:return elapsed;case 15:return serial;case 16:return acted;case 17:return lastAction;case 18:return selected;
 case 19:return shortGame;case 20:return facing;
 }
 if(key>=32&&key<32+Cells)return tile(key-32);
 if(key>=80&&key<80+Cells)return beds[key-80];
 return 0;
}
}
