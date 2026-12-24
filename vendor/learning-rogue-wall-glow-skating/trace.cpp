#include <cstdio>
extern "C" {void skate_begin(int,int);void skate_end();int skate_step(int,int);int skate_get(int);}
int main(){
 int op,a,b;
 while(std::scanf("%d%d%d",&op,&a,&b)==3){
  int signal=0;
  if(op==0)skate_begin(a,b);else if(op==1)signal=skate_step(a,b);else if(op==2)skate_end();else return 2;
  std::printf("%d",signal);for(int i=0;i<25;++i)std::printf(" %d",skate_get(i));std::putchar('\n');
 }
}
