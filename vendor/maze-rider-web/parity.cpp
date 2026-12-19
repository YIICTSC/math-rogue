#include <cstdio>
extern "C" void mr_boot();
extern "C" void mr_start(int);
extern "C" void mr_tick(int);
extern "C" int mr_read(int);
int main(){int cmd,stage;while(std::scanf("%d",&cmd)==1){
  if(cmd==-1)mr_boot();
  else if(cmd==-2){if(std::scanf("%d",&stage)!=1)return 2;mr_start(stage);}
  else mr_tick(cmd);
  for(int i=0;i<222;i++)std::printf(i==221?"%d\n":"%d ",mr_read(i));
}}
