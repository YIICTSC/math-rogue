#include <cassert>
#include <cstdint>
#include <cstdio>
#include "boards.h"
extern "C" void starcross_reset();
extern "C" void starcross_restore_unlock(uint32_t);
extern "C" void starcross_restore_cell(uint32_t,uint32_t);
extern "C" void starcross_finish_resume(uint32_t,uint32_t,uint32_t);
extern "C" void starcross_tick(int);
extern "C" int starcross_read(int);
static int r(int k){return starcross_read(k);}
static void tick(int k=0){starcross_tick(k);}
static void tap(int k){tick(k);tick();}
static void seek(int x,int y){
    for(int j=0;r(3)!=x&&j<16;j++)tap(2);
    for(int j=0;r(4)!=y&&j<16;j++)tap(8);
    assert(r(3)==x&&r(4)==y);
}
static void start(){starcross_reset();tap(16);tap(16);assert(r(0)==2&&r(5)==5);}
int main(){
    start();
    tap(1);tap(4);assert(r(3)==4&&r(4)==4);tap(2);tap(8);assert(r(3)==0&&r(4)==0);
    tap(32);assert(r(32)==2);tap(16);assert(r(32)==1);tap(16);assert(r(32)==0);
    tick(16);tick(16|2);tick();assert(r(32)==1&&r(33)==1&&r(3)==1);
    tick(32);tick(32|8);tick();assert(r(33)==2&&r(38)==2);
    const int moves=r(6);
    for(int i=0;i<63;i++)tick(16|32);assert(r(0)==2&&r(6)==moves);
    tick(16|32);assert(r(0)==3);tick();tap(32);assert(r(0)==2&&r(6)==moves);
    start();
    for(int level=0;level<12;level++){
        const auto& s=constellations[level];assert(r(0)==2&&r(1)==level+1&&r(5)==s.size);
        for(int y=0;y<s.size;y++)for(int x=0;x<s.size;x++)if(s.design[y]&(1<<x)){
            seek(x,y);tap(16);
        }
        assert(r(0)==4&&r(7)==2*s.size&&r(15)==r(8));
        tap(16);
    }
    assert(r(0)==5&&r(10)==1&&r(9)==12);
    starcross_reset();starcross_restore_unlock(4);tap(16);tap(16);
    starcross_restore_cell(1,2);starcross_restore_cell(2,1);starcross_restore_cell(1000,1);
    starcross_finish_resume(3,2,19);assert(r(33)==2&&r(34)==1&&r(3)==3&&r(4)==2&&r(6)==19);
    starcross_restore_cell(3,1);assert(r(35)==0);
    std::puts("PASS native original line counters/reporting, wrapped cursor, A/B hold painting, safe exit, partial resume and 12 owned layouts");
}
