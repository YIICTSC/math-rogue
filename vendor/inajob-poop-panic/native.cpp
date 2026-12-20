#include <iostream>
extern "C" {
 void cp_begin(int,int);void cp_tick(int);int cp_get(int);int cp_item(int,int);int cp_near(int,int);
}
int main(){
 char command;int a,b;
 while(std::cin>>command>>a>>b){
  if(command=='N'){std::cout<<cp_near(a,b)<<'\n';continue;}
  if(command=='B')cp_begin(a,b);
  if(command=='T')cp_tick(a);
  for(int i=0;i<24;++i)std::cout<<cp_get(i)<<' ';
  for(int i=0;i<cp_get(7);++i)for(int j=0;j<4;++j)std::cout<<cp_item(i,j)<<' ';
  std::cout<<'\n';
 }
}
