#include <iostream>
extern "C" void thermal_begin(int,int);
extern "C" int thermal_tick(int);
extern "C" int thermal_get(int);
int main(){
 char c;int s=0,t=0;
 while(std::cin>>c>>s){
  if(c=='b'){std::cin>>t;thermal_begin(s,t);}
  else if(c=='k')thermal_tick(s);
  else return 2;
  for(int i=0;i<51;++i)std::cout<<(i?" ":"")<<thermal_get(i);
  std::cout<<'\n';
 }
}
