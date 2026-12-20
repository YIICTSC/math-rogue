#include <cstdio>
extern "C" {int rh_start(int,int,int);int rh_step(int);int rh_get(int);}
int main(){
 char cmd;int a,b,c;
 while(scanf(" %c%d%d%d",&cmd,&a,&b,&c)==4){
  if(cmd=='r')rh_start(a,b,c);else if(cmd=='t')rh_step(a);
  for(int i=0;i<20;++i)printf("%d,",rh_get(i));
  puts("");
 }
}
