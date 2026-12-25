#include <stdio.h>
void radical_begin(int,int,int); int radical_tick(int,int); int radical_get(int);
int main(void){
 int stage,short_mode,host,held,edge; char op;
 while(scanf(" %c",&op)==1){
  if(op=='b'){if(scanf("%d%d%d",&stage,&short_mode,&host)!=3)return 1;radical_begin(stage,short_mode,host);}
  else if(op=='t'){if(scanf("%d%d",&held,&edge)!=2)return 1;radical_tick(held,edge);}
  else return 2;
  for(int i=0;i<27;i++)printf("%s%d",i?",":"",radical_get(i));puts("");
 }return 0;
}
