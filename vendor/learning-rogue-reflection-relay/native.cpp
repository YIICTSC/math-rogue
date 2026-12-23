#include <iostream>
extern "C" void relay_begin(int,int);
extern "C" int relay_tick(int,int);
extern "C" int relay_get(int);
int main(){
 int kind=0,a=0,b=0;
 while(std::cin>>kind>>a>>b){
  if(kind==0){relay_begin(a,b);continue;}
  if(kind!=1)return 2;
  relay_tick(a,b);
  for(int i=0;i<25;i++)std::cout<<(i?",":"")<<relay_get(i);
  std::cout<<'\n';
 }
 return std::cin.eof()?0:2;
}
