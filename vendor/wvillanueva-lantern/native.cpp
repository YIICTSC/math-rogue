#include "lantern.hpp"
#include <iostream>
int main(){char action;int a,b;while(std::cin>>action>>a>>b){if(action=='B')lantern_begin(a,b);else lantern_tick(a);for(int k=0;k<31;k++)std::cout<<lantern_get(k)<<(k==30?'\n':' ');} }
