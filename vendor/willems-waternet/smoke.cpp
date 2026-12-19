#include <cassert>
#include <cstdio>
#include <cstdint>
#include "portable.h"
#include "boards.h"
extern "C" void waternet_reset(uint32_t);
extern "C" void waternet_restore(uint32_t);
extern "C" void waternet_tick(int);
extern "C" void waternet_cancel_input();
extern "C" int waternet_read(int);
static int r(int id){return waternet_read(id);}
static void tap(int k){waternet_tick(k);waternet_tick(0);}
static void play(uint32_t seed){waternet_reset(seed);for(int i=0;i<4;i++)tap(16);assert(r(0)==4&&r(1)==7&&r(2)==7&&r(3)==1&&r(6)==0&&r(7)<49);}
static void solve(int n){
    for(int i=0;i<49&&r(0)==4;i++){
        while(r(4)!=i%7)tap(2);
        while(r(5)!=i/7)tap(8);
        int limit=0;
        while((r(i+32)&15)!=authoredWaterBoards[n][i]&&limit++<4)tap(16);
        assert(limit<=3||r(0)==6);
    }
    assert(r(0)==6&&r(7)==49&&r(9)==n+1);
}
int main(){
    // Rotate and row/column cycle identities use the actual upstream functions
    // even though the first browser pilot does not expose the two shift modes.
    for(uint8_t i=0;i<49;i++)level[i]=i;
    moveBlockRight(14);assert(level[14]==20&&level[15]==14);
    moveBlockLeft(20);for(uint8_t i=0;i<49;i++)assert(level[i]==i);
    moveBlockDown(5);assert(level[5]==47&&level[12]==5);
    moveBlockUp(47);for(uint8_t i=0;i<49;i++)assert(level[i]==i);
    for(uint8_t k=0;k<16;k++){
        level[24]=k;for(int i=0;i<4;i++)rotateBlock(24);assert(level[24]==k);
    }
    play(31);
    waternet_tick(16);waternet_tick(16);assert(r(6)==0);
    waternet_tick(0);assert(r(6)==1);
    waternet_tick(16);waternet_cancel_input();waternet_tick(0);assert(r(6)==1);
    for(int i=0;i<4;i++)tap(1);
    assert(r(4)==6&&r(6)==1);
    uint8_t before[49];for(int i=0;i<49;i++)before[i]=r(32+i);
    tap(32);assert(r(0)==5);tap(16);assert(r(0)==4&&r(6)==1);
    for(int i=0;i<49;i++)assert(before[i]==r(32+i));
    tap(32);tap(32);assert(r(0)==3);tap(16);assert(r(6)==0&&r(4)==3&&r(5)==3);
    for(uint32_t seed=0;seed<128;seed++){
        play(seed);
        for(int n=0;n<3;n++){
            solve(n);
            assert(r(8)==(n<2?n+2:3));tap(16);
            assert(r(0)==(n<2?4:7));
            for(int i=0;i<49;i++)level[i]=authoredWaterBoards[n][i];
            updateConnected();assert(isLevelDone());
            if(n<2){
                // Clear/next testing needs a freshly loaded unsolved board;
                // replay it via the real selection, not by editing runtime state.
                waternet_reset(seed);waternet_restore(n+2);
                for(int j=0;j<3;j++)tap(16);
                for(int j=0;j<=n;j++)tap(2);
                tap(16);assert(r(0)==4&&r(3)==n+2);
            }
        }
    }
    puts("PASS upstream rotation, four shifts and flood completion; 384 original 7x7 emulated-input board wins");
}
