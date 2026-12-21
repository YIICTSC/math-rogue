#include <cstdio>
extern "C" void moss_begin(int,int,int);
extern "C" int moss_tick(int,int);
extern "C" int moss_get(int);
int main(){
 int op,a,b,c;
 while(std::scanf("%d%d%d%d",&op,&a,&b,&c)==4){
  if(op==0)moss_begin(a,b,c);else moss_tick(a,b);
  for(int i=0;i<21;i++)std::printf(i==20?"%d\n":"%d,",moss_get(i));
 }
}
