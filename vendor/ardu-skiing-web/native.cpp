#include <cstdio>
extern "C" {int sk_start(int,int);int sk_step(int);int sk_get(int);}
int main(){
 char cmd;int a,b;
 while(scanf(" %c%d%d",&cmd,&a,&b)==3){
  if(cmd=='r')sk_start(a,b);
  else if(cmd=='t')sk_step(a);
  for(int i=0;i<17;++i)printf("%d,",sk_get(i));
  puts("");
 }
}
