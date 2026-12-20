#include <iostream>
extern "C" {
void gw_begin(int,int);void gw_move(int);void gw_commit();void gw_next();
int gw_get(int);int gw_card(int,int);int gw_valid(int);int gw_duel(int,int,int);
}
int main() {
 char op;int a,b,c;
 while(std::cin>>op>>a>>b>>c) {
  switch(op) {
   case 'B':gw_begin(a,b);break;case 'M':gw_move(a);break;case 'C':gw_commit();break;case 'N':gw_next();break;
   case 'W':std::cout<<gw_duel(a,b,c)<<'\n';continue;
  }
  for(int i=0;i<25;++i)std::cout<<gw_get(i)<<' ';
  for(int side=0;side<2;++side)for(int i=0;i<13;++i)std::cout<<gw_card(side,i)<<' ';
  for(int i=0;i<13;++i)std::cout<<gw_valid(i)<<(i==12?'\n':' ');
 }
}
