#include <cstdio>
extern "C" void bv_boot();
extern "C" void bv_tick(int);
extern "C" int bv_read(int);

static void trace() {
  for(int i=0;i<64;i++)std::printf("%d%s",bv_read(i),i==63?"\n":" ");
}

int main() {
  bv_boot();
  trace();
  int key;
  while(std::scanf("%d",&key)==1){
    bv_tick(key);
    trace();
  }
  return 0;
}
