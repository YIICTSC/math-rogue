#include <iostream>
extern "C" void prism_begin(int,int,int);
extern "C" int prism_tick(unsigned,unsigned);
extern "C" int prism_get(int);
static void out(){for(int k=0;k<16;k++)std::cout<<(k?",":"")<<prism_get(k);std::cout<<'\n';}
int main(){int op,a,b,c;while(std::cin>>op>>a>>b>>c){if(op==0)prism_begin(a,b,c);else if(op==1)prism_tick(a,b);out();}}
