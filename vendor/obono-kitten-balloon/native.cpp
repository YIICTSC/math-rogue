#include <cstdio>
extern "C" void balloon_begin(int,int,int);
extern "C" int balloon_tick(int);
extern "C" int balloon_get(int);
int main(){
 char k;int a,b,c;
 while(std::scanf(" %c",&k)==1){
  int phase=0;
  if(k=='b'){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 2;balloon_begin(a,b,c);}
  else if(k=='t'){if(std::scanf("%d",&a)!=1)return 2;phase=balloon_tick(a);}
  else return 2;
  std::printf("%d",phase);
  for(int i=0;i<22;i++)std::printf(" %d",balloon_get(i));
  std::puts("");
 }
}
