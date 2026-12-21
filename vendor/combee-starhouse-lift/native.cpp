#include <cstdio>
extern "C" void lift_begin(int,int,int);
extern "C" int lift_tick(int,int);
extern "C" int lift_get(int);
int main(){
 char k;int a,b,c;
 while(std::scanf(" %c",&k)==1){
  int phase=0;
  if(k=='b'){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 2;lift_begin(a,b,c);}
  else if(k=='t'){if(std::scanf("%d%d",&a,&b)!=2)return 2;phase=lift_tick(a,b);}
  else return 2;
  std::printf("%d",phase);
  for(int i=0;i<25;i++)std::printf(" %d",lift_get(i));
  std::puts("");
 }
}
