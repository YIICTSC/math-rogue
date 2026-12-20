#include <cstdio>
extern "C" {
 void floor_reset(unsigned,unsigned);
 void floor_tick(unsigned);
 int floor_read(unsigned);
}
int main() {
 unsigned opened, trial, count, mask;
 while (std::scanf("%u%u%u",&opened,&trial,&count)==3) {
  floor_reset(opened,trial);
  for (unsigned i=0;i<count;++i) {
   if (std::scanf("%u",&mask)!=1) return 1;
   floor_tick(mask);
   for(unsigned f=0;f<48;++f) std::printf(f?" %d":"%d", floor_read(f));
   std::puts("");
  }
 }
 return 0;
}
