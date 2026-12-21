#include <cstdio>
extern "C" void parcel_begin(int,int,int);
extern "C" int parcel_tick(unsigned,unsigned);
extern "C" int parcel_get(int);
int main(){
 char command;int a,b,c;
 while(std::scanf(" %c",&command)==1){
  int result=0;
  if(command=='b'&&std::scanf("%d%d%d",&a,&b,&c)==3)parcel_begin(a,b,c);
  else if(command=='t'&&std::scanf("%d%d",&a,&b)==2)result=parcel_tick(a,b);
  else return 1;
  std::printf("%d",result);for(int i=0;i<25;i++)std::printf(" %d",parcel_get(i));std::puts("");
 }
}
