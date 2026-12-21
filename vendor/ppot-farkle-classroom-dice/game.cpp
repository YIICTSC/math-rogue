// Original Learning Rogue course, circuits, scoring challenge and state machine.
// See source notice for the separately adapted face-table function.
extern "C" int dk_score(unsigned,int);
namespace {
constexpr unsigned hand(int a,int b,int c,int d,int e,int f){return a|(b<<4)|(c<<8)|(d<<12)|(e<<16)|(f<<20);}
constexpr unsigned trials[2]={hand(1,4,5,2,5,6),hand(2,3,3,3,6,1)};
constexpr unsigned setups[6][3]={
 {hand(1,4,5,2,5,6),hand(2,3,3,3,6,1),hand(1,5,4,4,6,2)},
 {hand(2,4,2,6,2,6),hand(5,1,5,1,3,3),hand(4,3,1,4,2,4)},
 {hand(1,5,3,2,6,4),hand(2,1,6,2,1,4),hand(6,3,5,6,6,1)},
 {hand(4,4,4,1,2,4),hand(1,2,2,1,6,4),hand(5,3,4,3,3,4)},
 {hand(3,1,3,4,1,4),hand(5,5,2,5,6,5),hand(1,6,3,6,6,2)},
 {hand(1,1,2,1,1,4),hand(2,3,4,5,1,6),hand(3,6,6,6,1,6)}
};
constexpr int targets[6]={550,1100,1900,1350,1900,3400}, TICKS=1080, MINIMUM=100;
enum Phase{Rolling,Picking,Banked,Blank,Complete,Unfinished};
int level,brief,goal,round,turns,cursor,phase,elapsed,beat,sticky,preview,total,commitValue,qualify,event,eventId,hot;
unsigned showing,held,reserved,upcoming; unsigned rng;
unsigned selected(){unsigned p=0;for(int i=0;i<6;++i)if(held&(1u<<i))p|=showing&(15u<<(i*4));return p;}
unsigned following(unsigned m){
 unsigned p=0;for(int i=0;i<6;++i)if(m&(1u<<i)){rng=rng*1664525u+1013904223u;p|=((rng>>12)%6+1)<<(i*4);}
 return p;
}
void cue(int code){event=code;++eventId;}
void startRoll(unsigned p){upcoming=p;phase=Rolling;beat=0;}
void startTurn(){
  sticky=preview=0;showing=held=reserved=0;cursor=0;hot=0;
  startRoll(brief?trials[round]:setups[level][round]);cue(1);
}
void finishTurn(){
  ++round;cursor=0;
  if(round==turns){phase=total>=goal?Complete:Unfinished;cue(phase==Complete?5:6);}
  else startTurn();
}
bool canCommit(){return (held==0||preview>0)&&sticky+preview>=MINIMUM;}
bool direction(int input){
 const bool roll=preview>0,bank=canCommit();
 if(input&1){
   if(cursor==7&&roll)cursor=6;
   else if(cursor==7)cursor=5;
   else if(cursor>0)--cursor;else return false;
 }else if(input&2){
   if(cursor<5)++cursor;
   else if(cursor==5&&roll)cursor=6;
   else if(cursor==5&&bank)cursor=7;
   else if(cursor==6&&bank)cursor=7;
   else return false;
 }else if(input&4){
   if(cursor>=3&&cursor<=5)cursor-=3;
   else if(cursor==6)cursor=3;
   else if(cursor==7)cursor=5;
   else return false;
 }else if(input&8){
   if(cursor<3)cursor+=3;
   else if(cursor<6&&((cursor==5&&bank)||(!roll&&bank)))cursor=7;
   else if(cursor<6&&roll)cursor=6;
   else return false;
 }else return false;
 return true;
}
}
static bool untimedTrial;
extern "C" void dk_begin(int stage,int trial){
 level=(stage>=0&&stage<6)?stage:0;brief=trial!=0;untimedTrial=trial==2;goal=brief?450:targets[level];turns=brief?2:3;
 round=elapsed=total=commitValue=qualify=event=eventId=0;rng=0xab91391u+unsigned(level)*9001u+unsigned(brief)*73u;
 startTurn();
}
extern "C" void dk_tick(int edge){
 if(phase>=Complete)return;
 ++elapsed;
 if(brief&&!untimedTrial&&elapsed>=TICKS){phase=Unfinished;cue(6);return;}
 if(phase==Rolling){
  if(++beat<15)return;
  showing=upcoming;cursor=0;while(cursor<5&&!(showing&(15u<<(cursor*4))))++cursor;
  if(dk_score(showing,0)==0){sticky=0;phase=Blank;commitValue=0;beat=0;cue(6);}
  else {phase=Picking;cue(2);}
  return;
 }
 if(phase==Banked||phase==Blank){
  if(++beat>=30||((edge&16)&&beat>=9))finishTurn();
  return;
 }
 if(direction(edge))return;
 if(!(edge&16))return;
 if(cursor<6){
  if(!(showing&(15u<<(cursor*4))))return;
  held^=1u<<cursor;preview=dk_score(selected(),1);cue(preview?3:2);return;
 }
 if(cursor==6&&preview>0){
  unsigned mask=(~(reserved|held))&63;hot=mask==0;
  if(hot){mask=63;reserved=0;}else reserved|=held;
  const unsigned limited=following(mask);sticky+=preview;held=0;preview=0;qualify=1;showing=0;startRoll(limited);cue(hot?7:1);
 }else if(cursor==7&&canCommit()){
  commitValue=sticky+preview;total+=commitValue;sticky=preview=0;qualify=1;phase=Banked;beat=0;cue(4);
 }
}
extern "C" int dk_get(int id){
 switch(id){
  case 0:return phase; case 1:return brief; case 2:return level; case 3:return round; case 4:return turns;
  case 5:return cursor;case 6:return int(showing);case 7:return int(held);case 8:return int(reserved);case 9:return preview;
  case 10:return sticky;case 11:return total;case 12:return goal;case 13:return elapsed;case 14:return brief&&!untimedTrial?TICKS:0;
  case 15:return qualify;case 16:return event;case 17:return eventId;case 18:return commitValue;case 19:return hot;
  case 20:return beat;case 21:return canCommit();case 22:return int(upcoming);default:return 0;
 }
}
