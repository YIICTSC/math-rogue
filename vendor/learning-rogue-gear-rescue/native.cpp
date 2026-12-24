// Native line-based trace harness; same game core as the browser.
#include <cstdio>
#include <cstdlib>
extern "C" {void gear_begin(int,int,int);int gear_tick(int);int gear_get(int);}
int main(int n,char** args){
 if(n!=4)return 2;
 gear_begin(std::atoi(args[1]),std::atoi(args[2]),std::atoi(args[3]));
 int mask,repeat;
 while(std::scanf("%d %d",&mask,&repeat)==2){
  if(repeat<0||repeat>7200)return 3;
  for(int i=0;i<repeat;i++)gear_tick(mask);
  for(int f=0;f<101;f++)std::printf(f?" %d":"%d",gear_get(f));
  std::puts("");
 }
 return 0;
}
