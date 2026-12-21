// Original Learning Rogue implementation. No upstream statements, maps, binary or art.
namespace {
constexpr int W=9,H=6,N=W*H,L=1,R=2,U=4,D=8,A=16,B=32,SHORT_TICKS=285;
struct Room{ const char* cells; int goals; int yaw[3]; };
constexpr Room rooms[9]={
 {"##########S.>..a.##.##..#.##..*..b.##...#c..##########",3,{1,3,2}},
 {"##########a.<.#..##.#..>b.##.S.#...##...c*..##########",3,{3,0,2}},
 {"##########S#*...a##...#...##>b..#.<##.#...c.##########",3,{2,1,0}},
 {"##########..a..b.##S#.#.#.##>..<...##...*.c.##########",3,{1,0,2}},
 {"##########a..#...##.#>..b.##S*.##..##..<..c.##########",3,{3,1,2}},
 {"##########S>...#a##..#b.#.###*...<.##....c..##########",3,{1,2,3}},
 {"##########.S.<.a.##*#.#...##..b.#>.##.....c.##########",3,{3,1,0}},
 {"##########a..>..S##..#.#..##.<b*.#.##.....c.##########",3,{1,0,2}},
 {"##########S>..a..##.#.##b.##.......##..##...##########",2,{1,2,0}}
};
struct Run{int phase,age,where,yaw,turns,marked,ink,left,preview,event,serial,steps,score,room,deny,from,oldYaw,newYaw;};
Run s;
void note(int n){s.event=n;++s.serial;}
const Room& map(){return rooms[s.room];}
int turn(char c){return c=='>'?1:c=='<'?3:c=='*'?2:0;}
int desired(int e){switch(e){case U:return 0;case R:return 1;case D:return 2;case L:return 3;default:return -1;}}
}
extern "C" void turn_begin(int stage,int shortRun,int host){
 // Explicit stores keep boot entirely freestanding: aggregate zeroization can
 // lower to an unavailable libc memset when compiled for Arduboy-like WASM.
 volatile Run& r=s;
 r.phase=0;r.age=0;r.where=0;r.yaw=0;r.turns=0;r.marked=0;r.ink=3;
 r.left=shortRun&&!host?SHORT_TICKS:-1;
 r.preview=0;r.event=0;r.serial=0;r.steps=0;r.score=0;r.room=shortRun?8:stage>=0&&stage<8?stage:0;
 r.deny=0;r.from=-1;r.oldYaw=0;r.newYaw=0;
 for(int i=0;i<N;++i)if(map().cells[i]=='S'){s.where=i;break;}
}
extern "C" int turn_tick(int edge){
 if(s.phase)return s.phase;
 ++s.age;
 if(s.left>0&&--s.left==0){s.phase=3;note(8);return s.phase;}
 if(edge==B){s.preview^=1;note(6);return 0;}
 if(edge==A){
  const char station=map().cells[s.where];
  if(station<'a'||station>'c'){note(5);return 0;}
  const int idx=station-'a';
  if(idx<s.marked){note(5);return 0;}
  if(idx!=s.marked||map().yaw[s.marked]!=s.yaw){
   ++s.deny;--s.ink;
   if(!s.ink){s.phase=2;note(7);}else note(4);
   return s.phase;
  }
  ++s.marked;
  s.score+=100;
  if(s.marked==map().goals){s.phase=1;s.score+=15*s.ink;note(9);}else note(3);
  return s.phase;
 }
 const int n=desired(edge);if(n<0)return 0;
 const int axis=(n+s.yaw)&3;
 constexpr int dx[4]={0,1,0,-1},dy[4]={-1,0,1,0};
 const int x=s.where%W+dx[axis],y=s.where/W+dy[axis];
 if(x<0||x>=W||y<0||y>=H||map().cells[y*W+x]=='#'){note(5);return 0;}
 s.from=s.where;s.where=y*W+x;++s.steps;
 const int q=turn(map().cells[s.where]);
 if(q){s.oldYaw=s.yaw;s.yaw=(s.yaw+q)&3;s.newYaw=s.yaw;++s.turns;note(2);}
 else note(1);
 return 0;
}
extern "C" int turn_get(int k){
 switch(k){
 case 0:return s.phase;case 1:return s.age;case 2:return s.where;case 3:return s.yaw;
 case 4:return s.turns;case 5:return s.marked;case 6:return s.ink;case 7:return s.left;
 case 8:return s.preview;case 9:return s.event;case 10:return s.serial;case 11:return s.steps;
 case 12:return s.marked<map().goals?map().yaw[s.marked]:-1;case 13:return map().cells[s.where];
 case 14:return s.score;case 15:return s.room;case 16:return map().goals;case 17:return s.deny;
 case 18:return s.from;case 19:return s.oldYaw;case 20:return s.newYaw;
 default:return -1;
 }
}
