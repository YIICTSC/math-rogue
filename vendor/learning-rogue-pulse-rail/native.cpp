#include <cstdio>
extern "C" void pulse_begin(int,int,int);
extern "C" int pulse_tick(int);
extern "C" int pulse_get(int);
int main(){int a,b,c,d;while(std::scanf("%d %d %d %d",&a,&b,&c,&d)==4){
 if(a==1)pulse_begin(b,c,d);else pulse_tick(b);
 for(int j=0;j<21;++j)std::printf(j==20?"%d\n":"%d,",pulse_get(j));
}}
