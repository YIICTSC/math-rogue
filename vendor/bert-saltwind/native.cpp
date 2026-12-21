#include <cstdio>
extern "C" void salt_begin(int,int,int);
extern "C" int salt_tick(int,int);
extern "C" int salt_get(int);
int main(){
 int op,a,b,c;
 while(std::scanf("%d%d%d%d",&op,&a,&b,&c)==4){
  if(op==0)salt_begin(a,b,c);else salt_tick(a,b);
  for(int i=0;i<27;i++)std::printf(i==26?"%d\n":"%d,",salt_get(i));
 }
}
