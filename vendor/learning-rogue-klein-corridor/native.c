#include <stdio.h>
void klein_begin(int,int,int);int klein_tick(int,int);int klein_get(int);
int main(void){int m,a,b,c;while(scanf("%d %d %d %d",&m,&a,&b,&c)==4){if(m==0)klein_begin(a,b,c);else if(m==1)klein_tick(a,b);else return 2;for(int i=0;i<72;i++)printf("%s%d",i?" ":"",klein_get(i));puts("");}return 0;}
