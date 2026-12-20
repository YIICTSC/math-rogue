#include <cstdio>
extern "C" {int rl_begin(int,int);int rl_tick(int);int rl_cancel();int rl_get(int);int rl_object(int,int);}
int main(){
 char cmd;int a,b;
 while(std::scanf(" %c%d%d",&cmd,&a,&b)==3){
  if(cmd=='S')rl_begin(a,b);else if(cmd=='T')rl_tick(a);else if(cmd=='C')rl_cancel();
  if(cmd=='M')std::printf("%d\n",rl_object(a,b));
  else for(int i=0;i<24;++i)std::printf("%d%c",rl_get(i),i==23?'\n':',');
 }
}
