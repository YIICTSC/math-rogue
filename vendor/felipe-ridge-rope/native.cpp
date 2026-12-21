#include <cstdio>
extern "C" void rope_begin(int,int,int);
extern "C" int rope_tick(int,int);
extern "C" int rope_get(int);
int main(){
 int op,a,b,c;
 while(std::scanf("%d%d%d%d",&op,&a,&b,&c)==4){
  if(op==0)rope_begin(a,b,c);else rope_tick(a,b);
  for(int i=0;i<23;i++)std::printf(i==22?"%d\n":"%d,",rope_get(i));
 }
}
