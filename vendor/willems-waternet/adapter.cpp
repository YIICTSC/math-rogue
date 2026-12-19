#include "portable.h"
#include "boards.h"

uint8_t startPos=24,boardWidth=7,boardHeight=7,boardSize=49;
unsigned char level[maxBoardSize];
namespace {
enum State: uint8_t {Title=0,Mode,Normal,Levels,Play,Quit,Clear,Complete};
enum Key: uint8_t {Left=1,Right=2,Up=4,Down=8,A=16,B=32};
constexpr uint8_t stages=3;
State state=Title;
uint8_t held=0,stage=1,unlocked=1,lastCleared=0,cursorX=3,cursorY=3;
uint32_t moves=0,chosenSeed=1,rng=1;
uint32_t next(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return rng;}
void startLevel(){
    moves=0;cursorX=3;cursorY=3;
    for(uint8_t i=0;i<boardSize;i++)level[i]=authoredWaterBoards[stage-1][i];
    rng=chosenSeed^(uint32_t(stage)*0x9e3779b9u);if(!rng)rng=0xa341316cu;
    uint8_t order[49];for(uint8_t i=0;i<boardSize;i++)order[i]=i;
    static constexpr uint8_t scrambled[3]={8,14,20};
    uint8_t count=0;
    for(uint8_t i=0;i<boardSize&&count<scrambled[stage-1];i++){
        const uint8_t other=i+next()%(boardSize-i),at=order[other];
        order[other]=order[i];order[i]=at;
        const uint8_t prior=level[at];
        rotateBlock(at);
        if(level[at]==prior)continue;
        const uint8_t turns=next()%3;
        for(uint8_t t=0;t<turns;t++)rotateBlock(at);
        if(level[at]==prior)rotateBlock(at);
        count++;
    }
    updateConnected();
    if(isLevelDone()){
        // A known corner is a leaf on every original board. Point it outside
        // the board to retain a real, still-solvable puzzle on exceptional seeds.
        for(uint8_t i=0;i<boardSize;i++)level[i]=authoredWaterBoards[stage-1][i];
        while((level[0]&1)&&(level[0]&8))rotateBlock(0);
        updateConnected();
    }
    state=Play;
}
uint8_t wrap(uint8_t cell,int d,uint8_t width){
    const int p=int(cell)+d;
    return uint8_t(p<0?width-1:p>=width?0:p);
}
}
void* waternet_move_bytes(void *dst,const void *src,size_t n){
    auto* out=static_cast<unsigned char*>(dst);
    const auto* in=static_cast<const unsigned char*>(src);
    // Original row shift passes overlapping subranges of the same level[].
    if(out<=in){for(size_t i=0;i<n;i++)out[i]=in[i];}
    else {while(n>0){--n;out[n]=in[n];}}
    return dst;
}
extern "C" void waternet_reset(uint32_t seed){
    chosenSeed=seed;held=0;stage=1;unlocked=1;lastCleared=0;state=Title;cursorX=3;cursorY=3;moves=0;
    for(uint8_t i=0;i<boardSize;i++)level[i]=0;
}
extern "C" void waternet_restore(uint32_t value){
    if(state!=Title)return;
    unlocked=uint8_t(value<1?1:value>stages?stages:value);
}
extern "C" void waternet_cancel_input(){held=0;}
extern "C" void waternet_tick(int keys){
    const uint8_t nextKeys=uint8_t(keys&63),release=uint8_t(held&~nextKeys);held=nextKeys;
    if(!release)return;
    switch(state){
        case Title: if(release&A)state=Mode;break;
        case Mode: if(release&B)state=Title;else if(release&A)state=Normal;break;
        case Normal: if(release&B)state=Mode;else if(release&A)state=Levels;break;
        case Levels:
            if((release&Left)&&stage>1)stage--;
            if((release&Right)&&stage<unlocked)stage++;
            if(release&B)state=Normal;else if(release&A)startLevel();break;
        case Play:
            // Released edges and wrap order match the pinned ROTATE control loop.
            if(release&Down)cursorY=wrap(cursorY,1,boardHeight);
            if(release&Up)cursorY=wrap(cursorY,-1,boardHeight);
            if(release&Right)cursorX=wrap(cursorX,1,boardWidth);
            if(release&Left)cursorX=wrap(cursorX,-1,boardWidth);
            if(release&A){
                rotateBlock(cursorX+cursorY*boardWidth);
                moves++;updateConnected();
                if(isLevelDone()){
                    state=Clear;lastCleared=stage;
                    if(stage<stages&&stage>=unlocked)unlocked=stage+1;
                }
            }
            if((release&B)&&state==Play)state=Quit;break;
        case Quit:
            // B opens the original exit prompt; A resumes the same board.
            if(release&A)state=Play;else if(release&B)state=Levels;break;
        case Clear:
            if(release&A){if(stage<stages){stage++;startLevel();}else state=Complete;}
            break;
        case Complete: if(release&(A|B))state=Title;break;
    }
}
extern "C" int waternet_read(int i){
    switch(i){
      case 0:return state;case 1:return boardWidth;case 2:return boardHeight;case 3:return stage;
      case 4:return cursorX;case 5:return cursorY;case 6:return int(moves);
      case 7:{int wet=0;for(uint8_t j=0;j<boardSize;j++)if(level[j]>=16)wet++;return wet;}
      case 8:return unlocked;case 9:return lastCleared;case 10:return startPos;case 11:return stages;
    }
    if(i>=32&&i<32+boardSize)return level[i-32];
    return 0;
}
