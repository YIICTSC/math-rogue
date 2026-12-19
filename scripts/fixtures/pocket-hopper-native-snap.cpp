#include <cmath>
#include <cstdio>
#include <cstdlib>
extern "C" double host_sin(double x){return std::sin(x);}
extern "C" double host_cos(double x){return std::cos(x);}
extern "C" double host_atan2(double y,double x){return std::atan2(y,x);}
extern "C" void hopper_reset(unsigned int);
extern "C" void hopper_tick(int);
extern "C" int hopper_read(int);
static void snap(const char* name,bool first=false){
  int (*q)(int)=hopper_read;
  printf("%s\"%s\":{\"phase\":%d,\"score\":%d,\"level\":%d,\"x\":%d,\"y\":%d,\"spring\":%d,\"angle\":%d,\"floor\":[",
    first?"":",",name,q(0),q(1),q(2)+1,q(3),q(4),q(5),q(6));
  int count=0;
  for(int i=0;i<10;i++){
    int n=10+6*((q(8)+i)%10);if(!q(n))break;
    if(q(n+4)<0||q(n+5)<=0)continue;
    printf("%s{\"kind\":%d,\"position\":%d,\"x\":%d,\"y\":%d,\"z\":%d,\"size\":%d}",
      count++?",":"",q(n),q(n+1),q(n+2),q(n+3),q(n+4),q(n+5));
  }
  printf("]}");
}
int main(){
  const int seed=23;
  {
    hopper_reset(seed); printf("{"); snap("ready",true);
    for(int i=0;i<240&&hopper_read(0)==0;i++)hopper_tick(0);
    if(hopper_read(0)!=1)return 1;
    for(int i=0;i<81&&hopper_read(0)==1;i++){hopper_tick(i<15?1:i<52?2:0);}
    if(hopper_read(0)!=1){hopper_reset(seed);while(hopper_read(0)==0)hopper_tick(0);}
    snap("play");
    hopper_tick(16); if(hopper_read(0)!=4)return 2;
    snap("pause");hopper_tick(0);hopper_tick(32);
    for(int i=0;i<1200&&hopper_read(0)!=3;i++)hopper_tick(2);
    if(hopper_read(0)!=3)return 3;
    snap("loss");printf("}");
  }
}
