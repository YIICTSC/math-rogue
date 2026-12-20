#include <iostream>
extern "C" {int mp_start(int,int);int mp_tick(int);int mp_get(int);int mp_rect(int);int mp_cancel();}
int main(){
 int cmd=0,a=0,b=0;
 while(std::cin>>cmd>>a>>b){
  if(cmd==0)mp_start(a,b);else if(cmd==1)mp_tick(a);else mp_cancel();
  for(int i=0;i<28;i++)std::cout<<(i?",":"")<<mp_get(i);
  for(int i=0;i<20;i++)std::cout<<","<<mp_rect(i);
  std::cout<<'\n';
 }
}
