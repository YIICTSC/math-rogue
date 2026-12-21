// Original harbor/collection game. The single MIT rule snippet is attributed in COPYING.txt.
namespace {
enum { Title, Dock, Aim, Cast, Reel, Caught, Escaped, Journal, Timeout };
enum { L=1, R=2, U=4, D=8, A=16, B=32 };
constexpr int WIDTH=128, A_BUTTON=A, Waters=5, PerWater=3, Limit=22*60;
int phase, water, available, caughtMask, depth, lane, fish, pull, level, length;
int castFrame, biteAt, reelFrame, elapsed, lastInput, serial, journal, active, edgeA;
bool isTrial;
unsigned int seed, castCount;
struct ArduboyStub { bool justPressed(int b) const { return b==A && edgeA; } };
constexpr ArduboyStub arduboy{};
struct CurrentFish { int pull; } currentFish;
struct Sfx { static void menuTick() {} };
struct State { struct Profile { bool hasProPole; }; static Profile gameState; };
State::Profile State::gameState{};
constexpr int min(int a,int b){return a<b?a:b;}
constexpr int max(int a,int b){return a>b?a:b;}
constexpr int clamp(int v,int a,int b){return max(a,min(b,v));}
using uint8_t=unsigned char;
unsigned int mix(unsigned int n){n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;return n^(n>>16);}
int reelLevel;
void meter(int frame){
#include "reel-rule.inc"
}
void cast(){
 if(!depth){phase=Dock;return;}
 phase=Cast; castFrame=0;
 ++castCount;
 const auto variation=mix(seed ^ (castCount*2413u+static_cast<unsigned>(water*819+depth*31+lane*7)));
 biteAt=isTrial?38:45+static_cast<int>(variation%27u)+depth*3;
 fish=(isTrial?0:water*PerWater+lane);
 static constexpr int pulls[15]={7,9,11,8,10,12,9,13,14,11,15,17,13,17,20};
 pull=pulls[fish];
 length=10+fish*2+static_cast<int>(variation%11u)+(depth-1)*3;
}
}
extern "C" {
static bool untimedTrial;
void tackle_reset(int unlocked,int collection,int trial,unsigned int entropy){
 isTrial=trial!=0;untimedTrial=trial==2; phase=isTrial?Dock:Title; water=0; available=isTrial?1:clamp(unlocked,1,Waters);
 caughtMask=isTrial?0:collection&32767; depth=1;lane=0;fish=-1;pull=length=0;
 reelLevel=level=castFrame=biteAt=reelFrame=elapsed=lastInput=serial=journal=active=edgeA=0;
 seed=entropy; castCount=0;
}
void tackle_release(){
 lastInput=0; if(phase==Aim)phase=Dock;
}
void tackle_tick(int input){
 input&=63; const int edge=input&~lastInput;lastInput=input;
 if(isTrial && phase!=Caught && phase!=Escaped && phase!=Timeout && ++elapsed>=Limit && !untimedTrial){phase=Timeout;return;}
 switch(phase){
  case Title: if(edge&(A|B))phase=Dock; break;
  case Dock:
   if(!isTrial){if(edge&L)water=(water+available-1)%available;else if(edge&R)water=(water+1)%available;}
   if(edge&A){phase=Aim;depth=1;lane=0;}
   else if((edge&B)&&!isTrial){phase=Journal;journal=water*PerWater;}
   break;
  case Aim:
   if(!(input&A)){cast();break;}
   if(edge&L)depth=max(0,depth-1);
   else if(edge&R)depth=min(4,depth+1);
   if(!isTrial){if(edge&U)lane=max(0,lane-1);else if(edge&D)lane=min(2,lane+1);}
   break;
  case Cast:
   if(edge&B){phase=Dock;break;}
   if(++castFrame>=biteAt){
    reelFrame=0;phase=Reel;reelLevel=WIDTH/2;level=reelLevel;
    currentFish.pull=pull;State::gameState.hasProPole=!isTrial&&water>=2;
   }
   break;
  case Reel:
   ++reelFrame;edgeA=(edge&A)?1:0;
   if(edgeA)active=1;
   meter(reelFrame%60);level=reelLevel;
   if(reelLevel<=0)phase=Escaped;
   else if(reelLevel>=WIDTH-2){
    phase=Caught;serial++;
    caughtMask|=(1<<fish);
    if(!isTrial)available=min(Waters,max(available,water+2));
   }
   break;
  case Caught:case Escaped:
   if(isTrial)break;
   if(edge&A){phase=Dock;fish=-1;level=0;}
   else if(edge&B){phase=Journal;journal=fish>=0?fish:water*PerWater;}
   break;
  case Journal:
   if(edge&(A|B))phase=Dock;
   else if(edge&L)journal=(journal+14)%15;
   else if(edge&R)journal=(journal+1)%15;
   else if(edge&U)journal=(journal+12)%15;
   else if(edge&D)journal=(journal+3)%15;
   break;
 }
}
int tackle_read(int key){
 switch(key){
  case 0:return phase; case 1:return water; case 2:return available; case 3:return caughtMask; 
  case 4:return depth; case 5:return lane; case 6:return fish; case 7:return pull; case 8:return level;
  case 9:return length; case 10:return castFrame; case 11:return reelFrame; case 12:return elapsed;
  case 13:return serial; case 14:return journal; case 15:return active; case 16:return isTrial; default:return 0;
 }
}
// Retain the release build's exact gauge path for independent parity testing.
int tackle_probe(int in,int power,int frame,int hit,int pro){
 const int old=reelLevel, oldPull=currentFish.pull, oldEdge=edgeA;const bool oldPole=State::gameState.hasProPole;
 reelLevel=in;currentFish.pull=power;edgeA=hit;State::gameState.hasProPole=pro!=0;
 meter(frame);const int result=reelLevel;
 reelLevel=old;currentFish.pull=oldPull;edgeA=oldEdge;State::gameState.hasProPole=oldPole;
 return result;
}
}
