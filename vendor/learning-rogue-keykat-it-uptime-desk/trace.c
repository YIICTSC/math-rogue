#include <stdio.h>
void uptime_begin(int,int,int);
int uptime_tick(int);
void uptime_end(void);
int uptime_get(int);
int main(void){
 int op,a,b,c,i,ret;
 while(scanf("%d %d %d %d",&op,&a,&b,&c)==4){
  ret=0;
  if(op==0)uptime_begin(a,b,c);
  else if(op==1)ret=uptime_tick(a);
  else if(op==2)uptime_end();
  else return 2;
  printf("%d",ret);for(i=0;i<56;i++)printf(" %d",uptime_get(i));puts("");
 }
 return 0;
}
