// Original Learning Rogue Shadow Window Survey mechanics and boards.
// External reference: only the general game-design notion that walls obstruct a view.
namespace {
constexpr int width=12,height=6,cells=72,timedBudget=360;
constexpr int north=4,south=8,west=1,east=2,observe=16,shutter=32;
constexpr int roomCount=9;
constexpr char boards[roomCount][cells+1]={
 "..###..2.......#...b#......#...l#.....1...a*.......s##...#...##......##.",
 "..............##.##.#.......*..b.2......l.#..#...###a..s.##.....1.......",
 "...#.##.1#...#.#....a##...2..b..*.....#....l......#s###.................",
 "...#2.#.......##..#..s......b..l......##.###.##.....*..a.1...#.#..#.....",
 ".###.....#.....1.a.*.#.....###...#....l....b.s......##..###......#.2....",
 ".....1.......####.###s.....#.a.##......l#.###.#......*.b..2.....#...##..",
 ".##...1..s....###..#..#.......a#..#..2.b..*...l.....#.#####.......#.....",
 ".s#.###.###....*...a..1..##..###.......b....l....##.##..###....2........",
 "####...####.........#.....1.a*..###..sl..b...........2.......###..##..#."
};
enum Sound { Walk=1, Click=2, Stamp=3, Block=4, Empty=5, Complete=6, Already=7, OffStation=8, Timeout=9 };
struct Game { int phase,age,pos,marker,gate,marked,ink,left,event,serial,steps,score,room,view,range,blocked,used,shortMode,ownClock; };
Game g;
char tile(int where) { return boards[g.room][where]; }
bool solid(int where) { const char t=tile(where); return t=='#'||t==(g.gate?'a':'b'); }
int which(int where) { const char t=tile(where); return t=='1'?1:t=='2'?2:0; }
void note(int e) { g.event=e;++g.serial; }
// This survey uses a straight rail, not a dungeon visibility map or remembered fog.
void scanRail() {
 g.view=0;g.range=0;
 if(!which(g.pos))return;
 const int cx=g.pos%width,cy=g.pos/width,tx=g.marker%width,ty=g.marker/width;
 if(cx!=tx&&cy!=ty)return;
 const int delta=cx!=tx?(cx<tx?1:-1):(cy<ty?width:-width);
 for(int i=g.pos+delta;i!=g.marker;i+=delta){++g.range;if(solid(i))return;}
 ++g.range;g.view=1;
}
}
extern "C" {
void shadow_begin(int stage,int shortMode,int externalClock) {
 g.phase=g.age=g.marked=g.event=g.serial=g.steps=g.score=g.blocked=g.used=0;
 g.shortMode=shortMode!=0;g.ownClock=g.shortMode&&externalClock==0;
 g.room=g.shortMode?8:(stage>=0&&stage<8?stage:0);
 g.gate=g.shortMode?0:g.room%2;
 g.ink=3;g.left=g.ownClock?timedBudget:-1;g.pos=g.marker=0;
 for(int i=0;i<cells;++i){if(tile(i)=='s')g.pos=i;else if(tile(i)=='*')g.marker=i;}
 scanRail();
}
int shadow_tick(int edge) {
 if(g.phase)return g.phase;
 ++g.age;
 if(g.ownClock&&--g.left==0){g.phase=3;note(Timeout);return g.phase;}
 if(edge&observe) {
  const int s=which(g.pos);
  if(!s){note(OffStation);return 0;}
  if(g.marked&s){note(Already);return 0;}
  ++g.used;
  if(!g.view) {
   ++g.blocked;
   if(--g.ink==0){g.phase=2;note(Empty);return g.phase;}
   note(Block);return 0;
  }
  g.marked|=s;
  if(g.marked==3){g.phase=1;g.score=240+20*g.ink+(g.shortMode?0:10*g.room);note(Complete);return g.phase;}
  note(Stamp);return 0;
 }
 if(edge&shutter) {
  if(tile(g.pos)=='l'){g.gate=1-g.gate;scanRail();note(Click);}
  else note(OffStation);
  return 0;
 }
 const int x=g.pos%width,y=g.pos/width;
 const int next=(edge&west)&&x>0?g.pos-1:(edge&east)&&x<width-1?g.pos+1:
                (edge&north)&&y>0?g.pos-width:(edge&south)&&y<height-1?g.pos+width:g.pos;
 if(next!=g.pos&&!solid(next)){g.pos=next;++g.steps;scanRail();note(Walk);}
 return g.phase;
}
int shadow_get(int i) {
 switch(i){
 case 0:return g.phase;case 1:return g.age;case 2:return g.pos;case 3:return g.marker;case 4:return g.gate;
 case 5:return g.marked;case 6:return g.ink;case 7:return g.left;case 8:return g.event;case 9:return g.serial;
 case 10:return g.steps;case 11:return g.score;case 12:return g.room;case 13:return g.view;case 14:return g.range;
 case 15:return g.blocked;case 16:return g.used;case 17:return which(g.pos);case 18:return tile(g.pos)=='l';default:return 0;
 }
}
}
#ifdef SHADOW_NATIVE
#include <cstdio>
int main(){
 char cmd;int x,y,z;
 while(std::scanf(" %c",&cmd)==1){
  int out=0;
  if(cmd=='B'){if(std::scanf("%d%d%d",&x,&y,&z)!=3)return 1;shadow_begin(x,y,z);}
  else if(cmd=='T'){if(std::scanf("%d",&x)!=1)return 1;out=shadow_tick(x);}
  else return 1;
  std::printf("%d",out);for(int i=0;i<19;++i)std::printf(" %d",shadow_get(i));std::putchar('\n');
 }
}
#endif
