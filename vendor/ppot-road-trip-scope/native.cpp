#include <cstdio>
extern "C" int dawn_begin(int,int,int);
extern "C" int dawn_tick(int,int);
extern "C" int dawn_get(int);
int main(){
 int op,a,b,c;
 while(std::scanf("%d%d%d%d",&op,&a,&b,&c)==4){
  if(op==0)dawn_begin(a,b,c);else dawn_tick(a,b);
  for(int k=0;k<28;++k)std::printf(k==27?"%d\n":"%d ",dawn_get(k));
 }
}
