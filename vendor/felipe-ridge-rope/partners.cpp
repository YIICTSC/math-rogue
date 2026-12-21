/* Ridge Rope Partners: an original non-combat exploration game.
 * Abstract hill-cost preview credited to Hello Commander by Felipe Manga, 2017 MIT.
 * No upstream code, character, combat, visual, audio, hardware or original terrain is compiled.
 */
namespace {
constexpr int A=16,B=32;
constexpr char ridge[9][19]={"0112#20112230#0112","#22110233210221#00","0122100##210011211","0233310#2220011110","012#320012320#0221","1110#0223210221110","0#2210111#21123320","012310122#21133221","012#210122120#1101"};
constexpr int start[9][2]={{0,12},{11,17},{12,6},{6,12},{0,6},{17,11},{12,6},{0,6},{6,12}};
constexpr int end[9][2]={{10,16},{7,13},{3,9},{9,15},{9,16},{8,2},{10,4},{10,4},{9,15}};
constexpr int fuel[9][2]={{9,9},{9,9},{10,10},{8,10},{10,11},{11,10},{12,12},{12,13},{6,7}};
constexpr int length[9]={4,4,5,4,4,4,5,5,4};
enum K { PHASE,TICK,P0,P1,FUEL0,FUEL1,LEAD,PREVIEW,COST,REASON,SPAN,NEXTSPAN,MAX,STAGE,GOAL0,GOAL1,SCORE,LEFT,STEPS,SERIAL,EVT,SWAPS,LOSS };
int s[23];
int absn(int n){return n<0?-n:n;}
int elevation(int i){return ridge[s[STAGE]][i]-'0';}
int gap(int a,int b){return absn(a%6-b%6)+absn(a/6-b/6)+absn(elevation(a)-elevation(b));}
void event(int c){++s[SERIAL];s[EVT]=c;}
void reset(){s[PREVIEW]=-1;s[COST]=0;s[REASON]=0;s[NEXTSPAN]=s[SPAN];}
void aim(int key){
 const int p=s[P0+s[LEAD]], other=s[P0+1-s[LEAD]];
 int x=p%6,y=p/6;
 switch(key){case 1:--x;break;case 2:++x;break;case 4:--y;break;case 8:++y;break;default:x=-1;break;}
 reset();
 if(x<0||x>=6||y<0||y>=3){s[REASON]=1;return;}
 const int next=y*6+x;
 s[PREVIEW]=next;
 if(ridge[s[STAGE]][next]=='#'||next==other){s[REASON]=1;return;}
 const int climb=elevation(next)-elevation(p);
 s[COST]=1+(climb>0?climb:0);
 s[NEXTSPAN]=gap(next,other);
 if(s[NEXTSPAN]>s[MAX])s[REASON]=2;
 else if(s[COST]>s[FUEL0+s[LEAD]])s[REASON]=3;
}
}
extern "C" void rope_begin(int stage,int trial,int host){
 for(int &v:s)v=0;
 const int r=trial?8:(stage>=0&&stage<8?stage:0);
 s[STAGE]=r;s[LEFT]=trial?(host?-1:360):1650;
 s[MAX]=length[r];
 for(int i=0;i<2;i++){s[P0+i]=start[r][i];s[GOAL0+i]=end[r][i];s[FUEL0+i]=fuel[r][i];}
 s[SPAN]=gap(s[P0],s[P1]);reset();
}
extern "C" int rope_tick(int /* held */,int down){
 if(s[PHASE])return 0;
 ++s[TICK];
 if(s[LEFT]>0&&!--s[LEFT]){event(7);return s[PHASE]=3;}
 if(down&B){s[LEAD]^=1;++s[SWAPS];reset();event(2);return 0;}
 if(down&15){aim(down&15);return 0;}
 if(!(down&A))return 0;
 if(s[PREVIEW]<0||s[REASON]||!s[COST]){event(3);return 0;}
 const int who=s[LEAD];
 s[P0+who]=s[PREVIEW];s[FUEL0+who]-=s[COST];s[SPAN]=s[NEXTSPAN];++s[STEPS];reset();
 if(s[P0]==s[GOAL0]&&s[P1]==s[GOAL1]){
  s[SCORE]=210+(s[FUEL0]+s[FUEL1])*8;s[PHASE]=1;event(6);return 1;
 }
 if(!s[FUEL0+who]&&s[P0+who]!=s[GOAL0+who]){
  s[LOSS]=1;s[PHASE]=2;event(4);return 2;
 }
 event(s[P0+who]==s[GOAL0+who]?5:1);return 0;
}
extern "C" int rope_get(int f){return f>=0&&f<23?s[f]:0;}
