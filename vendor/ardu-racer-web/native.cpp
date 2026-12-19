#include <cstdio>
extern "C" {int ar_start(int,int);int ar_step(int,int);int ar_get(int);int ar_component(int,int,int);}
int main(){
 char cmd;int a,b;
 while(scanf(" %c%d%d",&cmd,&a,&b)==3){
   if(cmd=='r')ar_start(a,b);
   else if(cmd=='t')ar_step(a,b);
   else if(cmd=='c'){printf("%d,%d,\n",ar_component(a,b,0),ar_component(a,b,1));continue;}
   for(int i=0;i<14;++i)printf("%d,",ar_get(i));
   puts("");
 }
}
