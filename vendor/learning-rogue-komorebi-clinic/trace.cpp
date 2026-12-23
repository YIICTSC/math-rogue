#include <cstdio>
extern "C" {void clinic_begin(int,int);void clinic_end();int clinic_step(int,int);int clinic_get(int);}
int main(){
 int op,a,b;
 while(std::scanf("%d%d%d",&op,&a,&b)==3){
  int signal=0;
  if(op==0)clinic_begin(a,b);else if(op==1)signal=clinic_step(a,b);else if(op==2)clinic_end();else return 2;
  std::printf("%d",signal); for(int i=0;i<36;++i)std::printf(" %d",clinic_get(i));std::putchar('\n');
 }
}
