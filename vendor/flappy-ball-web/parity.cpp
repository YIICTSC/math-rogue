// Host CLI used only to compare byte-true native and WebAssembly simulation frames.
#include <cstdio>
extern "C" void fb_boot(unsigned int seed, int silence);
extern "C" void fb_tick(int mask);
extern "C" int fb_read(int index);
int main(){
  int action;unsigned int seed;int mute;
  while(std::scanf("%d",&action)==1){
    if(action<0){if(std::scanf("%u %d",&seed,&mute)!=2)return 2;fb_boot(seed,mute);}
    else {fb_tick(action);}
    for(int i=0;i<26;i++)std::printf(i==25?"%d\n":"%d ",fb_read(i));
  }
}
