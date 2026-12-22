#include <cstdio>
extern "C" void escort_begin(int,int,int);
extern "C" int escort_tick(int,int),escort_get(int);
static void write(){
 for(int i=0;i<44;i++)std::printf("%s%d",i?",":"",escort_get(i));
 for(int i=0;i<84;i++)std::printf(",%d",escort_get(100+i));
 std::putchar('\n');
}
int main(){
 char cmd;int a,b,c;
 while(std::scanf(" %c",&cmd)==1){
  if(cmd=='B'&&std::scanf("%d%d%d",&a,&b,&c)==3)escort_begin(a,b,c);
  else if(cmd=='S'&&std::scanf("%d%d",&a,&b)==2)escort_tick(a,b);
  else return 1;
  write();
 }
}
