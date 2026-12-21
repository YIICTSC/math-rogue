// Sunbeam Sums, independent Learning Rogue game. See COPYING and UPSTREAM.
// Only the correctness/state concepts in Calculate informed this code.
namespace {
using U = unsigned int;
static_assert(sizeof(U)==4, "32-bit gameplay word");
constexpr int stages=8, options=5, recharge=135, fullCap=900, shortCap=570, feedbackTicks=18;
constexpr int stageOps[stages]={0,1,2,3,4,5,6,7};
constexpr int stageGoals[stages]={4,4,5,5,6,6,7,8};
constexpr int stageStart[stages]={660,660,690,690,720,750,780,810};
struct Game {
 U rng;
 int untimed,phase,ticks,stage,shortMode,left,max,correct,wrong,goal,
   term_a,term_b,op,answer,choice,key,answers[options],feedback,waiting,
   questions,eventSerial,eventKind,gain,score;
};
Game g;
int clamp(int v,int lo,int hi){return v<lo?lo:(v>hi?hi:v);}
U rand32(){
 U x=g.rng;
 x ^= x<<13; x ^= x>>17; x ^= x<<5;
 g.rng=x;
 return x;
}
int pick(int n){return static_cast<int>(rand32()%static_cast<U>(n));}
void makeQuestion(){
 ++g.questions;
 const int band=g.shortMode?0:stageOps[g.stage];
 int op=band;
 if(band==4||band==7)op=pick(4);
 if(band==5)op=pick(2);
 if(band==6)op=2+pick(2);
 const bool advanced=band>=5;
 int a=0,b=0;
 if(op==0){
   a=advanced?14+pick(53):1+pick(8);
   b=advanced?7+pick(26):1+pick(8);
   g.answer=a+b;
 }else if(op==1){
   a=advanced?22+pick(58):3+pick(7);
   b=1+pick(a);
   g.answer=a-b;
 }else if(op==2){
   a=advanced?4+pick(9):2+pick(5);
   b=advanced?4+pick(9):2+pick(5);
   g.answer=a*b;
 }else{
   b=advanced?3+pick(10):2+pick(6);
   g.answer=advanced?3+pick(10):2+pick(6);
   a=b*g.answer;
 }
 g.term_a=a;g.term_b=b;g.op=op;
 g.key=pick(options);
 // New nearby-distances wheel; each value is distinct and nonnegative for young readers.
 int pool[17];int len=0;
 for(int delta=-8;delta<=8;++delta){
   const int v=g.answer+delta;
   if(delta&&v>=0)pool[len++]=v;
 }
 for(int i=0;i<options;++i){
   if(i==g.key){g.answers[i]=g.answer;continue;}
   const int j=pick(len);
   g.answers[i]=pool[j];
   pool[j]=pool[--len];
 }
 g.choice=0;g.feedback=0;g.waiting=0;
}
void sound(int n){g.eventKind=n;++g.eventSerial;}
}
extern "C" int sun_begin(int stage,int trial,U seed){
 g.rng=seed?seed:0xa026b39du;
 g.phase=0;g.ticks=0;g.stage=clamp(stage,0,stages-1);g.shortMode=trial!=0;g.untimed=trial==2;
 g.max=g.shortMode?shortCap:fullCap;
 g.left=g.shortMode?shortCap:stageStart[g.stage];
 g.correct=0;g.wrong=0;g.goal=g.shortMode?3:stageGoals[g.stage];
 g.questions=0;g.eventSerial=0;g.eventKind=0;g.gain=0;g.score=0;
 makeQuestion();return g.left;
}
extern "C" int sun_tick(int fresh){
 if(g.phase)return g.phase;
 ++g.ticks;
 if(g.waiting){
   if(--g.waiting==0)makeQuestion();
 }else{
   if((fresh&1)&&!(fresh&2))g.choice=(g.choice+options-1)%options;
   if((fresh&2)&&!(fresh&1))g.choice=(g.choice+1)%options;
   // Do not accept simultaneous directional movement and confirmation.
   if((fresh&16)&&!(fresh&15)){
     if(g.choice==g.key){
       ++g.correct;g.score+=100;
       const int before=g.left;
       g.left=clamp(g.left+recharge,0,g.max);g.gain=g.left-before;
       g.feedback=1;sound(1);
       if(g.correct==g.goal){g.phase=1;sound(3);return g.phase;}
     }else{
       ++g.wrong;g.gain=0;g.feedback=-1;sound(2);
     }
     g.waiting=feedbackTicks;
   }
 }
 if(!g.untimed&&--g.left<=0){g.left=0;g.phase=2;sound(4);}
 return g.phase;
}
extern "C" int sun_get(int f){
 switch(f){
 case 0:return g.phase;case 1:return g.ticks;case 2:return g.left;case 3:return g.max;
 case 4:return g.correct;case 5:return g.wrong;case 6:return g.goal;case 7:return g.term_a;
 case 8:return g.term_b;case 9:return g.op;case 10:return g.choice;case 11:return g.feedback;
 case 12:return g.questions;case 13:return g.eventSerial;case 14:return g.eventKind;
 case 15:return g.gain;case 16:return g.score;case 17:return g.stage;case 18:return g.shortMode;
 }
 return -1;
}
extern "C" int sun_answer_slot(int k){return k>=0&&k<options?g.answers[k]:-1;}
