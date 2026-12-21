#include <cstdio>
extern "C" void moon_begin(int,int,int);
extern "C" int moon_tick(unsigned);
extern "C" int moon_get(int);
int main(){
 char op;int a,b,c;
 while(std::scanf(" %c",&op)==1){
  int out=0;
  if(op=='b'&&std::scanf("%d%d%d",&a,&b,&c)==3)moon_begin(a,b,c);
  else if(op=='t'&&std::scanf("%d",&a)==1)out=moon_tick(a);
  else return 1;
  std::printf("%d",out);for(int i=0;i<23;i++)std::printf(" %d",moon_get(i));std::puts("");
 }
}
