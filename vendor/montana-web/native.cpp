#include <cstdio>
extern "C" {int mt_start(int,int,int,int);int mt_press(int);int mt_get(int);int mt_card(int);int mt_hint(int);}
int main(){
  char op;int a,b,c,d;
  while(scanf(" %c%d%d%d%d",&op,&a,&b,&c,&d)==5){
   if(op=='r')mt_start(a,b,c,d);else if(op=='p')mt_press(a);
   for(int i=0;i<12;++i)printf("%d,",mt_get(i));
   for(int i=0;i<52;++i)printf("%d,",mt_card(i));
   for(int i=0;i<52;++i)printf("%d,",mt_hint(i));
   puts("");
  }
}
