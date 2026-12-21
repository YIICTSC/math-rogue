#include <cstdio>
extern "C" void lift_begin(int,int,int);
extern "C" int lift_tick(int);
extern "C" int lift_get(int);
int main(){
 int op,a,b,c,status=0;
 while(std::scanf("%d",&op)==1){
  if(op==0){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 1;lift_begin(a,b,c);status=0;}
  else if(op==1){if(std::scanf("%d",&a)!=1)return 2;status=lift_tick(a);}
  else return 3;
  std::printf("%d",status);
  for(int n=0;n<76;n++)std::printf(",%d",lift_get(n));
  std::puts("");
 }
}
