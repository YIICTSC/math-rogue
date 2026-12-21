#include <cstdio>
extern "C" void postcard_begin(int,int,int);
extern "C" int postcard_tick(int);
extern "C" int postcard_get(int);
int main(){
 int op,a,b,c,status=0;
 while(std::scanf("%d",&op)==1){
  if(op==0){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 1;postcard_begin(a,b,c);status=0;}
  else if(op==1){if(std::scanf("%d",&a)!=1)return 2;status=postcard_tick(a);}
  else return 3;
  std::printf("%d",status);
  for(int n=0;n<32;n++)std::printf(",%d",postcard_get(n));
  std::puts("");
 }
}
