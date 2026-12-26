#include <iostream>
extern "C" {void bit_begin(int,int,int);int bit_step(int);void bit_end();int bit_restore(int,int,int,int,int,int,int,int);int bit_get(int);}
int main(){int command,a,b,c,d,e,f,g,h;while(std::cin>>command){int result=0;
 if(command==0){std::cin>>a>>b>>c;bit_begin(a,b,c);}
 else if(command==1){std::cin>>a;result=bit_step(a);}
 else if(command==2)bit_end();
 else if(command==3){std::cin>>a>>b>>c>>d>>e>>f>>g>>h;result=bit_restore(a,b,c,d,e,f,g,h);}
 else return 2;
 std::cout<<result;for(int j=0;j<30;j++)std::cout<<' '<<bit_get(j);std::cout<<'\n';
}return 0;}
