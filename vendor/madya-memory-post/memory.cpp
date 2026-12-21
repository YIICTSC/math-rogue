// Learning Rogue's original memory route implementation.
// See public/arcade/starlight-memory-post/SOURCE.txt for the scoped MIT reference.
namespace {
constexpr int W=9, H=4, COURSE_COUNT=10, TRIAL_COUNT=2, SHORT_TICKS=810, SHORT_ERRORS=4;
enum Mode { Preview, Recall, Delivered, Won, Time, MissLimit };
enum Sound { NoSound, Fold, Step, Slip, Replay, Stamp, Complete, Failure };
struct SourceCourse { int x,y,peek; const char* route; };
constexpr SourceCourse COURSES[]{
#include "routes.inc"
};
static_assert(sizeof(COURSES)/sizeof(COURSES[0])==COURSE_COUNT+TRIAL_COUNT);
struct State { int untimed,mode,stage,trial,clock,phaseClock,preview,cursor,length,furthest,deliveries,misses,replays,steps,score,serial,sound,wrongX,wrongY,flash; };
State g{};
int pathX[24]{},pathY[24]{};
void cue(int s){g.sound=s;++g.serial;}
void startStage(){
 const auto& stage=COURSES[g.trial?g.stage:TRIAL_COUNT+g.stage];
 pathX[0]=stage.x;pathY[0]=stage.y;g.cursor=0;g.length=0;g.furthest=0;
 g.wrongX=g.wrongY=-1;g.flash=0;
 for(int j=0;stage.route[j];++j){
  const char c=stage.route[j];
  pathX[j+1]=pathX[j]+(c=='R')-(c=='L');pathY[j+1]=pathY[j]+(c=='D')-(c=='U');
  ++g.length;
 }
 g.phaseClock=0;g.preview=stage.peek;g.mode=Preview;
}
void arrive(){
 ++g.deliveries;
 const int value=150-g.steps*2-g.misses*15-g.replays*9;
 g.score+=value>15?value:15;
 g.phaseClock=0;g.mode=g.trial&&g.stage+1==TRIAL_COUNT?Won:Delivered;
 cue(g.mode==Won?Complete:Stamp);
}
}
static_assert(W*H>24);
// inputs are discrete newly pressed directions only: 1=L, 2=R, 4=U, 8=D, 32=B.
extern "C" void sm_start(int stage,int trial){
 g=State{};g.trial=trial!=0;g.untimed=trial==2;
 g.stage=g.trial?0:(stage<0?0:stage>=COURSE_COUNT?COURSE_COUNT-1:stage);
 startStage();
}
extern "C" void sm_tick(int key){
 if(g.mode>=Won||(g.mode==Delivered&&!g.trial))return;
 // A true delivery only counts if it occurred before the trial deadline.
 ++g.clock;++g.phaseClock;if(g.flash>0)--g.flash;
 if(g.trial&&!g.untimed&&g.clock>=SHORT_TICKS){g.mode=Time;cue(Failure);return;}
 if(g.mode==Delivered){
  if(g.phaseClock>=39){++g.stage;startStage();}
  return;
 }
 if(g.mode==Preview){
  if(g.phaseClock>=g.preview){g.mode=Recall;g.phaseClock=0;cue(Fold);}
  return;
 }
 if(key==32){
  ++g.replays;startStage();cue(Replay);return;
 }
 const int x=pathX[g.cursor]+(key==2)-(key==1),y=pathY[g.cursor]+(key==8)-(key==4);
 if((key!=1&&key!=2&&key!=4&&key!=8)||x<0||x>=W||y<0||y>=H)return;
 const int next=g.cursor+1,prev=g.cursor-1;
 if(next<=g.length&&pathX[next]==x&&pathY[next]==y){
  g.cursor=next;if(g.furthest<next)g.furthest=next;++g.steps;cue(Step);
  if(next==g.length)arrive();
 } else if(prev>=0&&pathX[prev]==x&&pathY[prev]==y){
  g.cursor=prev;++g.steps;cue(Step);
 } else {
  ++g.misses;g.cursor=0;g.furthest=0;g.flash=27;g.wrongX=x;g.wrongY=y;cue(Slip);
  if(g.trial&&g.misses>=SHORT_ERRORS){g.mode=MissLimit;cue(Failure);}
 }
}
extern "C" int sm_get(int n){
 switch(n){
 case 0:return g.mode;case 1:return g.stage;case 2:return g.clock;case 3:return g.phaseClock;case 4:return g.preview;
 case 5:return pathX[g.cursor];case 6:return pathY[g.cursor];case 7:return g.cursor;case 8:return g.length;case 9:return g.furthest;
 case 10:return g.deliveries;case 11:return g.misses;case 12:return g.replays;case 13:return g.steps;case 14:return g.score;
 case 15:return g.serial;case 16:return g.sound;case 17:return g.wrongX;case 18:return g.wrongY;case 19:return g.flash;
 case 20:return g.trial&&!g.untimed?SHORT_TICKS-g.clock:0;default:return -1;
 }
}
extern "C" int sm_route(int i){
 return i>=0&&i<=g.length? pathY[i]*W+pathX[i]:-1;
}
