#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdint>

extern "C" double host_cos(double x) {return std::cos(x);}
extern "C" void hollow_reset(uint32_t);
extern "C" void hollow_tick(int);
extern "C" int hollow_read(int);
static int rd(int i){return hollow_read(i);}
static void ticks(int n,int keys=0){for(int i=0;i<n;i++)hollow_tick(keys);}
static void boot(int seed=23) {hollow_reset(seed);ticks(119);assert(rd(0)==0);ticks(1);assert(rd(0)==1);}
static uint32_t trace(int keys) {
    boot();uint32_t v=0;
    for(int i=0;i<300;i++){
        hollow_tick(keys);
        for(int j=0;j<160;j++)v=v*31u+uint32_t(rd(j));
    }
    return v;
}
static int fail(int seed,int extra=0){
    boot(seed);
    int t=0;for(;t<8192&&rd(0)==1;t++)hollow_tick(2|extra);
    return rd(0)==2?t:0;
}
static void json(const char* name,bool first){
    printf("%s\"%s\":[",first?"":",",name);
    for(int i=0;i<160;i++)printf("%s%d",i?",":"",rd(i));
    printf("]");
}
int main(int argc,char**){
    assert(trace(0)==trace(0));
    assert(trace(0)==trace(4|8|16|32));
    assert(trace(0)==trace(1|2));
    assert(trace(0)!=trace(1)&&trace(0)!=trace(2));
    boot();
    const int x=rd(3),w=rd(13),s=rd(1),pressure=rd(7);
    ticks(200);
    assert(rd(3)==x&&rd(13)==w&&rd(1)==s&&rd(7)!=pressure);
    ticks(824);
    assert(rd(0)==1&&rd(2)==3&&rd(1)==0&&rd(14)>=4);
    ticks(17,1);assert(rd(3)<x&&rd(5)==0);
    int deathSeed=0,deathFrame=0;
    for(int seed=1;seed<90&&!deathSeed;seed++){
        deathFrame=fail(seed,16);
        if(deathFrame)deathSeed=seed;
    }
    assert(deathSeed&&rd(7)==0&&rd(14)<4);
    const int earned=rd(1);assert(earned>0&&rd(9)==earned);
    hollow_tick(16);assert(rd(0)==2); // held A is not a new edge
    hollow_tick(0);hollow_tick(16);assert(rd(0)==0&&rd(9)==earned&&rd(1)==0);
    assert(fail(deathSeed)==deathFrame);
    hollow_tick(32);assert(rd(0)==0&&rd(1)==0);
    assert(fail(deathSeed)==deathFrame);ticks(479);assert(rd(0)==2);
    ticks(1);assert(rd(0)==3);hollow_tick(16);assert(rd(0)==0);
    if(argc<=1){
        printf("PASS upstream rule core: 120-tick entry, directional-only world scroll, timed refuge/death, 480-tick return, A/B retry; trace seed=%d first-loss tick=%d score=%d\n",deathSeed,deathFrame,earned);
        return 0;
    }
    hollow_reset(deathSeed);printf("{");json("ready",true);
    ticks(120);ticks(300,2);json("play",false);
    ticks(190,2);json("pressure",false);
    assert(fail(deathSeed));json("over",false);
    ticks(480);json("return",false);printf("}\n");
}
