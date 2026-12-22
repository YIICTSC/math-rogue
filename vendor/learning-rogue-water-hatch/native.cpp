#include <cstdio>
extern "C" void hatch_begin(int,int,int);
extern "C" int hatch_tick(int,int);
extern "C" int hatch_get(int);
int main(){
 int cmd,a,b,c;
 while(std::scanf("%d %d %d %d",&cmd,&a,&b,&c)==4){
  if(cmd==1)hatch_begin(a,b,c);else hatch_tick(a,b);
  for(int i=0;i<27;++i)std::printf(i==26?"%d\n":"%d,",hatch_get(i));
 }
}
