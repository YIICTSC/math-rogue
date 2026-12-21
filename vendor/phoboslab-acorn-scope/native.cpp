#include "acorn.hpp"
#include <cstdio>
int main(){
 char c;int a,b;
 while(std::scanf(" %c %d %d",&c,&a,&b)==3){
  if(c=='B')acorn_begin(a,b);else if(c=='T')acorn_tick(a,b);else return 2;
  for(int k=0;k<23;k++)std::printf("%s%d",k?" ":"",acorn_get(k));
  std::puts("");
 }
}
