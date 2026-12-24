#include <cstdio>
extern "C" void star_begin(int,int);
extern "C" int star_tick(int,int);
extern "C" int star_get(int);
int main(){
  char op;int a,b;
  while(std::scanf(" %c %d %d",&op,&a,&b)==3){
    if(op=='b')star_begin(a,b);
    else if(op=='t')star_tick(a,b);
    else return 2;
    for(int n=0;n<80;++n)std::printf("%s%d",n?" ":"",star_get(n));
    std::puts("");
  }
}
