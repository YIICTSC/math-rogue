// Independently authored kana riddles, tray, two-clue economy and progress.
// Only the abstract reject-duplicates and letter-match ideas from the cited MIT sketch inspire this engine.
#include "word.hpp"
struct Riddle{int n,cap;int choice[6];};
static constexpr Riddle rooms[]={
 {4,5,{9,11,2,11}},
 {4,5,{7,11,8,10}},
 {3,5,{11,0,3}},
 {6,6,{5,9,6,11,2,8}},
 {5,6,{10,11,2,1,4}},
 {5,6,{8,11,10,1,4}},
 {6,6,{6,10,9,7,11,2}},
 {4,6,{4,5,7,9}},
 {4,4,{9,11,1,9}},
};
struct State{unsigned chosen,revealed;int stage,trial,phase,x,y,tickets,left,hint,wrong,correct,note,serial,time,best,signal,direction,delay;};
static State s;
static const Riddle& card(){return rooms[s.trial?8:s.stage];}
static void tell(int note){s.note=note;++s.serial;}
static int all(){return (1<<card().n)-1;}
extern "C" void word_begin(int stage,int trial){
 auto* raw=reinterpret_cast<volatile unsigned char*>(&s);for(unsigned i=0;i<sizeof(State);++i)raw[i]=0;
 s.stage=stage<0?0:stage>7?7:stage;s.trial=!!trial;s.tickets=card().cap;s.left=trial==1?720:0;
}
extern "C" int word_tick(int held,int edge){
 if(s.phase)return s.phase;
 ++s.time;
 if(s.left>0&&--s.left==0)return s.phase=3;
 if(edge&32){
  if(!s.hint&&s.tickets>1){s.hint=1;--s.tickets;s.signal=4;tell(4);}
  else{s.signal=5;tell(3);}
  return 0;
 }
 if((edge&16)&&!(held&32)){
  const int guess=s.y*4+s.x;
  const unsigned bit=1u<<guess;
  if(s.chosen&bit){s.signal=3;tell(3);return 0;}
  s.chosen|=bit;
  unsigned hit=0;
  for(int i=0;i<card().n;++i)if(card().choice[i]==guess)hit|=1u<<i;
  if(hit){
   s.revealed|=hit;++s.correct;s.signal=1;tell(1);
   if(s.revealed==unsigned(all())){s.best=80+30*card().n+20*s.tickets+(s.hint?0:25);tell(5);return s.phase=1;}
  }else{
   ++s.wrong;--s.tickets;s.signal=2;tell(2);
   if(!s.tickets){tell(6);return s.phase=2;}
  }
 }
 int k=(held&16)?0:held&15;
 k=(k&1)?1:(k&2)?2:(k&4)?4:(k&8)?8:0;
 if(!k){s.direction=0;s.delay=0;return 0;}
 if(s.direction!=k){s.direction=k;s.delay=0;}
 if(s.delay<=0){
  if(k==1&&s.x>0)--s.x;if(k==2&&s.x<3)++s.x;
  if(k==4&&s.y>0)--s.y;if(k==8&&s.y<2)++s.y;
  s.delay=7;
 }
 --s.delay;
 return 0;
}
extern "C" int word_get(int i){
 switch(i){
 case 0:return s.phase;case 1:return s.trial;case 2:return s.stage;case 3:return s.x;case 4:return s.y;
 case 5:return s.revealed;case 6:return s.chosen;case 7:return s.tickets;case 8:return s.left;case 9:return s.hint;
 case 10:return s.wrong;case 11:return s.correct;case 12:return s.note;case 13:return s.serial;case 14:return s.time;
 case 15:return card().n;case 16:return s.signal;case 17:return s.best;case 18:return s.y*4+s.x;case 19:return card().cap;
 default:return -1;
 }
}
