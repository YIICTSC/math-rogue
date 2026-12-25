#include <cstdio>
extern "C" void reaper_begin(int,int,int);
extern "C" int reaper_tick(int,int);
extern "C" int reaper_get(int);
int main(){char c;int a,b,d;while(std::scanf(" %c",&c)==1){
 if(c=='b'){if(std::scanf("%d%d%d",&a,&b,&d)!=3)return 2;reaper_begin(a,b,d);}
 else if(c=='t'){if(std::scanf("%d%d",&a,&b)!=2)return 2;reaper_tick(a,b);}
 else return 2;
 for(int i=0;i<54;i++)std::printf("%s%d",i?",":"",reaper_get(i));
 std::puts("");
}return 0;}
