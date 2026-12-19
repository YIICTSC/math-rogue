#include <cstdio>
extern "C" void pp_boot(int mode,unsigned int seed);
extern "C" void pp_tick(int mask);
extern "C" int pp_read(int n);
int main(){
 int mask,mode;unsigned int seed;
 while(std::scanf("%d",&mask)==1){
  if(mask<0){if(std::scanf("%d %u",&mode,&seed)!=2)return 2;pp_boot(mode,seed);}
  else pp_tick(mask);
  for(int i=0;i<180;i++)std::printf(i==179?"%d\n":"%d ",pp_read(i));
 }
}
