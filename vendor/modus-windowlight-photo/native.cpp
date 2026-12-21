#include <cstdio>
extern "C" void photo_begin(int,int,int);
extern "C" int photo_tick(int,int);
extern "C" int photo_get(int);
int main(){
 char command;int a,b,c;
 while(std::scanf(" %c",&command)==1){
  int result=0;
  if(command=='b'&&std::scanf("%d%d%d",&a,&b,&c)==3)photo_begin(a,b,c);
  else if(command=='t'&&std::scanf("%d%d",&a,&b)==2)result=photo_tick(a,b);
  else return 1;
  std::printf("%d",result);for(int i=0;i<34;i++)std::printf(" %d",photo_get(i));std::puts("");
 }
}
