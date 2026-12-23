// Art Supply Lot. Original Learning Rogue implementation; see SOURCE.txt.
#ifdef __wasm__
#define API __attribute__((visibility("default")))
#else
#define API
#endif
static const int stock[3][2]={{1,3},{2,4},{1,3}};
static const int price[3][2]={{2,4},{2,3},{1,3}};
// paper, twine, clips / tokens / parcel count
static const int orders[10][5]={
 {4,6,4,18,6},
 {3,4,3,11,4}, {2,6,4,13,6}, {4,2,2,10,5},
 {5,8,3,17,6}, {6,6,5,19,7}, {1,8,6,15,5},
 {7,4,4,17,6}, {5,10,2,18,8}, {7,8,5,22,8}
};
enum {L=1,R=2,U=4,D=8,A=16,B=32,M=64};
enum {BOARD=0,WON=1,TIME=2,LOST=3};
enum {NONE=0,ADD=1,REFUND=2,BLOCK=3,SUCCESS=4,BAD=5,END=6,FOCUS=7,PAUSE=8};
static struct {
 int row,opt,counts[3][2],mistakes,phase,remain,age,paused,cue,stage,score;
} g;
static int cost(){int total=0;for(int r=0;r<3;++r)for(int p=0;p<2;++p)total+=g.counts[r][p]*price[r][p];return total;}
static int boxes(){int total=0;for(int r=0;r<3;++r)total+=g.counts[r][0]+g.counts[r][1];return total;}
static int units(int r){return g.counts[r][0]*stock[r][0]+g.counts[r][1]*stock[r][1];}
extern "C" {
API void lot_begin(int stage,int deadline){
 if(stage<0||stage>9) stage=0;
 g.stage=stage;g.cue=g.row=g.opt=g.age=g.score=g.phase=g.paused=g.mistakes=0;
 g.remain=(stage==0&&deadline>0)?deadline:-1;
 for(int r=0;r<3;++r)for(int p=0;p<2;++p)g.counts[r][p]=0;
}
API int lot_tick(int buttons){
 g.cue=NONE;
 if(g.phase!=BOARD)return 0;
 if(buttons&M){g.paused=!g.paused;return g.cue=PAUSE;}
 if(g.paused)return 0;
 if(g.age<1000000000)++g.age;
 if(g.remain>0&&!--g.remain){g.phase=TIME;return g.cue=END;}
 if(buttons&U){g.row=g.row==0?3:g.row-1;return g.cue=FOCUS;}
 if(buttons&D){g.row=(g.row+1)%4;return g.cue=FOCUS;}
 if((buttons&(L|R))&&g.row<3){g.opt=(buttons&R)!=0;return g.cue=FOCUS;}
 if(buttons&A){
  if(g.row==3){
   bool exact=true;for(int r=0;r<3;++r)if(units(r)!=orders[g.stage][r])exact=false;
   if(exact){g.phase=WON;g.score=200+20*(orders[g.stage][3]-cost())+15*(orders[g.stage][4]-boxes())+25*(3-g.mistakes);return g.cue=SUCCESS;}
   if(++g.mistakes>=3){g.phase=LOST;return g.cue=END;}
   return g.cue=BAD;
  }
  if(boxes()>=orders[g.stage][4]||cost()+price[g.row][g.opt]>orders[g.stage][3])return g.cue=BLOCK;
  ++g.counts[g.row][g.opt];return g.cue=ADD;
 }
 if((buttons&B)&&g.row<3){
  if(!g.counts[g.row][g.opt])return g.cue=BLOCK;
  --g.counts[g.row][g.opt];return g.cue=REFUND;
 }
 return 0;
}
API int lot_timeout(){if(g.phase==BOARD){g.phase=TIME;g.paused=0;g.cue=END;}return g.phase;}
API int lot_get(int field){
 switch(field){
 case 0:return g.phase;
 case 1:return g.stage;
 case 2:return g.row;
 case 3:return g.opt;
 case 4:return orders[g.stage][3]-cost();
 case 5:return boxes();
 case 6:return orders[g.stage][4];
 case 7:return g.mistakes;
 case 8:return g.remain;
 case 9:return g.age;
 case 10:return g.paused;
 case 11:return g.cue;
 case 12:return g.score;
 }
 if(field>=13&&field<16)return units(field-13);
 if(field>=16&&field<19)return orders[g.stage][field-16];
 if(field>=19&&field<25){const int off=field-19;return g.counts[off/2][off%2];}
 return -1;
}
}
