// New greenhouse expedition, using only the separately attributed MIT Incher rule excerpts.
#include <stdint.h>
#define EX(name) extern "C" __attribute__((used,visibility("default"))) int name
using byte=unsigned char;
constexpr int MAX_X=14, MAX_Y=6, FACE_RETRY=5, FACE_DELAY=4, FLOORS=9;
enum Phase { Walk, Enemies, Death, Clear, Lost };
enum Signal { None, Step, Key, Patrol, Hit, Exit, Wall };
struct Pt { int8_t x,y; };
struct Room { Pt start,goal,key; int8_t bombs,faces; Pt hazards[5],chase[3]; char walls[7][16]; };
static constexpr Room rooms[]={
 {{1,4},{12,3},{4,3},2,1,{{2,4},{8,2},{-1,-1},{-1,-1},{-1,-1}},{{11,1},{-1,-1},{-1,-1}},
  {"...............","......#........","...##.#..#.....","......#..#.....","...##.#..#.....","...............","..............."}},
 {{1,5},{13,1},{5,5},3,1,{{3,3},{10,1},{6,3},{-1,-1},{-1,-1}},{{12,5},{-1,-1},{-1,-1}},
  {"...............","..##...#...#...","...#...#...#...",".......#...#...","...#.......#...","...#...#.......","..............."}},
 {{1,5},{13,5},{7,1},3,1,{{5,2},{9,2},{3,5},{-1,-1},{-1,-1}},{{11,5},{-1,-1},{-1,-1}},
  {"...............","....#.....#....","....#..#..#....",".##.#..#..#.##.",".......#.......","....#.....#....","..............."}},
 {{7,5},{7,1},{1,2},4,2,{{6,1},{3,4},{13,1},{11,3},{-1,-1}},{{11,5},{1,1},{-1,-1}},
  {"...............","..#.#.....#.#..","..#.#.###.#.#..","....#.....#....","..#.#.###.#.#..","..#.........#..","..............."}},
 {{1,1},{13,5},{2,5},4,2,{{3,1},{8,4},{11,1},{13,3},{-1,-1}},{{11,5},{6,1},{-1,-1}},
  {"...............","....#.....#....",".##.#..#..#.##.",".......#.......",".##.#..#..#.##.","....#.....#....","..............."}},
 {{13,5},{1,1},{12,1},4,2,{{13,2},{4,2},{11,3},{10,5},{-1,-1}},{{1,5},{7,3},{-1,-1}},
  {"...............",".....#...#.....","..##.#...#.##..",".....#...#.....","...#...#...#...","...#.......#...","..............."}},
 {{1,1},{13,5},{8,1},5,3,{{4,0},{3,3},{12,3},{13,1},{11,5}},{{13,4},{7,5},{2,5}},
  {"...............","...#......#....","...#.####.#....",".....#.........","..##.#.###.##..",".....#.........","..............."}},
 {{1,5},{13,1},{13,5},5,3,{{1,4},{4,5},{8,2},{11,1},{7,5}},{{8,3},{12,2},{3,3}},
  {"...............",".....#...#.....","...#.#.#.#.#...",".......#.......","...#.#.#.#.#...",".....#...#.....","..............."}},
 {{7,5},{7,1},{12,1},5,3,{{9,5},{7,4},{5,1},{4,3},{11,3}},{{2,5},{10,3},{12,5}},
  {"...............",".#..#.....#..#.","....#.###.#....","..#.........#..","....#.....#....",".#..#.....#..#.","..............."}}
};
static int floorId,trial,endless,stageSeed,phase,signal,events,turns,totalTurns,lives,playerX,playerY,goalX,goalY,keyX,keyY,nFaces,nBombs,faceAttack,faceTime,faceIndex,deadTime,direction,roomVariant;
static byte facesX[3],facesY[3],bombsX[5],bombsY[5];
static bool goalLocked,playerDead,playerLevel;
static uint32_t rng;
static void tell(int s){signal=s;++events;}
static int abs(int n){return n<0?-n:n;}
static int random(int n){rng^=rng<<13; rng^=rng>>17; rng^=rng<<5; return int(rng%uint32_t(n));}
static Pt flip(Pt p){if(roomVariant&1)p.x=MAX_X-p.x;if(roomVariant&2)p.y=MAX_Y-p.y;return p;}
static bool checkOccupiedBlocks(int x,int y){
 if(x<0||x>MAX_X||y<0||y>MAX_Y)return true;
 const Pt p=flip(Pt{int8_t(x),int8_t(y)});
 return rooms[floorId].walls[p.y][p.x]=='#';
}
static bool checkOccupiedHazards(int x,int y){
 for(int i=0;i<nFaces;++i)if(facesX[i]==x&&facesY[i]==y)return true;
 for(int i=0;i<nBombs;++i)if(bombsX[i]==x&&bombsY[i]==y)return true;
 return false;
}
static void checkPlayerDeath(){if(checkOccupiedHazards(playerX,playerY))playerDead=true;}
#include "adjacent-attack.inc"
#include "valid-enemy-step.inc"
#include "enemy-roam.inc"

