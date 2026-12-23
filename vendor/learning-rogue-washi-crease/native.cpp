#include <cstdio>
extern "C" void washi_begin(int,int);
extern "C" int washi_tick(int,int),washi_get(int);
int main(){int op,a,b;while(std::scanf("%d%d%d",&op,&a,&b)==3){if(!op)washi_begin(a,b);else{washi_tick(a,b);for(int i=0;i<20;++i)std::printf(i?",%d":"%d",washi_get(i));std::putchar('\n');}}}
