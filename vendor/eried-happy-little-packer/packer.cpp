// Erwin Ried's BSD-3 placement controller/remaining snippets are included unmodified below.
using byte=unsigned char;
enum { W=7, H=5, MaxPieces=10, Choose=0, Place=1, Clear=2 };
enum { L=1, R=2, U=4, D=8, A=16, B=32 };
struct Pattern { byte width,height; bool occupied[W][H]; };
static constexpr const char* maps[][H]={
 {"AAB","ACB","CCB"},
 {"CCDD","BBBD","AABB"},
 {"DDDD","ADCD","ABCC","ABBB"},
 {"BBCCC","BBBDD","BAADD"},
 {"BBEEE","ABCEE","ABCDD","ACCDD"},
 {"CEEBD","CCEBD","AAEED","AFFFF"},
 {"DDEEEE","DDDCEF","ABBCCF","ABBBBF"},
 {"EEFADD","EEFADD","GCCABB","GGAABB"},
 {"BBBDDD","BBBDCC","FAAACC","FFEGCC","FEEGGG"},
 {"ADDDEEE","AADFFFF","GGCBBFF","GGCCBBB"},
 {"HHEEAAA","HGEDAAA","GGEDFFF","GGEFFCC","BBBBFCC"},
 {"BFFCCAA","BEECCAA","BEEHCCA","IIIHHDD","IIGGDDD"},
};
static constexpr int levels=sizeof(maps)/sizeof(maps[0]);
static Pattern shapes[MaxPieces];
static byte levelBoard[W][H],currentLevelWidth,currentLevelHeight,currentLevelTotalPieces;
static bool usedPieces[MaxPieces];
static int level,mode,phase,selection,active,previousPiece,ticks,previousMask,filled,moves,event,signal,signalEnd;
static byte currentPiecePositionX,currentPiecePositionY,currentPieceWidth,currentPieceHeight;

static bool inside(int x,int y){return x>=0&&x<currentLevelWidth&&y>=0&&y<currentLevelHeight;}
static int remaining(){
#include "remaining.inc"
 return left;
}
static void mark(int number){signal=number;signalEnd=ticks+34;++event;}
static void resetBoard(){
 phase=Choose;selection=previousPiece=0;active=-1;filled=moves=0;
 currentPiecePositionX=currentPiecePositionY=currentPieceWidth=currentPieceHeight=0;
 for(int i=0;i<MaxPieces;++i)usedPieces[i]=false;
 for(int x=0;x<W;++x)for(int y=0;y<H;++y)levelBoard[x][y]=0;
}
static void buildShapes(){
 currentLevelWidth=currentLevelHeight=currentLevelTotalPieces=0;
 for(int x=0;maps[level][0][x];++x)++currentLevelWidth;
 for(int y=0;y<H&&maps[level][y];++y)++currentLevelHeight;
 for(int i=0;i<MaxPieces;++i){
  auto& s=shapes[i];
  s.width=s.height=0;
  for(int x=0;x<W;++x)for(int y=0;y<H;++y)s.occupied[x][y]=false;
  int left=W,top=H,right=-1,bottom=-1;
  for(int x=0;x<currentLevelWidth;++x)for(int y=0;y<currentLevelHeight;++y){
   if(maps[level][y][x]!='A'+i)continue;
   if(x<left)left=x;if(y<top)top=y;if(x>right)right=x;if(y>bottom)bottom=y;
  }
  if(right<0)break;
  s.width=right-left+1;s.height=bottom-top+1;++currentLevelTotalPieces;
  for(int x=left;x<=right;++x)for(int y=top;y<=bottom;++y)s.occupied[x-left][y-top]=maps[level][y][x]=='A'+i;
 }
}
static void activate(int i){
 active=previousPiece=i;currentPiecePositionX=currentPiecePositionY=0;
 currentPieceWidth=shapes[i].width;currentPieceHeight=shapes[i].height;phase=Place;mark(0);
}
// Adapted from game.ino:70–106, 165–180 and 1–15: unit mask, occupied board and full board.
// Validate the ENTIRE piece before mutating any cell; clipped or occupied cells reject atomically.
static bool dropAllowed(){
 if(active<0||active>=currentLevelTotalPieces||usedPieces[active])return false;
 if(!inside(currentPiecePositionX,currentPiecePositionY)||
    !inside(currentPiecePositionX+currentPieceWidth-1,currentPiecePositionY+currentPieceHeight-1))return false;
 for(int x=0;x<currentPieceWidth;++x)for(int y=0;y<currentPieceHeight;++y)
  if(shapes[active].occupied[x][y]&&levelBoard[x+currentPiecePositionX][y+currentPiecePositionY])return false;
 return true;
}
static void drop(){
 if(!dropAllowed()){mark(1);return;}
 for(int x=0;x<currentPieceWidth;++x)for(int y=0;y<currentPieceHeight;++y)
  if(shapes[active].occupied[x][y]){levelBoard[x+currentPiecePositionX][y+currentPiecePositionY]=active+1;++filled;}
 usedPieces[active]=true;++moves;
 for(int i=0;i<currentLevelTotalPieces;++i)if(!usedPieces[i]){selection=i;break;}
 bool full=true;
 for(int x=0;x<currentLevelWidth;++x)for(int y=0;y<currentLevelHeight;++y)if(!levelBoard[x][y])full=false;
 phase=full?Clear:Choose;mark(full?4:2);
}
#if defined(__wasm__)
 #define API(n) extern "C" __attribute__((export_name(#n))) int n
