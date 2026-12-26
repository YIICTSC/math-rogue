#include <stdio.h>
void survey_begin(int,int,int);int survey_tick(int,int);int survey_get(int);
int main(void){int op,a,b,c;while(scanf("%d %d %d %d",&op,&a,&b,&c)==4){if(op==0)survey_begin(a,b,c);else survey_tick(a,b);for(int k=0;k<90;k++)printf("%s%d",k?" ":"",survey_get(k));puts("");}return 0;}
