#include <iostream>
extern "C" void ebbtide_begin(int,int,int);
extern "C" int ebbtide_tick(unsigned,unsigned);
extern "C" int ebbtide_get(int);
static void out(){for(int k=0;k<16;k++)std::cout<<(k?",":"")<<ebbtide_get(k);std::cout<<'\n';}
int main(){int op,a,b,c;while(std::cin>>op>>a>>b>>c){if(op==0)ebbtide_begin(a,b,c);else if(op==1)ebbtide_tick(a,b);out();}}
