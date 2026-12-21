#include <cstdio>
#include "press.hpp"
int main(){char c;int a,b;while(std::scanf(" %c %d %d",&c,&a,&b)==3){
 if(c=='B')press_begin(a,b);else if(c=='T')press_tick(a,b);else return 2;
 for(int i=0;i<18;++i)std::printf("%s%d",i?" ":"",press_get(i));
 std::putchar('\n');
 }return 0;}