#else
 #define API(n) extern "C" int n
#endif
API(sp_start)(int i,int trial){
 if(i<0||i>=levels)return 0;
 mode=trial!=0;level=mode?0:i;ticks=event=signal=signalEnd=previousMask=0;buildShapes();resetBoard();return 1;
}
API(sp_tick)(int mask){
 if(phase==Clear)return phase;
 ++ticks;const int edge=mask&~previousMask;previousMask=mask;
 if((mask&(A|B))==(A|B)&&(edge&(A|B))){resetBoard();mark(3);return phase;}
 if(phase==Choose){
  if((edge&L)&&selection>0){--selection;mark(0);}
  if((edge&R)&&selection<currentLevelTotalPieces-1){++selection;mark(0);}
  if(edge&A){if(!usedPieces[selection])activate(selection);else mark(1);}
  else if((edge&B)&&!usedPieces[previousPiece])activate(previousPiece);
 }else if(phase==Place){
  if(edge&L){
#include "move-left.inc"
  }
  if(edge&R){
#include "move-right.inc"
  }
  if(edge&U){
#include "move-up.inc"
  }
  if(edge&D){
#include "move-down.inc"
  }
  if(edge&B){phase=Choose;selection=active;mark(0);}else if(edge&A)drop();
 }
 return phase;
}
API(sp_release)(){previousMask=0;return 1;}
API(sp_get)(int n){switch(n){
 case 0:return level;case 1:return mode;case 2:return phase;case 3:return currentLevelWidth;case 4:return currentLevelHeight;
 case 5:return currentLevelTotalPieces;case 6:return selection;case 7:return active;case 8:return currentPiecePositionX;case 9:return currentPiecePositionY;
 case 10:return filled;case 11:return remaining();case 12:return ticks<signalEnd?signal:0;case 13:return event;case 14:return levels;case 15:return phase==Place&&dropAllowed();
 case 16:return moves;default:return -1;
 }}
API(sp_gift)(int i,int n){
 if(i<0||i>=currentLevelTotalPieces)return -1;
 switch(n){case 0:return shapes[i].width;case 1:return shapes[i].height;case 2:return usedPieces[i];default:return -1;}
}
API(sp_pattern)(int i,int x,int y){
 return i>=0&&i<currentLevelTotalPieces&&x>=0&&x<shapes[i].width&&y>=0&&y<shapes[i].height&&shapes[i].occupied[x][y];
}
API(sp_cell)(int x,int y){return inside(x,y)?levelBoard[x][y]:-1;}
