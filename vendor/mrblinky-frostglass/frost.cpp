// New two-crate museum puzzle. Only the CC0-scoped slide-until-obstacle and controlled-token switch concepts
// from Mr.Blinky's Arduboy source inform this new implementation. All boards, traps, timers and scores are new.
#include "frost.hpp"
struct Course { const char* map; int a,b,goalA,goalB,budget; };
static constexpr Course boards[]={
  {"+.#..#...##.........#...BA.+....#......#...+.#..",14,21,25,24,13},
  {".##.#.#.+.+.....#A......#.........+...+B..#.##..",9,18,17,39,14},
  {"B..#A..+#+.......+.#.#.......#.....#.#.....#.+..",41,47,4,0,15},
  {"+....#+...#.........###...##....#.AB+..#........",12,9,34,35,17},
  {"+#......#..AB..#...#..........#.#......++..+...#",7,18,11,12,17},
  {"...#.......#.#.....#.++...##....+.##.....BA..#..",18,39,42,41,16},
  {"..+.#B...#....#..#..#......#A..#.#.....+.+......",10,8,28,5,17},
  {"......###.+........#..B...##....#.A....#+#.....#",3,20,34,22,19},
  {"....BA..............+............#.##..#...#..#.",18,28,5,4,12},
};
static_assert(sizeof(boards)/sizeof(*boards)==9);
struct State { int stage,trial,ticks,phase,a,b,focus,toward,step,dest,wait,old,oldFocus,undo,used,verified,serial,sound,why,stop,score; };
static State s;
static const Course& board(){return boards[s.trial?8:s.stage];}
static int docks(){return (s.a==board().goalA?1:0)|(s.b==board().goalB?2:0);}
static int& current(){return s.focus?s.b:s.a;}
static int other(){return s.focus?s.a:s.b;}
static void signal(int voice){s.sound=voice;++s.serial;}
static void settle(){
 s.toward=0;s.step=0;s.wait=0;
 const int good=(docks()&(s.focus?2:1))!=0;
 if(good){s.verified=1;s.why=3;signal(3);}
 else{s.why=s.stop;signal(s.stop==2?2:1);}
 if(docks()==3){
  s.score=300+12*(board().budget-s.used)+(s.trial?s.ticks/10:0);s.phase=1;signal(4);
 }else if(s.used>=board().budget){s.phase=2;s.why=6;signal(5);}
}
extern "C" void frost_begin(int stage,int trial){
 auto* bytes=reinterpret_cast<volatile unsigned char*>(&s);
 for(unsigned i=0;i<sizeof(State);++i)bytes[i]=0;
 s.trial=!!trial;s.stage=stage<0?0:stage>7?7:stage;s.a=board().a;s.b=board().b;s.ticks=trial==1?660:0;
 s.old=-1;s.dest=-1;
}
extern "C" int frost_tick(int e){
 if(s.phase)return s.phase;
 if(s.ticks>0&&--s.ticks==0){if(s.toward)current()=s.old;s.toward=0;s.step=0;s.wait=0;s.phase=3;s.why=7;signal(5);return 3;}
 if(s.toward){
  if(++s.wait>=4){s.wait=0;current()+=s.step;
   if(current()==s.dest)settle();
  }
  return s.phase;
 }
 if(e&32){s.focus^=1;s.why=4;signal(6);return 0;}
 if(e&16){
   if(s.undo){s.focus=s.oldFocus;current()=s.old;s.undo=0;s.why=5;signal(2);}
   return 0;
 }
 const int d=e&1?1:e&2?2:e&4?3:e&8?4:0;
 if(!d)return 0;
 int q=current(),cause=0,step=d==1?-1:d==2?1:d==3?-8:8;
 for(;;){
  const int n=q+step;
  if(n<0||n>=48||(d==1&&q%8==0)||(d==2&&q%8==7)||board().map[n]=='#'){cause=0;break;}
  if(n==other()){cause=1;break;}
  q=n;
  if(board().map[q]=='+'){cause=2;break;}
 }
 if(q==current()){s.why=8;signal(1);return 0;}
 s.old=current();s.oldFocus=s.focus;s.undo=1;s.dest=q;s.stop=cause;s.toward=d;s.step=step;s.wait=0;
 s.why=9;++s.used;
 return 0;
}
extern "C" int frost_tile(int pos){return pos>=0&&pos<48?board().map[pos]:0;}
extern "C" int frost_get(int k){
 switch(k){
 case 0:return s.phase;case 1:return s.trial;case 2:return s.stage;case 3:return s.ticks;case 4:return s.used;case 5:return board().budget;
 case 6:return s.a;case 7:return s.b;case 8:return s.focus;case 9:return s.toward;case 10:return s.dest;case 11:return s.wait;
 case 12:return board().goalA;case 13:return board().goalB;case 14:return s.toward?docks()&~(s.focus?2:1):docks();case 15:return s.verified;
 case 16:return s.serial;case 17:return s.sound;case 18:return s.why;case 19:return s.score;case 20:return s.old;
 case 21:return s.undo;case 22:return s.stop;
 default:return -1;
 }
}
