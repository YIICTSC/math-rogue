#include <cstdio>
extern "C" void ice_begin(int,int,int);
extern "C" int ice_tick(int,int),ice_get(int);
static void write(){
 for(int i=0;i<25;i++)std::printf("%s%d",i?",":"",ice_get(i));
 for(int i=0;i<36;i++)std::printf(",%d",ice_get(100+i));
 std::putchar('\n');
}
int main(){
 char cmd;int a,b,c;
 while(std::scanf(" %c",&cmd)==1){
  if(cmd=='B'&&std::scanf("%d%d%d",&a,&b,&c)==3)ice_begin(a,b,c);
  else if(cmd=='S'&&std::scanf("%d%d",&a,&b)==2)ice_tick(a,b);
  else return 1;
  write();
 }
}
