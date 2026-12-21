#include <cstdio>
extern "C" void echo_begin(int,int,int);
extern "C" int echo_tick(int,int);
extern "C" int echo_get(int);
int main(){
 char command;int a,b,c;
 while(std::scanf(" %c",&command)==1){
  int result=0;
  if(command=='b'&&std::scanf("%d%d%d",&a,&b,&c)==3)echo_begin(a,b,c);
  else if(command=='t'&&std::scanf("%d%d",&a,&b)==2)result=echo_tick(a,b);
  else return 1;
  std::printf("%d",result);for(int i=0;i<22;i++)std::printf(" %d",echo_get(i));std::puts("");
 }
}
