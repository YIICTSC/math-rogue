#include <cstdio>
extern "C" void shelf_begin(int,int);
extern "C" int shelf_tick(int,int);
extern "C" int shelf_get(int);
int main(){
  int op,a,b;
  while(std::scanf("%d %d %d",&op,&a,&b)==3){
    if(op==0)shelf_begin(a,b);else shelf_tick(a,b);
    for(int i=0;i<92;++i)std::printf("%s%d",i?",":"",shelf_get(i));
    std::puts("");
  }
}
