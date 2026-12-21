#include <cstdio>
extern "C" int span_begin(int,int);
extern "C" int span_tick(int);
extern "C" void span_cancel();
extern "C" int span_get(int);
int main(){
 int op,a,b;
 while(std::scanf("%d%d%d",&op,&a,&b)==3){
  if(op==0)span_begin(a,b);
  else if(op==1)span_tick(a);
  else if(op==2)span_cancel();
  else return 2;
  for(int i=0;i<19;++i)std::printf("%d%c",span_get(i),i==18?'\n':' ');
 }
}
