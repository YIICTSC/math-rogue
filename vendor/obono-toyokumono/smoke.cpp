#include <cassert>
#include <cstdio>
#include <cstdint>
#include <initializer_list>
extern "C" void toyokumono_reset(uint32_t);
extern "C" void toyokumono_restore_best(uint32_t);
extern "C" void toyokumono_tick(int);
extern "C" int toyokumono_read(int);
static int r(int i){return toyokumono_read(i);}
static void tick(int n=0){toyokumono_tick(n);}
static void many(int n,int mask=0){for(int i=0;i<n;i++)tick(mask);}
static void start(){
    toyokumono_reset(31);tick(16);
    assert(r(0)==1&&r(15)==120&&r(2)==100);
    many(3,1);many(117);
    assert(r(0)==2&&r(3)==3782&&r(4)==768&&r(2)==100);
}
static int route(int frame){
    int keys=0;
    for(int t:{1,3,5,875,1325,1760,2140,2585,3005})if(frame==t)keys|=32;
    for(int t:{90,335,885,1335,1770,2150,2595,3015})if(frame>=t&&frame<t+(t==90?2:20))keys|=2;
    for(int t:{820,1270,1705,2085,2530,2950})if(frame>=t&&frame<t+20)keys|=1;
    return keys;
}
int main(){
    start();
    // Holding B is one manual cloud; passive rain timer stays true source.
    many(100,32);assert(r(2)==99&&r(13)==1);
    many(80,32);assert(r(2)==98&&r(13)>=1);
    const int before=r(7),x=r(3),water=r(60);tick(16);assert(r(0)==4);
    many(90);assert(r(7)==before+1&&r(3)==x&&r(60)==water+5);
    tick(32);assert(r(0)==2&&r(7)==before+1);

    start();bool sprout=false,waterlogged=false,damaged=false,bloom=false;
    for(int i=1;i<=3410;i++){
        const int supplies=r(2);tick(route(i));
        if(i==60)assert(r(60)==0);
        if(i==120)assert(r(60)==1079&&r(2)==97);
        if(i==324){assert(r(10)==1&&r(61)==1&&r(63)==360);sprout=true;}
        if(r(60)>=3584)waterlogged=true;
        if(r(12)&8)damaged=true;
        if(r(12)&32){
            assert(i==3409&&r(1)==3&&r(2)==supplies+6);
            int visible=0;for(int j=145;j<208;j+=2)visible+=r(j)>0;
            assert(visible>=3);bloom=true;
        }
    }
    assert(sprout&&waterlogged&&damaged&&bloom);
    std::printf("PASS real B-edge, automatic rain, 4-way movement, pause, native sprout frame 324 and bloom frame 3409 (3 score, +6 clouds, petals)\n");
    start();many(640,2);assert(r(3)>=0&&r(3)<8192);many(150,4);assert(r(4)==0);many(160,8);assert(r(4)==1599);
    // Oversupplying one plot until the source declares the run over.
    for(int j=0;j<18000&&r(0)==2;j++)tick(j%2?0:32);
    assert(r(0)==3&&r(2)==0);many(60);tick(32);assert(r(0)==1&&r(2)==100);
    toyokumono_reset(8);toyokumono_restore_best(92);assert(r(11)==92);
    std::puts("PASS original drought/oversaturation, native loss/reset, record restore and wrapped/clamped playfield");
}
