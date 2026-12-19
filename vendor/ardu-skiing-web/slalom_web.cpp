// Own platform adapter and finite snowcourses. Gameplay gates, points and steer are byte-exact reference.
static constexpr int LEFT_BUTTON=1,RIGHT_BUTTON=2;
static constexpr int c=56,veld=300;
static int buttons,x,x_old,z,xP,verschil,val,score2,score;
struct Controls{static bool pressed(int n){return (buttons&n)!=0;}};
static Controls arduboy;
#include "../ardu-skiing/gate-score.inc"
#include "../ardu-skiing/steer.inc"
static void measure(){
#include "../ardu-skiing/gate-clearance.inc"
}
#include "slopes.inc"
static constexpr int courses=sizeof(stops)/sizeof(stops[0]),runTicks=4800;
static int stage,trial,phase,frames,passes,attempts,turn,latestOutcome,previousPole,holdResult;
static void begin(int next,bool practice){
 stage=next;trial=practice;phase=frames=passes=attempts=turn=latestOutcome=holdResult=previousPole=buttons=0;
 z=18;x=x_old=veld/2;xP=stops[stage][0];val=score=score2=verschil=0;
}
static void advance(int input){
 if(phase)return;
 buttons=input&3;
 invoer();
 turn=x>x_old?1:x<x_old?-1:0;
 if(holdResult>0)--holdResult;
 if(z==63){
   // This call is deliberately before the next z increment, as in the Arduino firmware loop.
   bereken_score();
   latestOutcome=score2==7?1:-1;
   previousPole=val;
   ++attempts;if(latestOutcome>0)++passes;
   holdResult=13;
 }
 ++z;
 if(z>63){z=18;val=0;xP=stops[stage][attempts%12];}
 verschil=xP-x;
 measure();
 x_old=x;
 ++frames;
 if((trial&&attempts>=3)||(!trial&&frames>=runTicks))phase=1;
}
#if defined(__wasm__)
 #define API(n) extern "C" __attribute__((export_name(#n))) int n
#else
 #define API(n) extern "C" int n
#endif
API(sk_start)(int course,int oneScene){if(course<0||course>=courses)return 0;begin(course,oneScene!=0);return 1;}
API(sk_step)(int input){advance(input);return phase;}
API(sk_gate)(int id,int index){return id<0||id>=courses||index<0||index>=12?-1:stops[id][index];}
API(sk_get)(int i){
 switch(i){
  case 0:return stage;case 1:return trial;case 2:return phase;case 3:return frames;case 4:return x;case 5:return xP;case 6:return z;
  case 7:return score;case 8:return score2;case 9:return passes;case 10:return attempts;case 11:return turn;
  case 12:return val;case 13:return holdResult?latestOutcome:0;case 14:return holdResult?previousPole:0;
  case 15:return courses;case 16:return runTicks;default:return -1;
 }
}
