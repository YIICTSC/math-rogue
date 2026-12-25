#include <stdio.h>
void wheel_begin(int,int,int); int wheel_tick(int,int); int wheel_get(int);
int main(void){
 int stage,short_mode,host,held,edge; char op;
 while(scanf(" %c",&op)==1){
  if(op=='b'){if(scanf("%d%d%d",&stage,&short_mode,&host)!=3)return 1;wheel_begin(stage,short_mode,host);}
  else if(op=='t'){if(scanf("%d%d",&held,&edge)!=2)return 1;wheel_tick(held,edge);}
  else return 2;
  for(int i=0;i<37;i++)printf("%s%d",i?",":"",wheel_get(i));puts("");
 }return 0;
}
