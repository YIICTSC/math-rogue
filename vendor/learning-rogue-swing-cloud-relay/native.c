#include <stdio.h>
#include <stdlib.h>
void swing_begin(int,int,int);int swing_tick(int);int swing_get(int);
static void trace(void){for(int i=0;i<42;i++)printf("%d,",swing_get(i));for(int i=64;i<76;i++)printf("%d%s",swing_get(i),i==75?"\n":",");}
int main(void){char cmd;int a,b,c;while(scanf(" %c",&cmd)==1){if(cmd=='b'&&scanf("%d%d%d",&a,&b,&c)==3){swing_begin(a,b,c);trace();}else if(cmd=='t'&&scanf("%d",&a)==1){swing_tick(a);trace();}else return 1;}return 0;}
