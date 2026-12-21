#include "frost.hpp"
#include <cstdio>
int main(){
 char c;int a,b;
 while(std::scanf(" %c %d %d",&c,&a,&b)==3){
  if(c=='B')frost_begin(a,b);else if(c=='T')frost_tick(a);else return 2;
  for(int k=0;k<23;k++)std::printf("%s%d",k?" ":"",frost_get(k));
  std::puts("");
 }
}
