// Go Home move/undo rules adapted from GoHome.ino by Frank van de Ven.
// Copyright (c) 2026 FrankVanDeVen; MIT (see COPYING.txt).
// Upstream 4fda4c85657aff0186f5bfc1d557298b78ab82ee, lines 165–251.
// HAKOSAN by Kenta Cho (ABA Games) is credited in the upstream README.
// No upstream layout, sprite, code from HAKOSAN, title artwork or sounds.
// Learning Rogue original boards, read-only WASM ABI and fixed-time shell.
namespace {
constexpr int W=16, H=8, CELLS=W*H, COUNT=16;
enum Phase {Title, Play, Clear};
enum Kind {Empty, Wall, Goal, Bot, Docked, Outside};
enum Cue {Quiet, Slide, Undo, Reset, Dock};
struct Board {int w,h;const char *cells;};
constexpr Board boards[COUNT+1]={
 {5,4,"....P" "....G" ".P..G" ".P.#G"},
 {5,4,".PPG." "...P#" "....G" "#...G"},
 {6,4,"#..#GG" "G#...." "...P.." "....PP"},
 {6,4,"P....." "....P." "..P..G" "..#.GG"},
 {6,5,"....P." "P.G#.G" "..#..G" ".....#" "...P.."},
 {6,5,"G....#" "G.PP.." "..#G.." ".P.#.." "...#.."},
 {6,5,"..G.PG" "......" "..P.#P" "....G." "...#.."},
 {8,5,".#......" "P.#P...." "..G#...." ".......G" "..P....G"},
 {8,5,"..#....." "#.P....." "...P..#." "G.....#." "...P#GG."},
 {8,5,"..P....." ".G....P." ".#.....#" "......P." "G.G#...."},
 {8,5,"...#..P." ".......P" "........" "#...P#.G" "..G..#.G"},
 {8,5,".......G" "P.P...G#" "##....P." ".....G#." "......#."},
 {8,5,".#..P..P" "......PG" "#......#" "........" "..G#..G."},
 {9,6,"#........" "G.P......" "P......#." ".#P......" "#.#......" "GG......."},
 {9,6,".GP..#..." "G#...#.#." "#........" ".....P.P." "...#....." "G........"},
 {9,6,"...#....." ".P......P" "G#......." "#.....P.." "....G...." "..G.#...."},
 {9,6,".#....#.." "........." "....P...." "G.......#" "...#.P#.." "P..#GG..."},
};
int state[CELLS],previous[CELLS],botX[3],botY[3];
int originX,originY,boardWidth,boardHeight,tick,moves,priorMoves,stage,saved,remainingClear,oldMask,beat,cue;
bool trialGame,canUndo;
Phase phase;
int cell(int x,int y){return y*W+x;}
bool inside(int x,int y){return x>=0&&x<W&&y>=0&&y<H;}
bool free(int x,int y){return inside(x,y)&&(state[cell(x,y)]==Empty||state[cell(x,y)]==Goal);}
void copy(int *dst,const int *src){for(int i=0;i<CELLS;++i)dst[i]=src[i];}
void ping(Cue k){cue=k;++beat;}
int docks(){int n=0;for(int i=0;i<3;++i)if(state[cell(botX[i],botY[i])]==Docked)++n;return n;}
void scan(){
 int i=0;
 // Same column-major reconstruction as upstream undo().
 for(int x=0;x<W;++x)for(int y=0;y<H;++y)if(state[cell(x,y)]==Bot||state[cell(x,y)]==Docked){
  botX[i]=x;botY[i]=y;++i;
 }
}
void start(){
 const Board &board=boards[trialGame?0:stage+1];
 boardWidth=board.w;boardHeight=board.h;
 originX=(W-board.w)/2;originY=(H-board.h)/2;
 for(int p=0;p<CELLS;++p)state[p]=Outside;
 for(int y=0;y<board.h;++y)for(int x=0;x<board.w;++x){
  const char k=board.cells[y*board.w+x];
  state[cell(originX+x,originY+y)]=k=='#'?Wall:k=='G'?Goal:k=='P'?Bot:Empty;
 }
 scan();copy(previous,state);priorMoves=moves=tick=remainingClear=0;
 canUndo=false;phase=Play;
}

void undo(){
 // Upstream stores exactly one snapshot, not a stack or redo swap.
 if(canUndo){copy(state,previous);scan();moves=priorMoves;canUndo=false;ping(Undo);}
}
void slide(int dx,int dy){
 bool any=false;
 // Upstream changes the undo snapshot only if a box can take the first step.
 for(int z=0;z<3;++z)if(free(botX[z]+dx,botY[z]+dy))any=true;
 if(!any)return;
 copy(previous,state);priorMoves=moves;canUndo=true;++moves;
 // Three serial passes let a formerly obstructed box follow the one ahead.
 // A box crosses target tiles; it stops at an obstruction, never at a dock.
 for(int pass=0;pass<3;++pass)for(int z=0;z<3;++z){
  while(free(botX[z]+dx,botY[z]+dy)){
   const int a=cell(botX[z],botY[z]), b=cell(botX[z]+dx,botY[z]+dy);
   state[a]=state[a]==Docked?Goal:Empty;
   state[b]=state[b]==Goal?Docked:Bot;
   botX[z]+=dx;botY[z]+=dy;
  }
 }
 if(docks()==3){phase=Clear;remainingClear=90;ping(Dock);}
 else ping(Slide);
}
}
extern "C" {
void go_reset(int progress,int trial){
 trialGame=trial!=0;
 saved=trialGame?0:(progress>=0&&progress<COUNT?progress:0);
 stage=saved;oldMask=beat=cue=0;
 start();
 if(!trialGame)phase=Title;
}
void go_release(){oldMask=0;}
void go_tick(unsigned input){
 const int mask=static_cast<int>(input&63),fresh=mask&~oldMask;
 oldMask=mask;
 if(phase==Title){
  // Source's two independent title if's make simultaneous A+B a new game.
  if(fresh&16)saved=0;
  if(fresh&48){stage=saved;start();ping(Reset);}
  return;
 }
 if(phase==Clear){
  // Original automatically loads the next layout about 1.5s after all dock.
  if(!trialGame&&remainingClear>0&&--remainingClear==0){
   if(stage+1<COUNT){saved=++stage;start();ping(Reset);}
   else{saved=stage=0;start();phase=Title;ping(Reset);}
  }
  return;
 }
 ++tick;
 // Original independent justPressed assignments resolve in this order.
 if(fresh&32){start();ping(Reset);}
 else if(fresh&16)undo();
 else if(fresh&8)slide(0,1);
 else if(fresh&4)slide(0,-1);
 else if(fresh&2)slide(1,0);
 else if(fresh&1)slide(-1,0);
}
int go_read(int f){
 switch(f){
  case 0:return phase;
  case 1:return stage;
  case 2:return saved;
  case 3:return moves;
  case 4:return docks();
  case 5:return canUndo?1:0;
  case 6:return trialGame?1:0;
  case 7:return cue;
  case 8:return beat;
  case 9:return tick;
  case 10:return remainingClear;
  case 11:return COUNT;
  case 12:return W;
  case 13:return H;
  case 14:return boardWidth;
  case 15:return boardHeight;
 }
 if(f>=16&&f<16+CELLS)return state[f-16];
 if(f>=144&&f<147)return botX[f-144];
 if(f>=147&&f<150)return botY[f-147];
 return -1;
}
}
