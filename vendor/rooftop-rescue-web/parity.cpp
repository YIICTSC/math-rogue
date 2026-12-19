#include <cstdio>
extern "C" void rr_boot(unsigned int seed,int best);
extern "C" void rr_tick(int mask);
extern "C" int rr_read(int n);
int main(){
 int mask,best;unsigned int seed;
 while(std::scanf("%d",&mask)==1){
  if(mask<0){if(std::scanf("%u %d",&seed,&best)!=2)return 2;rr_boot(seed,best);}
  else rr_tick(mask);
  for(int n=0;n<144;n++)std::printf(n==143?"%d\n":"%d ",rr_read(n));
 }
}
