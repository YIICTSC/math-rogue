#include <stdio.h>
void sigil_begin(int,int,int); int sigil_tick(int,int); int sigil_get(int);
int main(void){
 int stage,trial,host,held,edge; char op;
 while(scanf(" %c",&op)==1){
  if(op=='b'){if(scanf("%d%d%d",&stage,&trial,&host)!=3)return 1;sigil_begin(stage,trial,host);}
  else if(op=='t'){if(scanf("%d%d",&held,&edge)!=2)return 1;sigil_tick(held,edge);}
  else return 2;
  for(int i=0;i<77;i++)printf("%s%d",i?",":"",sigil_get(i));puts("");
 }return 0;
}
