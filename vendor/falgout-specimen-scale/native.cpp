#include <cstdio>
extern "C" void scale_begin(int,int,int);
extern "C" int scale_tick(int,int);
extern "C" int scale_get(int);
int main(){
 char k;int a,b,c;
 while(std::scanf(" %c",&k)==1){
  int phase=0;
  if(k=='b'){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 2;scale_begin(a,b,c);}
  else if(k=='t'){if(std::scanf("%d%d",&a,&b)!=2)return 2;phase=scale_tick(a,b);}
  else return 2;
  std::printf("%d",phase);
  for(int i=0;i<26;i++)std::printf(" %d",scale_get(i));
  std::puts("");
 }
}
