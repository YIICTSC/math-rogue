#include <cstdio>
extern "C" void wing_begin(int,int,int);
extern "C" int wing_tick(int,int),wing_get(int);
int main(){
 char op;int a,b,c;
 while(std::scanf(" %c",&op)==1){
  if(op=='b'){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 2;wing_begin(a,b,c);}
  else if(op=='t'){if(std::scanf("%d%d",&a,&b)!=2)return 2;wing_tick(a,b);}
  else return 3;
  for(int i=0;i<32;++i)std::printf(i?" %d":"%d",wing_get(i));
  std::puts("");
 }
}
