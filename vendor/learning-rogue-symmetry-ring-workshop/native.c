#include <stdio.h>
void ring_begin(int,int);int ring_tick(int);int ring_get(int);
static void trace(void){for(int i=0;i<42;i++)printf("%d,",ring_get(i));for(int i=64;i<92;i++)printf("%d%s",ring_get(i),i==91?"\n":",");}
int main(void){char c;int a,b;while(scanf(" %c",&c)==1){if(c=='b'&&scanf("%d%d",&a,&b)==2){ring_begin(a,b);trace();}else if(c=='t'&&scanf("%d",&a)==1){ring_tick(a);trace();}else return 1;}return 0;}
