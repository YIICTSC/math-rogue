#include <cstdio>
extern "C" void hall_begin(int,int,int);
extern "C" int hall_tick(int,int);
extern "C" int hall_get(int);
int main(){
 int op,a,b,c;
 while(std::scanf("%d%d%d%d",&op,&a,&b,&c)==4){
  if(op==0)hall_begin(a,b,c);else hall_tick(a,b);
  for(int i=0;i<22;i++)std::printf(i==21?"%d\n":"%d,",hall_get(i));
 }
}
