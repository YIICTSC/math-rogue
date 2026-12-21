#include <cstdio>
extern "C" void nook_begin(int,int,int);
extern "C" int nook_tick(int);
extern "C" int nook_get(int);
int main(){
 char k;int a,b,c;
 while(std::scanf(" %c",&k)==1){
  int phase=0;
  if(k=='b'){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 2;nook_begin(a,b,c);}
  else if(k=='t'){if(std::scanf("%d",&a)!=1)return 2;phase=nook_tick(a);}
  else return 2;
  std::printf("%d",phase);
  for(int i=0;i<23;i++)std::printf(" %d",nook_get(i));
  std::puts("");
 }
}
