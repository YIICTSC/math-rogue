#include <iostream>
extern "C" {int rc_start(int,int);int rc_tick(int);int rc_get(int);int rc_cell(int);int rc_cancel();}
int main(){
 int command=0,u=0,v=0;
 while(std::cin>>command>>u>>v){
  if(command==0)rc_start(u,v);else if(command==1)rc_tick(u);else rc_cancel();
  for(int i=0;i<38;i++)std::cout<<(i?",":"")<<rc_get(i);
  std::cout<<":";
  for(int i=0;i<84;i++)std::cout<<static_cast<char>(rc_cell(i));
  std::cout<<'\n';
 }
}
