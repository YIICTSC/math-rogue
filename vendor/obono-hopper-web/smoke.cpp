#include <cmath>
#include <cassert>
#include <cstdio>
extern "C" double host_sin(double x){return std::sin(x);}
extern "C" double host_cos(double x){return std::cos(x);}
extern "C" double host_atan2(double y,double x){return std::atan2(y,x);}
extern "C" void hopper_reset(unsigned int);
extern "C" void hopper_tick(int);
extern "C" int hopper_read(int);
int main(){
 hopper_reset(23);assert(hopper_read(0)==0);
 int initial=0;while(hopper_read(0)==0&&initial++<240)hopper_tick(0);
 assert(hopper_read(0)==1&&hopper_read(5)>0);
 const int x=hopper_read(3),y=hopper_read(4);
 hopper_tick(1);assert(hopper_read(3)<x&&hopper_read(4)==y);
 hopper_tick(0);
 for(int i=0;i<25;i++)hopper_tick(2|4);
 assert(hopper_read(3)>0&&hopper_read(4)<0);
 hopper_tick(16);assert(hopper_read(0)==4);
 const int frame=hopper_read(7);for(int i=0;i<24;i++)hopper_tick(16);assert(hopper_read(7)==frame);
 hopper_tick(0);hopper_tick(32);assert(hopper_read(0)==1);
 int elapsed=0;while(hopper_read(0)!=3&&elapsed++<9000)hopper_tick(2);
 assert(hopper_read(0)==3);hopper_tick(0);hopper_tick(16);assert(hopper_read(0)==0);
 std::printf("PASS source core: greeting %d frames, auto-spring, held diagonal, pause/resume edge, fall and retry\n",initial);
}