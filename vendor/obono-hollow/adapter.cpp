#include "game.cpp"

HollowDevice arduboy;
static uint32_t rng=1;
static unsigned best=0;
static bool atTitle=false;
static uint32_t frames=0;

int abs(int x) { return x<0?-x:x; }

// Original game uses the AVR 15-bit rand interface. Use the equivalent
// Park–Miller recurrence implemented directly with an unsigned 64-bit multiply.
// No AVR device/library or third-party implementation is embedded here.
int hollow_random15() {
    if (!rng) rng=123459876u;
    rng=(uint64_t(rng)*16807u)%2147483647u;
    return int(rng&0x7fffu);
}
uint8_t setLastScore(int value,uint32_t) {
    const unsigned current=unsigned(value);
    if(current<=best)return 1;
    best=current;return 0;
}

extern "C" void hollow_reset(uint32_t seed) {
    rng=seed%2147483647u;
    arduboy={};best=0;atTitle=false;frames=0;initGame();
}
extern "C" void hollow_tick(int keys) {
    const uint8_t next=uint8_t(keys&63);
    arduboy.pressed=uint8_t(next&~arduboy.held);arduboy.held=next;arduboy.cues=0;
    if(atTitle) {
        if(arduboy.buttonDown(A_BUTTON|B_BUTTON)) {atTitle=false;initGame();}
        return;
    }
    ++frames;
    if(updateGame())atTitle=true;
}
extern "C" int hollow_read(int i) {
    switch(i) {
        case 0:return atTitle?3:isOver?2:isStart?0:1;
        case 1:return score;
        case 2:return caveLoopCnt+1;
        case 3:return playerX;
        case 4:{
            int y=caveColumn[playerColumn].bottom + playerJump*playerMove/8 - 8;
            y=max(y+caveBaseBottom,caveColumn[playerColumn].top+caveBaseTop);
            if(y>56)y=56;
            return isOver?caveColumn[playerColumn].top+caveBaseBottom:y;
        }
        case 5:return playerDir;
        case 6:return playerMove;
        case 7:return cavePhase;
        case 8:return caveGap;
        case 9:return int(best);
        case 10:return counter;
        case 11:return int(arduboy.cues);
        case 12:return int(frames);
        case 13:return caveOffset;
        case 14:return caveColumn[playerColumn].bottom-caveColumn[playerColumn].top;
    }
    if(i<32||i>=160)return 0;
    const int pos=(i-32+caveOffset+8)%144,col=pos/8;
    const int top=caveColumn[col].top+caveBaseTop,bottom=caveColumn[col].bottom+caveBaseBottom;
    const int particle=debris[pos].t>0?calcDotY(pos):107;
    const unsigned packed=unsigned((top+128)&255)
        | (unsigned((bottom+128)&255)<<8)
        | (unsigned((particle+128)&255)<<16)
        | (unsigned(caveColumn[col].bottom-caveColumn[col].top>=4)<<24);
    return int(packed);
}
