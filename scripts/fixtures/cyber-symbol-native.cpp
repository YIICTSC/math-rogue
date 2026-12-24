#include <cstdint>
#include <iostream>
extern "C" {void sg_begin(int,int,int);int sg_press(int);int sg_clock();int sg_cut();int sg_get(int);}
static void emit(){for(int i=0;i<132;i++){int32_t v=sg_get(i);std::cout.write(reinterpret_cast<const char*>(&v),sizeof(v));}}
int main(){char op;while(std::cin>>op){int a,b,c;if(op=='b'){std::cin>>a>>b>>c;sg_begin(a,b,c);emit();}
 else if(op=='p'){std::cin>>a;sg_press(a);emit();}
 else if(op=='t'){std::cin>>a;for(int i=0;i<a;i++){sg_clock();emit();}}
 else if(op=='c'){sg_cut();emit();}else return 2;}return 0;}
