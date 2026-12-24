#include <cstdio>
extern "C" {void pulse_begin(int,int,int);int pulse_step(int);void pulse_end();int pulse_get(int);}
int main(){int op,a,b,c;while(std::scanf("%d %d %d %d",&op,&a,&b,&c)==4){int ret=0;if(op==0)pulse_begin(a,b,c);else if(op==1)ret=pulse_step(a);else if(op==2)pulse_end();else return 2;std::printf("%d",ret);for(int i=0;i<92;i++)std::printf(" %d",pulse_get(i));std::puts("");}return 0;}
