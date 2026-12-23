// Standalone native parity bridge; no game UI or media.
#include <cstdio>
#include "core.cpp"
int main(){
 int op=0,a=0,b=0;
 while(std::scanf("%d%d%d",&op,&a,&b)==3){
  if(op==0)fd_begin(a,b);
  else if(op==1)fd_step(a);
  else if(op==2){std::printf("%d\n",fd_cell(a));continue;}
  else if(op==3){std::printf("%d\n",fd_marker(a));continue;}
  for(int i=0;i<11;i++)std::printf("%d,",fd_get(i));
  for(int i=0;i<2;i++)for(int j=0;j<6;j++)std::printf("%d,",fd_gate(i,j));
  std::printf("%d\n",fd_score());
 }
}
