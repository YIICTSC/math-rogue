#pragma once
#include "portable.h"
#include "boards.h"

// New Learning Rogue world/boards. An inverse exists for every performed move.
// The only game action and connectivity primitives are the pinned MIT functions.
struct WaterMove {int8_t x,y;uint8_t count;};
constexpr uint8_t waterStageCount=25, waterTrackCount=15, waterMaxScramble=48;
constexpr uint8_t waterAreas[5][2]={{5,5},{6,6},{7,7},{8,8},{10,8}};
inline uint32_t waterRand(uint32_t& seed){
    seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return seed;
}
inline uint8_t waterWrap(int p,int bound,int pad=0){
    return uint8_t(p < -pad ? bound+pad-1 : p >= bound+pad ? -pad : p);
}
inline bool waterAction(WaterMove m,uint8_t mode){
    const bool realX=m.x>=0&&m.x<boardWidth,realY=m.y>=0&&m.y<boardHeight;
    if(realX&&realY&&mode!=1){rotateBlock(m.x+m.y*boardWidth);return true;}
    if(mode==0)return false;
    if(realX&&m.y==-1){moveBlockDown(m.x);return true;}
    if(realX&&m.y==boardHeight){moveBlockUp(m.x+boardSize-boardWidth);return true;}
    if(realY&&m.x==-1){moveBlockRight(m.y*boardWidth);return true;}
    if(realY&&m.x==boardWidth){moveBlockLeft(m.y*boardWidth+boardWidth-1);return true;}
    return false;
}
inline WaterMove waterInvert(WaterMove m){
    if(m.x==-1)m.x=boardWidth;
    else if(m.x==boardWidth)m.x=-1;
    else if(m.y==-1)m.y=boardHeight;
    else if(m.y==boardHeight)m.y=-1;
    else m.count=4-m.count;
    return m;
}
inline void waterGrow(uint8_t mode,uint8_t difficulty,uint32_t serial,uint32_t& rng){
    if(difficulty<5){
        const auto& dims=waterAreas[difficulty];
        boardWidth=dims[0];boardHeight=dims[1];
    }else {
        boardWidth=5+waterRand(rng)%6;boardHeight=5+waterRand(rng)%4;
    }
    if(mode){boardWidth-=2;boardHeight-=2;}
    boardSize=boardWidth*boardHeight;
    startPos=boardWidth/2+(boardHeight/2)*boardWidth;
    if(mode==0 && difficulty==2 && serial<=3){
        for(uint8_t i=0;i<boardSize;i++)level[i]=authoredWaterBoards[serial-1][i];
        return;
    }
    // Rooted growing tree via a weighted randomized frontier; coast, orchard,
    // terraces, winter beds and evening reservoir get distinct directional bias.
    for(uint8_t i=0;i<boardSize;i++)level[i]=15;
    uint8_t frontier[maxBoardSize];frontier[0]=startPos;
    uint8_t count=1;bool root=true;
    constexpr int8_t dx[4]={0,1,0,-1},dy[4]={-1,0,1,0};
    const uint8_t style=(serial-1)/5%5;
    while(count){
        uint8_t pos=waterRand(rng)%count;
        if(style==1&&count>1&&waterRand(rng)%3)pos=count-1;
        if(style==3&&count>1&&waterRand(rng)%3)pos=0;
        const uint8_t a=frontier[pos],x=a%boardWidth,y=a/boardWidth;
        uint8_t possible[4],n=0;
        for(uint8_t d=0;d<4;d++){
            const int nx=x+dx[d],ny=y+dy[d];
            if(nx<0||ny<0||nx>=boardWidth||ny>=boardHeight)continue;
            if(level[nx+ny*boardWidth]==15&&(!root||nx+ny*boardWidth!=startPos))possible[n++]=d;
        }
        if(!n){
            // Reverse-safe stable removal so style 3 actually grows older branches.
            for(uint8_t j=pos;j+1<count;j++)frontier[j]=frontier[j+1];
            count--;continue;
        }
        uint8_t d=possible[waterRand(rng)%n];
        if(n>1&&(style==2||style==4)&&waterRand(rng)%4) {
            const bool preferredHorizontal=style==2;
            for(uint8_t q=0;q<n;q++)if(bool(possible[q]&1)==preferredHorizontal){d=possible[q];break;}
        }
        const uint8_t b=uint8_t(x+dx[d]+(y+dy[d])*boardWidth);
        level[a]&=uint8_t(~(1u<<d));level[b]&=uint8_t(~(1u<<((d+2)%4)));
        root=false;frontier[count++]=b;
    }
}
inline uint8_t waterScramble(uint8_t mode,uint8_t difficulty,uint32_t serial,uint32_t& rng,WaterMove* record){
    const uint8_t stage=(serial-1)%waterStageCount;
    uint8_t n=0;
    auto perform=[&](WaterMove m){
        for(uint8_t j=0;j<m.count;j++)waterAction(m,mode);
        record[n++]=m;
    };
    if(mode==0 && difficulty==2 && serial<=3){
        // Retain the hand-authored prototype’s first three Normal layouts.
        const uint8_t amounts[3]={8,14,20};uint8_t order[49];
        for(uint8_t i=0;i<boardSize;i++)order[i]=i;
        for(uint8_t i=0;i<boardSize&&n<amounts[stage];i++){
            const uint8_t j=i+waterRand(rng)%(boardSize-i),at=order[j];
            order[j]=order[i];order[i]=at;
            const uint8_t before=level[at];
            rotateBlock(at);if(level[at]==before)continue;
            uint8_t turns=1+waterRand(rng)%3;
            for(uint8_t t=1;t<turns;t++)rotateBlock(at);
            if(level[at]==before){rotateBlock(at);++turns;}
            record[n++]={int8_t(at%boardWidth),int8_t(at/boardWidth),turns};
        }
        return n;
    }
    const uint8_t layer=difficulty==5?2:difficulty;
    const uint8_t rotateLimit=(mode==0?4:2)+layer+(stage/3),slideLimit=2+layer+stage/3;
    if(mode){
        for(uint8_t i=0;i<slideLimit;i++){
            // Alternating row and column shifts ensures each board trains both
            // axes. Adjacent opposite directions on the same strip are avoided.
            const bool col=(i+serial)%2==0,plus=(waterRand(rng)&1)!=0;
            const uint8_t q=waterRand(rng)%(col?boardWidth:boardHeight);
            perform(col?WaterMove{int8_t(q),int8_t(plus?boardHeight:-1),1}
                       :WaterMove{int8_t(plus?boardWidth:-1),int8_t(q),1});
            if(mode==2&&i<rotateLimit){
                const uint8_t at=waterRand(rng)%boardSize;
                perform({int8_t(at%boardWidth),int8_t(at/boardWidth),uint8_t(1+waterRand(rng)%3)});
            }
        }
    }
    if(mode==0){
        bool used[maxBoardSize]={};
        for(uint8_t i=0;i<rotateLimit;i++){
            uint8_t at=waterRand(rng)%boardSize;
            while(used[at])at=(at+1)%boardSize;
            used[at]=true;
            perform({int8_t(at%boardWidth),int8_t(at/boardWidth),uint8_t(1+waterRand(rng)%3)});
        }
    }
    return n;
}
