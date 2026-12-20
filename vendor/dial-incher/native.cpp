#include <cstdio>
extern "C" {int in_begin(int,int,int);int in_get(int);int in_tile(int,int);int in_step(int);int in_tick();}
int main(){
 char op;int a,b,c;
 while(std::scanf(" %c %d %d %d",&op,&a,&b,&c)==4){
  if(op=='s')in_begin(a,b,c);else if(op=='m')in_step(a);else if(op=='t')in_tick();
  for(int i=0;i<18;++i)std::printf("%d,",in_get(i));
  for(int y=0;y<7;++y)for(int x=0;x<15;++x)std::printf("%d,",in_tile(x,y));
  std::putchar('\n');
 }
}
