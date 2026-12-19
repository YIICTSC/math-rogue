#include <stdint.h>
#include <stddef.h>

namespace {
constexpr int BOARD_W=17,BOARD_H=9,PIECES=10,EMPTY=-1,COLUMN=-2,MAX_ACTIVE=5;
struct PIECE_T {int8_t x,y;uint8_t rot;};
struct BOARD_T {int8_t idx:7;int8_t isCorner:1;};
PIECE_T pieceAry[PIECES];
BOARD_T board[BOARD_H][BOARD_W];
int8_t piecePtn[PIECES][16];
uint8_t plotTarget[BOARD_W*BOARD_H];
int8_t drawLayer[BOARD_W*BOARD_H];
int abs(int n){return n<0?-n:n;}
int8_t pgm_read_byte(const int8_t* p){return *p;}
#include "rules.inc"
#include "boards.h"
enum State:uint8_t {Title,LevelSelect,Free,Held,Exit,Clear,Complete};
enum Key:uint8_t {Left=1,Right=2,Up=4,Down=8,A=16,B=32};
constexpr uint8_t stageCount=sizeof(stages)/sizeof(stages[0]);
int8_t cursorX=2,cursorY=2,holding=-1,deltaX=0,deltaY=0;
uint8_t pressed=0,dpadAge=0,stage=0,unlocked=1,active[MAX_ACTIVE],order[MAX_ACTIVE],nActive=0;
bool complete=false,bad=false;
State state=Title;
uint16_t moves=0,filled=0,needed=0,revision=0;
uint16_t fitMask=0;
bool actual(int x,int y){return x>=0&&x<BOARD_W&&y>=0&&y<BOARD_H;}
bool markTarget(int8_t,int8_t x,int8_t y,int8_t c){
    if(c>0&&actual(x,y)){const auto id=y*BOARD_W+x;if(!plotTarget[id])needed++;plotTarget[id]=1;}
    return false;
}
bool markDisplay(int8_t idx,int8_t x,int8_t y,int8_t c){
    if(c>0&&actual(x,y))drawLayer[y*BOARD_W+x]=idx;
    return false;
}
void redraw(){
    for(int y=0;y<BOARD_H;y++)for(int x=0;x<BOARD_W;x++){
        drawLayer[y*BOARD_W+x]=EMPTY;
        auto& p=board[y][x];p.idx=plotTarget[y*BOARD_W+x]?EMPTY:COLUMN;p.isCorner=false;
    }
    bad=false;fitMask=0;
    for(int i=0;i<nActive;i++){
        const int8_t id=order[i];
        // Actual licensed placement collision semantics, independent stage substrate.
        const bool blocked=execPiece(id,&putPiecePart);
        if(!blocked)fitMask|=uint16_t(1u<<id);
        bad=blocked||bad;
        execPiece(id,&markDisplay);
    }
    filled=0;
    for(int y=0;y<BOARD_H;y++)for(int x=0;x<BOARD_W;x++)if(plotTarget[y*BOARD_W+x]&&board[y][x].idx>=0)filled++;
    revision++;
}
void beginLevel(){
    const auto& level=stages[stage];
    moves=filled=needed=0;
    for(int i=0;i<BOARD_W*BOARD_H;i++){plotTarget[i]=0;drawLayer[i]=EMPTY;}
    for(int i=0;i<PIECES;i++)for(int z=0;z<16;z++)piecePtn[i][z]=0;
    for(const auto& p:shapes)for(uint8_t i=0;i<p.n;i++){
        const auto xy=p.offsets[i];piecePtn[p.id][(xy.y+1)*4+xy.x+1]=15;
    }
    nActive=level.count;
    for(int i=0;i<nActive;i++){
        const auto p=level.put[i];
        active[i]=order[i]=p.id;pieceAry[p.id]={p.x,p.y,p.rot};
        execPiece(p.id,&markTarget);
    }
    for(int i=0;i<nActive;i++){
        const int8_t id=active[i];
        pieceAry[id]={tray[i].x,tray[i].y,uint8_t((tray[i].rot+level.offset[i])&7)};
    }
    holding=-1;cursorX=tray[0].x;cursorY=tray[0].y;
    state=Free;redraw();
}
void moveClamped(int8_t& x,int8_t& y,int g){
    if(x+deltaX>=g&&x+deltaX<BOARD_W-g)x+=deltaX;
    if(y+deltaY>=g&&y+deltaY<BOARD_H-g)y+=deltaY;
}
void bringTop(int8_t id){
    for(int i=0;i<nActive-1;i++)if(order[i]==id){
      for(int j=i;j<nActive-1;j++)order[j]=order[j+1];
      order[nActive-1]=id;return;
    }
}
}
extern "C" void joinery_reset(){
    state=Title;stage=0;unlocked=1;complete=false;pressed=dpadAge=0;revision=0;
    holding=-1;nActive=0;moves=needed=filled=0;cursorX=trailX;cursorY=trailY;
    for(int i=0;i<BOARD_W*BOARD_H;i++){plotTarget[i]=0;drawLayer[i]=EMPTY;}
}
extern "C" void joinery_restore(uint32_t value){
    if(state==Title){
        if(value>uint32_t(stageCount))complete=true;
        unlocked=uint8_t(value<1?1:value>stageCount?stageCount:value);
    }
}
extern "C" void joinery_cancel_input(){pressed=0;dpadAge=0;}
extern "C" void joinery_tick(int mask){
    const uint8_t key=mask&63,edge=key&~pressed,dirs=key&15;
    if(dirs!=(pressed&15)||!dirs)dpadAge=0;
    if(dirs&&++dpadAge>22)dpadAge=17;
    pressed=key;
    deltaX=deltaY=0;
    if(dirs&&(dpadAge==1||dpadAge==17)){
      deltaX=int(bool(key&Right))-int(bool(key&Left));deltaY=int(bool(key&Down))-int(bool(key&Up));
    }
    switch(state){
      case Title: if(edge&B){stage=0;beginLevel();}else if(edge&A)state=LevelSelect;break;
      case LevelSelect:
        if(deltaX<0&&stage>0)stage--;if(deltaX>0&&stage+1<unlocked)stage++;
        if(edge&(A|B))beginLevel();
        break;
      case Free:
        moveClamped(cursorX,cursorY,0);
        if(edge&B){
          const auto id=drawLayer[int(cursorY)*BOARD_W+cursorX];
          if(id>=0){holding=id;bringTop(id);state=Held;redraw();}
        }else if(edge&A)state=Exit;
        break;
      case Held:{
        auto& p=pieceAry[holding];
        if(key&A){
          const int8_t step=int(bool(edge&Right))-int(bool(edge&Left));
          if(step){p.rot=rotatePiece(holding,p.rot,step);moves++;redraw();}
          else if(edge&(Up|Down)){p.rot=flipPiece(holding,p.rot);moves++;redraw();}
        }else{
          const auto x=p.x,y=p.y;moveClamped(p.x,p.y,1);
          cursorX=p.x;cursorY=p.y;
          if(x!=p.x||y!=p.y){moves++;redraw();}
          if(edge&B){
            redraw();
            // Like upstream, a piece may be put back in the side tray; the
            // puzzle is solved only when every placement fits and every socket is filled.
            holding=-1;
            if(!bad&&filled==needed){
                if(stage+1==stageCount)complete=true;else if(unlocked<stage+2)unlocked=stage+2;
                state=Clear;
            }else state=Free;
          }
        }
        break;
      }
      case Exit: if(edge&A)state=LevelSelect;else if(edge&B)state=Free;break;
      case Clear:
        if(edge&B)state=LevelSelect;else if(edge&A){if(stage+1==stageCount)state=Complete;else{stage++;beginLevel();}}
        break;
      case Complete: if(edge&(A|B))state=Title;break;
    }
}
extern "C" int joinery_read(int i){
    switch(i){
      case 0:return state;case 1:return stage+1;case 2:return unlocked;case 3:return cursorX;case 4:return cursorY;
      case 5:return holding;case 6:return bad;case 7:return moves;case 8:return filled;case 9:return needed;
      case 10:return complete;case 11:return nActive;case 12:return revision;case 13:return stageCount;
      case 14:return fitMask;
    }
    if(i>=16&&i<46){
      const auto found=(i-16)/3,field=(i-16)%3;const auto& k=pieceAry[found];
      return field==0?k.x:field==1?k.y:k.rot;
    }
    if(i>=64&&i<64+BOARD_W*BOARD_H)return drawLayer[i-64];
    if(i>=256&&i<256+BOARD_W*BOARD_H)return plotTarget[i-256];
    return 0;
}
