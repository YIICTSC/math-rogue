#include "lens.hpp"
#include <cstdio>
int main(){
 char cmd;int a,b;
 while(std::scanf(" %c %d %d",&cmd,&a,&b)==3){
  if(cmd=='B')lens_begin(a,b);else if(cmd=='C')lens_cancel();else if(cmd=='T')lens_tick(a,b);else return 2;
  for(int i=0;i<20;i++)std::printf("%s%d",i?" ":"",lens_get(i));
  std::puts("");
 }
}
