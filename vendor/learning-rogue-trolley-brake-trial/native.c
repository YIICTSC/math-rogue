#include <stdio.h>
void trolley_begin(int,int,int);int trolley_tick(int);int trolley_get(int);
static void trace(void){for(int i=0;i<38;i++)printf("%d%s",trolley_get(i),i==37?"\n":",");}
int main(void){char c;int a,b,d;while(scanf(" %c",&c)==1){if(c=='b'&&scanf("%d%d%d",&a,&b,&d)==3){trolley_begin(a,b,d);trace();}else if(c=='t'&&scanf("%d",&a)==1){trolley_tick(a);trace();}else return 1;}return 0;}
