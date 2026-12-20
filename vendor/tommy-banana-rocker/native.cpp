#include <iostream>
extern "C" int br_begin(int,int),br_tick(int),br_get(int);
int main(){
 char op;int f,g;
 while(std::cin>>op){
  if(op=='B'){if(!(std::cin>>f>>g))return 1;br_begin(f,g);}
  else if(op=='T'){if(!(std::cin>>f))return 1;br_tick(f);}
  else return 1;
  for(int i=0;i<28;++i){if(i)std::cout<<' ';std::cout<<br_get(i);}std::cout<<'\n';
 }
}