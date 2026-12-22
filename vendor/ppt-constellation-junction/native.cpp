#include <stdio.h>
extern "C" void junction_begin(int stage,int trial,int hostDeadline);
extern "C" int junction_tick(int mask,int edge);
extern "C" int junction_get(int k);
int main(){
 int action,a,b,c;
 while(scanf("%d%d%d%d",&action,&a,&b,&c)==4){
  if(action==0)junction_begin(a,b,c);else junction_tick(a,b);
  for(int k=0;k<20;k++)printf("%d ",junction_get(k));
  for(int k=100;k<163;k++)printf("%d ",junction_get(k));
  for(int k=200;k<236;k++)printf("%d ",junction_get(k));
  for(int k=250;k<254;k++)printf("%d ",junction_get(k));
  for(int k=260;k<272;k++)printf("%d%c",junction_get(k),k==271?'\n':' ');
 }
}
