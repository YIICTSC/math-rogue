#include <cassert>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <set>
#include <string>
#include "edition.h"
extern "C" void waternet_reset(uint32_t);
extern "C" void waternet_restore(uint32_t);
extern "C" void waternet_restore_track(uint32_t,uint32_t);
extern "C" void waternet_tick(int);
extern "C" void waternet_cancel_input();
extern "C" int waternet_read(int);
extern "C" int waternet_test_move(int);
extern "C" int waternet_test_cell(int);
static int r(int id){return waternet_read(id);}
static void tap(int k){waternet_tick(k);waternet_tick(0);}
static void repeat(int k,int n){for(int i=0;i<n;i++)tap(k);}
static void choose(uint32_t seed,int mode,int diff){
    waternet_reset(seed);tap(16);repeat(2,mode);tap(16);repeat(diff<2?1:2,std::abs(diff-2));tap(16);
    assert(r(0)==3&&r(12)==mode&&r(13)==diff&&r(3)==1);
    tap(16);assert(r(0)==4&&r(7)<r(1)*r(2));
}
static void moveCursor(int x,int y){
    const int margin=r(12)?1:0;
    assert(x>=-margin && x<r(1)+margin&&y>=-margin&&y<r(2)+margin);
    int dx=x-r(4),dy=y-r(5);
    repeat(dx>=0?2:1,std::abs(dx));repeat(dy>=0?8:4,std::abs(dy));
    assert(r(4)==x&&r(5)==y);
}
static void solve(){
    const int w=r(1),h=r(2);
    int openings=0;
    for(int i=0;i<w*h;i++){
        const int v=waternet_test_cell(i);assert(v>=0&&v<15);
        if(i<w)assert(v&1);
        if(i%w==0)assert(v&8);
        if(i%w+1==w)assert(v&2);
        if(i>=w*(h-1))assert(v&4);
        if(i%w+1<w)assert(bool(v&2)==bool(waternet_test_cell(i+1)&8));
        if(i<w*(h-1))assert(bool(v&4)==bool(waternet_test_cell(i+w)&1));
        for(int dir=0;dir<4;dir++)if(!(v&(1<<dir)))openings++;
    }
    assert(openings==(w*h-1)*2);
    for(int j=0;r(0)==4&&waternet_test_move(j)>=0;j++){
        const int m=waternet_test_move(j);
        moveCursor((m&15)-1,((m>>4)&15)-1);
        for(int i=0;i<m>>8&&r(0)==4;i++)tap(16);
    }
    assert(r(0)==6&&r(7)==w*h&&r(9)==r(3)&&r(6)>0);
}
int main(int argc,char**){
    // Export independent smoke fixture sequences only from test binary.
    if(argc>1){
        for(int mode=0;mode<3;mode++)for(int difficulty=0;difficulty<6;difficulty++) {
            choose(31,mode,difficulty);
            std::printf("%d/%d:",mode,difficulty);
            for(int i=0;waternet_test_move(i)>=0;i++)std::printf("%d,",waternet_test_move(i));
            std::puts("");
        }
        return 0;
    }
    for(uint8_t i=0;i<49;i++)level[i]=i;
    moveBlockRight(14);assert(level[14]==20&&level[15]==14);
    moveBlockLeft(20);for(uint8_t i=0;i<49;i++)assert(level[i]==i);
    moveBlockDown(5);assert(level[5]==47&&level[12]==5);
    moveBlockUp(47);for(uint8_t i=0;i<49;i++)assert(level[i]==i);
    for(uint8_t k=0;k<16;k++){
        level[24]=k;for(int i=0;i<4;i++)rotateBlock(24);assert(level[24]==k);
    }
    choose(31,0,2);
    waternet_tick(16);waternet_tick(16);assert(r(6)==0);
    waternet_tick(0);assert(r(6)==1);
    waternet_tick(16);waternet_cancel_input();waternet_tick(0);assert(r(6)==1);
    repeat(1,4);assert(r(4)==6&&r(6)==1);
    uint8_t before[49];for(int i=0;i<49;i++)before[i]=r(32+i);
    tap(32);assert(r(0)==5);tap(16);assert(r(0)==4&&r(6)==1);
    for(int i=0;i<49;i++)assert(before[i]==r(32+i));
    tap(32);tap(32);assert(r(0)==3);tap(16);assert(r(6)==0&&r(4)==3&&r(5)==3);

    choose(31,1,2);
    tap(16);assert(r(6)==0); // pipes won't rotate in SLIDE
    moveCursor(-1,-1);tap(16);assert(r(6)==0); // no action on a diagonal bezel corner
    tap(1);assert(r(4)==r(1)); // wrap through both arrows
    moveCursor(-1,0);tap(16);assert(r(6)==1); // a real row move
    moveCursor(0,r(2));tap(16);assert(r(6)==2); // a real column move
    choose(31,2,2);
    tap(16);moveCursor(0,-1);tap(16);assert(r(6)==2); // both commands in ROSLID

    int wins=0;
    for(uint32_t seed=0;seed<24;seed++){
        for(int mode=0;mode<3;mode++)for(int d=0;d<6;d++){
            choose(seed,mode,d);
            std::set<std::string> boards;
            const int n=d==5?12:waterStageCount;
            for(int stage=1;stage<=n;stage++){
                if(d<5){
                    assert(r(3)==stage&&r(1)==waterAreas[d][0]-(mode?2:0)&&r(2)==waterAreas[d][1]-(mode?2:0));
                    assert(r(8)==stage&&r(11)==waterStageCount);
                }else {
                    assert(r(14)==stage&&r(11)==0&&r(8)==1);
                }
                std::string board;
                for(int i=0;i<r(1)*r(2);i++)board+=char('a'+(r(32+i)&15));
                boards.insert(board);
                solve();wins++;
                if(d<5)assert(r(16+mode*5+d)==stage+1);
                if(d<5&&stage==waterStageCount)assert(r(15)==1);
                tap(16);assert(r(0)==(d<5&&stage==waterStageCount?7:4));
            }
            assert(int(boards.size())>=n-1); // distinct boards in every individual track
        }
    }
    waternet_reset(31);waternet_restore(3);waternet_restore_track(11,25);
    assert(r(18)==3&&r(27)==25&&r(26)==1&&r(28)==1);
    tap(16);repeat(2,2);tap(16);tap(1);tap(16);
    assert(r(12)==2&&r(13)==1&&r(8)==25);
    repeat(2,24);tap(16);assert(r(3)==25&&r(6)==0);
    solve();tap(16);assert(r(0)==7);
    std::printf("PASS %d native solved boards: 3 modes x 5 difficulty tracks x 25 levels plus Random, edges, no cross-track unlock, no reused active board\n",wins);
}
