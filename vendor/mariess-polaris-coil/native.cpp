#include <cstdio>
extern "C" void coil_begin(int,int,int);
extern "C" int coil_tick(int,int);
extern "C" int coil_get(int);
int main(){
 char command;int a,b,c;
 while(std::scanf(" %c",&command)==1){
  int result=0;
  if(command=='b'&&std::scanf("%d%d%d",&a,&b,&c)==3)coil_begin(a,b,c);
  else if(command=='t'&&std::scanf("%d%d",&a,&b)==2)result=coil_tick(a,b);
  else return 1;
  std::printf("%d",result);for(int i=0;i<34;i++)std::printf(" %d",coil_get(i));std::puts("");
 }
}
