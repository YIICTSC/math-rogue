#include <cstdio>
extern "C" void heart_begin(int,int,int);
extern "C" int heart_tick(int);
extern "C" int heart_get(int);
int main(){
 int op,a,b,c;
 while(std::scanf("%d",&op)==1){
  if(op==0){if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 2;heart_begin(a,b,c);}
  else {if(std::scanf("%d",&a)!=1)return 2;heart_tick(a);}
  for(int i=0;i<71;i++)std::printf("%s%d",i?" ":"",heart_get(i));
  std::printf("\n");
 }
}
