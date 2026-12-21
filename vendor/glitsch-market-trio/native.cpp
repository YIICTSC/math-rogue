#include <cstdio>
extern "C" void trio_begin(int,int,int);
extern "C" int trio_tick(int);
extern "C" int trio_get(int);
int main(){
 int op,a,b,c,status=0;
 while(std::scanf("%d",&op)==1){
  if(op==0){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 1;trio_begin(a,b,c);status=0;}
  else if(op==1){if(std::scanf("%d",&a)!=1)return 2;status=trio_tick(a);}
  else return 3;
  std::printf("%d",status);
  for(int n=0;n<32;n++)std::printf(",%d",trio_get(n));
  std::puts("");
 }
}
