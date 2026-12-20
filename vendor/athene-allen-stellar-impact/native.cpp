#include <cstdio>
extern "C" {
 int st_start(int,int);int st_tick(int);int st_get(int);int st_mob(int,int);int st_pulse(int,int,int);int st_release();
}
int main(){
 char cmd;int a,b;
 while(std::scanf(" %c %d %d",&cmd,&a,&b)==3){
  if(cmd=='s')st_start(a,b);else if(cmd=='r')st_release();else st_tick(a);
  for(int i=0;i<24;++i)std::printf("%d,",st_get(i));
  for(int i=0;i<12;++i)for(int j=0;j<4;++j)std::printf("%d,",st_mob(i,j));
  for(int k=0;k<2;k++)for(int i=0;i<(k?18:17);++i)for(int j=0;j<2;j++)std::printf("%d,",st_pulse(k,i,j));
  std::putchar('\n');
 }
}
