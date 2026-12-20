#include <iostream>
extern "C" int rb_judge(int,int,int);
extern "C" void rb_begin(int,int,int);
extern "C" void rb_tick(int);
extern "C" int rb_get(int);
extern "C" int rb_note(int,int);
int main(){char c;while(std::cin>>c){
 int a,b,e;
 if(c=='j'){std::cin>>a>>b>>e;std::cout<<rb_judge(a,b,e)<<'\n';continue;}
 if(c=='b'){std::cin>>a>>b>>e;rb_begin(a,b,e);}
 else if(c=='t'){std::cin>>a;rb_tick(a);}
 for(int i=0;i<25;++i){if(i)std::cout<<',';std::cout<<rb_get(i);}
 for(int i=0;i<rb_get(14);++i)for(int v=0;v<3;++v)std::cout<<','<<rb_note(i,v);
 std::cout<<'\n';
}}
