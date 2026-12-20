#include <cstdio>
#include "glider.cpp"
int main(){int op=0,a=0,b=0;while(std::scanf("%d %d %d",&op,&a,&b)==3){
 if(op==0)gl_start(a,b);else if(op==1)gl_tick(a);else gl_release();
 for(int k=0;k<22;++k){std::printf("%s%d",k?" ":"",gl_get(k));}
 std::puts("");
}return 0;}
