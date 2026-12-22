#include <cstdio>
extern "C" void stamp_begin(int,int,int);
extern "C" int stamp_tick(int);
extern "C" int stamp_get(int);
int main(){
 int a,b,c,d;
 while(std::scanf("%d%d%d%d",&a,&b,&c,&d)==4){
  if(a)stamp_begin(b,c,d);else stamp_tick(b);
  for(int j=0;j<23;++j)std::printf(j==22?"%d\n":"%d,",stamp_get(j));
 }
}
