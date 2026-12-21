#include <cstdio>
extern "C" void guide_begin(int,int,int);
extern "C" int guide_tick(int);
extern "C" int guide_get(int);
int main(){
 char k;int a,b,c;
 while(std::scanf(" %c",&k)==1){
  int phase=0;
  if(k=='b'){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 2;guide_begin(a,b,c);}
  else if(k=='t'){if(std::scanf("%d",&a)!=1)return 2;phase=guide_tick(a);}
  else return 2;
  std::printf("%d",phase);
  for(int i=0;i<35;i++)std::printf(" %d",guide_get(i));
  std::puts("");
 }
}
