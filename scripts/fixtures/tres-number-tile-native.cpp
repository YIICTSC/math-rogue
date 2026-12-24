#include <cstdint>
#include <iostream>
extern "C" {void tm_begin(int,int,int,unsigned);int tm_press(int);int tm_clock();int tm_cut();int tm_get(int);}
static void emit(){for(int i=0;i<48;i++){int32_t a=tm_get(i);std::cout.write(reinterpret_cast<const char*>(&a),sizeof(a));}}
int main(){char c;while(std::cin>>c){int a,b,d;unsigned s;if(c=='b'){std::cin>>a>>b>>d>>s;tm_begin(a,b,d,s);emit();}
else if(c=='p'){std::cin>>a;tm_press(a);emit();}else if(c=='t'){std::cin>>a;for(int i=0;i<a;i++){tm_clock();emit();}}
else if(c=='c'){tm_cut();emit();}else return 2;}return 0;}
