#include <cstdio>
extern "C" { int sp_start(int,int);int sp_tick(int);int sp_get(int);int sp_cell(int,int);int sp_release(); }
int main(){
 char cmd;int a,b;
 while(std::scanf(" %c %d %d",&cmd,&a,&b)==3){
  if(cmd=='s')sp_start(a,b);else if(cmd=='r')sp_release();else sp_tick(a);
  for(int i=0;i<17;++i)std::printf("%d,",sp_get(i));
  for(int y=0;y<5;++y)for(int x=0;x<7;++x)std::printf("%d,",sp_cell(x,y));
  std::putchar('\n');
 }
}
