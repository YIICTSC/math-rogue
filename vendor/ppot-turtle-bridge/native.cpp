#include <cstdio>
extern "C" {int lp_begin(int,int);int lp_tick(int);int lp_cancel();int lp_get(int);int lp_deck(int,int,int);}
int main(){
 char cmd;int a,b,d;
 while(std::scanf(" %c%d%d%d",&cmd,&a,&b,&d)==4){
  if(cmd=='S')lp_begin(a,b);else if(cmd=='T')lp_tick(a);else if(cmd=='C')lp_cancel();
  if(cmd=='M')std::printf("%d\n",lp_deck(a,b,d));
  else for(int i=0;i<32;++i)std::printf("%d%c",lp_get(i),i==31?'\n':',');
 }
}
