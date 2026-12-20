#include <cstdio>
extern "C" {int sr_begin(int,int);int sr_cancel();int sr_tick(int);int sr_get(int);int sr_mark(int,int);}
int main(){
 char cmd;int a,b;
 while(std::scanf(" %c%d%d",&cmd,&a,&b)==3){
  if(cmd=='S')sr_begin(a,b);else if(cmd=='T')sr_tick(a);else if(cmd=='X')sr_cancel();
  else if(cmd=='M'){std::printf("%d\n",sr_mark(a,b));continue;}else return 1;
  for(int i=0;i<21;i++)std::printf(i==20?"%d\n":"%d,",sr_get(i));
 }
}
