#include "edition.h"
uint8_t startPos=24,boardWidth=7,boardHeight=7,boardSize=49;
unsigned char level[maxBoardSize];
namespace {
enum State:uint8_t {Title=0,Mode,ChooseDifficulty,Levels,Play,Quit,Clear,Complete};
enum Key:uint8_t {Left=1,Right=2,Up=4,Down=8,A=16,B=32};
State state=Title;
uint8_t held=0,stage=1,mode=0,difficulty=2,lastCleared=0;
int8_t cursorX=3,cursorY=3;
uint8_t progress[waterTrackCount];
uint32_t moves=0,chosenSeed=1,randomIndex=1;
#if defined(WATERLINE_TEST)
WaterMove testInverse[waterMaxScramble];uint8_t testN=0;
uint8_t testSolved[maxBoardSize];
#endif
uint8_t track(){return mode*5+difficulty;}
uint8_t maxStage(){return difficulty==5 ? 0 : waterStageCount;}
uint8_t unlocked(){if(difficulty==5)return 1;const auto n=progress[track()];return n>waterStageCount?waterStageCount:n;}
int8_t cursorStep(int a,int d,int max,int margin){
    return int8_t(waterWrap(a+d,max,margin));
}
void startLevel(){
    moves=0;
    const uint32_t serial=difficulty==5?randomIndex:stage;
    uint32_t rng=chosenSeed^(serial*0x9e3779b9u)^(uint32_t(mode)*0x2c1b3c6du);
    if(difficulty!=2)rng^=uint32_t(difficulty+1)*0x85ebca6bu;
    if(!rng)rng=0xa341316cu;
    waterGrow(mode,difficulty,serial,rng);
    cursorX=boardWidth/2;cursorY=boardHeight/2;
    uint8_t clean[maxBoardSize];
    for(uint8_t i=0;i<boardSize;i++)clean[i]=level[i];
    WaterMove record[waterMaxScramble];
    uint8_t n=waterScramble(mode,difficulty,serial,rng,record);
    updateConnected();
    if(isLevelDone()){
        // A rare scramble (symmetries) must never start solved. Rebuild the
        // solved tree and seek the first elementary move that breaks it.
        for(uint8_t i=0;i<boardSize;i++)level[i]=clean[i];
        n=0;
        for(uint8_t i=0;i<boardSize&&!n;i++){
            const WaterMove m={int8_t(i%boardWidth),int8_t(i/boardWidth),1};
            const WaterMove shift={-1,int8_t(i%boardHeight),1};
            const WaterMove use=mode==1?shift:m;
            waterAction(use,mode);updateConnected();
            if(!isLevelDone()){record[n++]=use;break;}
            for(uint8_t j=0;j<boardSize;j++)level[j]=clean[j];
        }
        if(!n){const WaterMove m={0,-1,1};waterAction(m,mode);record[n++]=m;updateConnected();}
    }
#if defined(WATERLINE_TEST)
    testN=n;
    for(uint8_t i=0;i<n;i++)testInverse[i]=waterInvert(record[n-1-i]);
    for(uint8_t i=0;i<boardSize;i++)testSolved[i]=clean[i];
#endif
    state=Play;
}
}
void* waternet_move_bytes(void *dst,const void *src,size_t n){
    auto* out=static_cast<unsigned char*>(dst);
    const auto* in=static_cast<const unsigned char*>(src);
    if(out<=in){for(size_t i=0;i<n;i++)out[i]=in[i];}
    else {while(n>0){--n;out[n]=in[n];}}
    return dst;
}
extern "C" void waternet_reset(uint32_t seed){
    chosenSeed=seed;held=0;stage=1;mode=0;difficulty=2;lastCleared=0;state=Title;randomIndex=1;
    boardWidth=7;boardHeight=7;boardSize=49;startPos=24;cursorX=3;cursorY=3;moves=0;
    for(auto& n:progress)n=1;
    for(auto& cell:level)cell=15;
}
extern "C" void waternet_restore_track(uint32_t index,uint32_t value){
    if(state==Title&&index<waterTrackCount){
        const uint8_t n=value<1?1:value>waterStageCount?waterStageCount+1:uint8_t(value);
        if(n>progress[index])progress[index]=n;
    }
}
extern "C" void waternet_restore(uint32_t value){waternet_restore_track(2,value>3?3:value);}
extern "C" void waternet_cancel_input(){held=0;}
extern "C" void waternet_tick(int keys){
    const uint8_t nextKeys=uint8_t(keys&63),release=uint8_t(held&~nextKeys);held=nextKeys;
    if(!release)return;
    const int menuStep=((release&(Down|Right))!=0)-((release&(Up|Left))!=0);
    switch(state){
        case Title: if(release&A)state=Mode;break;
        case Mode:
            mode=waterWrap(int(mode)+menuStep,3);
            if(release&B)state=Title;else if(release&A)state=ChooseDifficulty;
            break;
        case ChooseDifficulty:
            difficulty=waterWrap(int(difficulty)+menuStep,6);
            if(release&B)state=Mode;
            else if(release&A){stage=1;state=Levels;}
            break;
        case Levels:
            if(difficulty==5){if(menuStep)randomIndex++;}
            else if(menuStep==-1&&stage>1)stage--;
            else if(menuStep==1&&stage<unlocked())stage++;
            if(release&B)state=ChooseDifficulty;else if(release&A)startLevel();
            break;
        case Play:{
            const int margin=mode?1:0;
            if(release&Down)cursorY=cursorStep(cursorY,1,boardHeight,margin);
            if(release&Up)cursorY=cursorStep(cursorY,-1,boardHeight,margin);
            if(release&Right)cursorX=cursorStep(cursorX,1,boardWidth,margin);
            if(release&Left)cursorX=cursorStep(cursorX,-1,boardWidth,margin);
            if((release&A)&&waterAction({cursorX,cursorY,1},mode)){
                moves++;updateConnected();
                if(isLevelDone()){
                    state=Clear;lastCleared=stage;
                    if(difficulty!=5&&stage>=progress[track()])progress[track()]=stage+1;
                }
            }
            if((release&B)&&state==Play)state=Quit;
            break;
        }
        case Quit: if(release&A)state=Play;else if(release&B)state=Levels;break;
        case Clear:
            if(release&A){
                if(difficulty==5){randomIndex++;startLevel();}
                else if(stage<waterStageCount){stage++;startLevel();}
                else state=Complete;
            }
            break;
        case Complete: if(release&(A|B))state=Title;break;
    }
}
extern "C" int waternet_read(int i){
    switch(i){
      case 0:return state;case 1:return boardWidth;case 2:return boardHeight;case 3:return stage;
      case 4:return cursorX;case 5:return cursorY;case 6:return int(moves);
      case 7:{int wet=0;for(uint8_t j=0;j<boardSize;j++)if(level[j]>=16)wet++;return wet;}
      case 8:return unlocked();case 9:return lastCleared;case 10:return startPos;case 11:return maxStage();
      case 12:return mode;case 13:return difficulty;case 14:return int(randomIndex);
      case 15:return difficulty!=5&&progress[track()]>waterStageCount;
    }
    if(i>=16&&i<16+waterTrackCount)return progress[i-16];
    if(i>=32&&i<32+boardSize)return level[i-32];
    return 0;
}
#if defined(WATERLINE_TEST)
extern "C" int waternet_test_move(int i){
    if(i<0||i>=testN)return -1;
    const auto m=testInverse[i];return (m.x+1)|((m.y+1)<<4)|(m.count<<8);
}
extern "C" int waternet_test_cell(int i){return i>=0&&i<boardSize?testSolved[i]:-1;}
#endif
