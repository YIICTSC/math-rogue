#include <stdio.h>
void wind_begin(int,int,int);int wind_tick(int,int);int wind_get(int);
int main(void){int op,a,b,c;while(scanf("%d %d %d %d",&op,&a,&b,&c)==4){if(op==0)wind_begin(a,b,c);else wind_tick(a,b);for(int k=0;k<58;k++)printf("%s%d",k?" ":"",wind_get(k));puts("");}return 0;}
