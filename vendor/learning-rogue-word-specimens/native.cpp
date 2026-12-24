#include <cstdio>
extern "C" void words_begin(int,int,int);
extern "C" int words_tick(int,int);
extern "C" int words_get(int);
int main(){
  int action,a,b,c;
  while(std::scanf("%d %d %d %d",&action,&a,&b,&c)==4){
    if(action==0)words_begin(a,b,c);else words_tick(a,b);
    for(int i=0;i<59;++i)std::printf("%s%d",i?",":"",words_get(i));
    std::puts("");
  }
}
