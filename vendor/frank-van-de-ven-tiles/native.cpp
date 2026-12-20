#include <cstdio>
extern "C"{int ti_begin(int,int,int);int ti_input(int);int ti_cell(int,int);int ti_get(int);}
int main(){int a,b,c;char op;while(std::scanf(" %c %d %d %d",&op,&a,&b,&c)==4){
 if(op=='s')ti_begin(a,b,c);else ti_input(a);
 for(int i=0;i<22;++i)std::printf("%d,",ti_get(i));
 for(int j=0;j<8;++j)for(int i=0;i<8;++i)std::printf("%d,",ti_cell(i,j));
 std::putchar('\n');
}}
