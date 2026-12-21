// Peg Solitaire jump/selection/undo based on Frank van de Ven (c) 2023, MIT.
// See COPYING.txt and public/arcade/star-peg-solitaire/SOURCE.txt. New puzzle layouts.
namespace {
enum { Left=1, Right=2, Up=4, Down=8, A=16, B=32, BOARD=49, CENTER=24, COUNT=16, LIMIT=29*60 };
enum { Title, Rules, Play, Clear, Finished, TimeUp };
struct Jump { int from,over,to; };
constexpr char maps[COUNT+1][BOARD+1]={
 "##########.#####.o.####.o.####...#####o##########",
 "##########.#####.o.###..*oo###...#####o##########",
 "#########.o.###..oo.##..*o.###..o#####.##########",
 "###.######o.####.o.###.ooo.###...####..######.###",
 "##########o#####.o.###.o*o.###.o.#####o##########",
 "#########..o.###..o.##o.*.o##...o####..o#########",
 "#########.oo###.o.oo##o.*..###...#####o##########",
 "###.#####.o.###oo.oo#...o...#..o..###...#####.###",
 "#########..####..o...#..o.o.#oo..oo###.o#########",
 "#########.oo.###.o..##.oo..##.ooo####..o#########",
 "###.#####.o.o##....o#...o..o##...oo##.oo.####o###",
 "##..#####o..###.oooo#...o...#oo.o.###.oo#####..##",
 "###o#####.o.###...o.#.ooooo.#.o..o###.oo#####.###",
 "##..#####...###.ooo.#.oo*oo.#o..oo###.oo#####.o##",
 "##...####oo.##ooo.....o.o.o..o.o.o.##..o####.oo##",
 "##...####...##.o.oooooooo.oo..o..o.##.oo####..o##",
 "###...###.o.oo#o.oo....oo...ooo.o.#oo.oo###.oo###"
};
static_assert(sizeof(maps)/(BOARD+1)==COUNT+1);
int board[BOARD], level, saved, phase, cursor, selected, pegs, length, ticks, banner, previous, trial, cue;
Jump history[BOARD-1];
void start(int n){
 level=n; pegs=0; length=ticks=banner=cue=0; cursor=CENTER; selected=-1;
 const char* src=maps[trial?0:n+1];
 for(int i=0;i<BOARD;++i){board[i]=src[i]=='#'?2:src[i]=='o'?1:0;pegs+=board[i]==1;}
 phase=Play;
}
int at(int x,int y){return x>=0&&x<7&&y>=0&&y<7?x+y*7:-1;}
bool open(int i){return i>=0&&board[i]!=2;}
void move(int dx,int dy){
 const int q=at(cursor%7+dx,cursor/7+dy); if(open(q))cursor=q;
}
bool legal(int from,int to,int& mid){
 if(!open(from)||!open(to)||board[from]!=1||board[to]!=0)return false;
 const int dx=from%7-to%7,dy=from/7-to/7;
 if(!((dx==0&&(dy==2||dy==-2))||(dy==0&&(dx==2||dx==-2))))return false;
 mid=at(to%7+dx/2,to/7+dy/2);
 return open(mid)&&board[mid]==1;
}
bool more(){
 for(int i=0;i<BOARD;++i)if(board[i]==1){
  int mid=0,x=i%7,y=i/7;
  if(legal(i,at(x+2,y),mid)||legal(i,at(x-2,y),mid)||legal(i,at(x,y+2),mid)||legal(i,at(x,y-2),mid))return true;
 }
 return false;
}
void action(){
 if(board[cursor]==1){selected=cursor;cue=1;return;}
 int middle=0;
 if(legal(selected,cursor,middle)){
  history[length++]={selected,middle,cursor};
  board[selected]=board[middle]=0;board[cursor]=1;selected=-1;--pegs;cue=2;
 }else if(selected>=0){cue=4;}
}
void undo(){
 if(length==0)return;
 const Jump j=history[--length];board[j.from]=board[j.over]=1;board[j.to]=0;
 cursor=j.from;selected=-1;++pegs;cue=3;
}
}
static bool untimedTrial;
extern "C" void peg_reset(int progress,int small){
 trial=small?1:0;untimedTrial=small==2;saved=progress>=0&&progress<COUNT?progress:0;previous=0;
 start(trial?0:saved);
 if(!trial)phase=Title;
}
extern "C" void peg_release(){previous=0;}
extern "C" void peg_tick(int held){
 const int press=held&~previous;previous=held;cue=0;
 if(phase==Title){
  if(press&A){phase=Rules;return;}
  if(press&B)start(saved);
  return;
 }
 if(phase==Rules){
  if(press&A){saved=0;start(0);}
  else if(press&B)start(saved);
  return;
 }
 if(phase==Clear){
  if(!trial&&++banner>=84){if(level+1<COUNT)start(level+1);else phase=Finished;}
  return;
 }
 if(phase==Finished){if(press&(A|B))phase=Title;return;}
 if(phase!=Play)return;
 // The Arduboy routines read rising edges in order UP / DOWN / LEFT / RIGHT / A / B.
 if(press&Up)move(0,-1);
 if(press&Down)move(0,1);
 if(press&Left)move(-1,0);
 if(press&Right)move(1,0);
 if(press&A)action();
 if(press&B)undo();
 if(pegs==1&&board[CENTER]==1){
  phase=Clear;if(!trial&&level+1<COUNT)saved=level+1;return;
 }
 ++ticks;if(trial&&!untimedTrial&&ticks>=LIMIT)phase=TimeUp;
}
extern "C" int peg_read(int f){
 switch(f){case 0:return phase;case 1:return level;case 2:return saved;case 3:return length;
 case 4:return pegs;case 5:return cursor;case 6:return selected;case 7:return cue;
 case 8:return ticks;case 9:return trial&&!untimedTrial?LIMIT-ticks:0;case 10:return trial?1:COUNT;
 case 11:return pegs==1?(board[CENTER]==1?0:2):(!more()?1:0);case 12:return trial;}
 return f>=16&&f<16+BOARD?board[f-16]:-1;
}
