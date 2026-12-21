#include <cstdio>
extern "C" void lantern_begin(int,int,int);
extern "C" int lantern_tick(unsigned);
extern "C" int lantern_get(int);
int main(){
  char command;int a,b,c;
  while(std::scanf(" %c",&command)==1){
    int effect=0;
    if(command=='b'&&std::scanf("%d%d%d",&a,&b,&c)==3)lantern_begin(a,b,c);
    else if(command=='t'&&std::scanf("%d",&a)==1)effect=lantern_tick(static_cast<unsigned>(a));
    else return 1;
    std::printf("%d",effect);
    for(int i=0;i<58;i++)std::printf(" %d",lantern_get(i));
    std::puts("");
  }
}
