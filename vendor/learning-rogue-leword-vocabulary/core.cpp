#include <stdint.h>
#include "words.hpp"
#if defined(__wasm__)
extern "C" __attribute__((noinline)) void* memset(void* dst,int v,__SIZE_TYPE__ n){auto* d=static_cast<volatile unsigned char*>(dst);for(__SIZE_TYPE__ i=0;i<n;i++)d[i]=static_cast<unsigned char>(v);return dst;}
#endif
namespace {
struct State {int32_t stage,english,shortRun,limit,turn,cursor,len,help,phase,invalid,score,attempted,accepted,age,cut,count,solution,variant;int16_t keys[30],current[5],hist[30],marks[30];};
State st;
void resetInput(){st.len=0;for(int i=0;i<5;i++)st.current[i]=0;st.invalid=0;}
int indexOf(int16_t c){for(int i=0;i<st.count;i++)if(st.keys[i]==c)return i;return -1;}
void buildKeys(){st.count=0;for(int a=0;a<6;a++)for(int i=0;i<5;i++){const int16_t c=words[st.stage][st.english][a][i];if(indexOf(c)==-1)st.keys[st.count++]=c;}
 for(int i=1;i<st.count;i++){int16_t c=st.keys[i];int j=i;while(j>0&&st.keys[j-1]>c){st.keys[j]=st.keys[j-1];j--;}st.keys[j]=c;}
}
int validWord(){for(int w=0;w<6;w++){bool ok=true;for(int i=0;i<5;i++)if(st.current[i]!=words[st.stage][st.english][w][i])ok=false;if(ok)return w;}return -1;}
int countExact(){int n=0;for(int i=0;i<5;i++)if(st.current[i]==words[st.stage][st.english][st.solution][i])n++;return n;}
void submit(){
 st.attempted++;
 if(validWord()<0){st.invalid=1;return;}
 const int row=st.turn*5;bool taken[5]={false,false,false,false,false};const int16_t* target=words[st.stage][st.english][st.solution];int exact=countExact();
 for(int i=0;i<5;i++){st.hist[row+i]=st.current[i];st.marks[row+i]=0;if(st.current[i]==target[i]){st.marks[row+i]=2;taken[i]=true;}}
 for(int i=0;i<5;i++)if(st.marks[row+i]!=2)for(int j=0;j<5;j++)if(!taken[j]&&st.current[i]==target[j]){taken[j]=true;st.marks[row+i]=1;break;}
 st.turn++;st.accepted++;st.invalid=0;
 if(exact==5){st.phase=1;st.score=100+st.stage*10+(st.limit-st.turn)*60;}
 else if(st.turn>=st.limit)st.phase=2;
 resetInput();
}
void step(int mask){if(st.phase)return;st.age++;if(st.help){if(mask&48)st.help=0;return;}
 if(mask&1)st.cursor=(st.cursor+st.count-1)%st.count;
 else if(mask&2)st.cursor=(st.cursor+1)%st.count;
 else if(mask&4)st.cursor=(st.cursor>=6)?st.cursor-6:st.cursor;
 else if(mask&8)st.cursor=(st.cursor+6<st.count)?st.cursor+6:st.cursor;
 if(mask&32){if(st.len){st.current[--st.len]=0;st.invalid=0;}else st.help=1;return;}
 if(mask&16){if(st.len==5)submit();else{st.current[st.len++]=st.keys[st.cursor];st.invalid=0;}}
}
}
extern "C" {
void leword_begin(int level,int english,int seed,int shortRun){st={};st.stage=shortRun?8:level;if(st.stage<0||st.stage>8)st.stage=0;st.english=english!=0;st.shortRun=shortRun!=0;st.limit=shortRun?3:6;st.variant=(uint32_t)seed%6;st.solution=(st.variant+st.stage)%6;buildKeys();}
void leword_tick(int mask){step(mask);}
void leword_cut(){if(!st.phase){st.phase=3;st.cut=1;}}
int leword_get(int k){switch(k){
 case 0:return st.stage;case 1:return st.english;case 2:return st.shortRun;case 3:return st.limit;case 4:return st.turn;case 5:return st.cursor;case 6:return st.len;case 7:return st.help;case 8:return st.phase;case 9:return st.invalid;case 10:return st.score;case 11:return st.attempted;case 12:return st.accepted;case 13:return st.age;case 14:return st.cut;case 15:return st.count;case 16:return st.variant;
 case 17:return st.phase==1||st.phase==2?st.solution:-1;
 default:if(k>=32&&k<62)return st.keys[k-32];if(k>=64&&k<69)return st.current[k-64];if(k>=80&&k<110)return st.hist[k-80];if(k>=112&&k<142)return st.marks[k-112];return -1;
 }}
}
