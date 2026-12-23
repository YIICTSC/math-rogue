#include <iostream>
#include <string>
#include "core.cpp"
int main(){
  std::string q;u32 a=0,b=0,c=0,d=0;u64 s=0;
  while(std::cin>>q){
    if(q=="begin"&&std::cin>>a>>b>>c>>d)s=climate_begin(a,b,c,d);
    else if(q=="step"&&std::cin>>a>>b>>c)s=climate_step(s,a,b,c);
    else if(q=="score"&&std::cin>>a){std::cout<<climate_score(s,a)<<'\n';continue;}
    else return 2;std::cout<<s<<'\n';
  }
}
