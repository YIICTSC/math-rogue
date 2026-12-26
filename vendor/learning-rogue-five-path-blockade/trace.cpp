#include <cstdio>
#include <cstdlib>
extern "C" {void five_begin(int,int,int);void five_step(int);int five_restore(int);void five_end();int five_get(int);}
static void dump(){for(int i=0;i<89;++i){if(i)std::putchar(',');std::printf("%d",five_get(i));}std::putchar('\n');}
int main(int argc,char**argv){if(argc!=4)return 2;five_begin(std::atoi(argv[1]),std::atoi(argv[2]),std::atoi(argv[3]));dump();int edge;while(std::scanf("%d",&edge)==1){if(edge==-1)five_end();else if(edge>=100&&edge<105)five_restore(edge-100);else five_step(edge);dump();}return 0;}
