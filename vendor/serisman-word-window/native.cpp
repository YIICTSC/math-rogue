#include <cstdio>
#include "word.hpp"
int main(){char c;int a,b;while(std::scanf(" %c %d %d",&c,&a,&b)==3){
 if(c=='B')word_begin(a,b);else if(c=='T')word_tick(a,b);else return 2;
 for(int i=0;i<20;++i)std::printf("%s%d",i?" ":"",word_get(i));
 std::putchar('\n');
 }return 0;}