static void room(){
 roomVariant=trial?0:endless?int((uint32_t(stageSeed) + uint32_t(lives))&3u):0;
 rng=uint32_t(stageSeed)^uint32_t(floorId+1)*0x9e3779b9u^uint32_t(lives+1)*0x85ebca6bu;
 if(!rng)rng=0x5249u;
 const auto &r=rooms[floorId];
 const auto p=flip(r.start), g=flip(r.goal), k=flip(r.key);
 playerX=p.x;playerY=p.y;goalX=g.x;goalY=g.y;keyX=k.x;keyY=k.y;
 nBombs=r.bombs;nFaces=r.faces;
 for(int i=0;i<nBombs;++i){const Pt b=flip(r.hazards[i]);bombsX[i]=b.x;bombsY[i]=b.y;}
 for(int i=0;i<nFaces;++i){const Pt f=flip(r.chase[i]);facesX[i]=f.x;facesY[i]=f.y;}
 faceAttack=trial?89:floorId<2?89:floorId<5?84:89;
 goalLocked=true;playerDead=false;playerLevel=false;turns=0;phase=Walk;faceTime=faceIndex=deadTime=0;direction=2;
}
static void faceTurns(){if(phase!=Enemies){phase=Enemies;faceTime=faceIndex=0;}}
static void death(){--lives;phase=lives>0?Death:Lost;deadTime=0;tell(Hit);}
EX(in_begin)(int id,int isTrial,int seed){
 trial=!!isTrial;endless=!trial&&seed!=0;stageSeed=trial?0:seed;
 floorId=trial?0:id>=0&&id<FLOORS?id:0;lives=trial?1:3;events=totalTurns=signal=0;room();
 return floorId;
}
EX(in_step)(int move){
 if(phase!=Walk||move<1||move>4)return phase;
 int x=playerX,y=playerY;
 if(move==1)--x;else if(move==2)++x;else if(move==3)--y;else ++y;
 if(checkOccupiedBlocks(x,y)){tell(Wall);return phase;}
 playerX=x;playerY=y;direction=move;++turns;++totalTurns;tell(Step);
 checkPlayerDeath();
 if(playerDead){death();return phase;}
 // Licensed portal/key order. The original updates the enemy phase on the next frame after pickup.
 #include "gate.inc"
 if(playerLevel){phase=Clear;tell(Exit);}
 else if(phase==Walk){tell(Key);faceTurns();}
 return phase;
}
EX(in_tick)(){
 if(phase==Enemies){
  if(faceTime++>=FACE_DELAY){
   faceTime=0;
   if(!attackPlayer(byte(faceIndex)))faceMove(byte(faceIndex));
   ++faceIndex;
   if(playerDead)death();
   else{tell(Patrol);if(faceIndex>=nFaces)phase=Walk;}
  }
 }else if(phase==Death){
  if(++deadTime>=32)room();
 }
 return phase;
}
EX(in_get)(int field){
 switch(field){
 case 0:return phase;case 1:return playerX;case 2:return playerY;case 3:return keyX;case 4:return keyY;
 case 5:return goalX;case 6:return goalY;case 7:return !goalLocked;case 8:return lives;
 case 9:return turns;case 10:return totalTurns;case 11:return signal;case 12:return events;
 case 13:return floorId;case 14:return trial;case 15:return direction;case 16:return roomVariant;
 case 17:return phase==Clear?floorId*100+400+lives*120+(turns<80?80-turns:0):0;
 default:return -1;
 }
}
EX(in_tile)(int x,int y){
 if(checkOccupiedBlocks(x,y))return 1;
 for(int i=0;i<nBombs;++i) if(bombsX[i]==x&&bombsY[i]==y)return 2;
 for(int i=0;i<nFaces;++i) if(facesX[i]==x&&facesY[i]==y)return 3;
 return 0;
}
