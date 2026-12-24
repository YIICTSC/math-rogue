// Original Learning Rogue rules implementation inspired by TicTacCurly (curlyc, 2017 MIT).
// No source artwork, audio, code sprites, or third-party marks.
namespace {
constexpr int LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16;
constexpr int lines[8][3]={{0,1,2},{3,4,5},{6,7,8},{0,3,6},{1,4,7},{2,5,8},{0,4,8},{2,4,6}};
int board[9],status,turn,cursor,starter,mode,seed,moves,aiWait,winMask,last,nextStarter,age,humanMoves;
unsigned rng;
int winner(int* b,int* mask=nullptr){
 for(auto& l:lines)if(b[l[0]]&&b[l[0]]==b[l[1]]&&b[l[0]]==b[l[2]]){
  if(mask)*mask=(1<<l[0])|(1<<l[1])|(1<<l[2]);return b[l[0]];
 }
 for(int i=0;i<9;++i)if(!b[i])return 0;
 return 3;
}
int threat(int side){
 for(int i=0;i<9;i++)if(!board[i]){board[i]=side;const int w=winner(board);board[i]=0;if(w==side)return i;}
 return -1;
}
unsigned draw(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return rng;}
int randomFree(){int open[9],n=0;for(int i=0;i<9;i++)if(!board[i])open[n++]=i;return n?open[draw()%n]:-1;}
int solve(int side,int depth){
 const int w=winner(board);if(w==2)return 10-depth;if(w==1)return depth-10;if(w==3)return 0;
 int best=side==2?-100:100;
 for(int i=0;i<9;i++)if(!board[i]){
  board[i]=side;int v=solve(3-side,depth+1);board[i]=0;
  if(side==2?v>best:v<best)best=v;
 }
 return best;
}
int computer(){
 const int win=threat(2);if(win>=0)return win;
 if(mode>=1){const int block=threat(1);if(block>=0)return block;}
 if(mode<2)return randomFree();
 // Fully functional original hard mode (upstream's README says hard was unfinished).
 constexpr int order[9]={4,0,2,6,8,1,3,5,7};int best=-100,cell=-1;
 for(int j:order)if(!board[j]){
  board[j]=2;int v=solve(1,1);board[j]=0;
  if(v>best){best=v;cell=j;}
 }
 return cell;
}
void place(int at){
 if(at<0||at>=9||board[at]||status)return;
 const int who=turn;board[at]=who;last=at;moves++;if(who==1||mode==3)humanMoves++;
 status=winner(board,&winMask);if(status){
  nextStarter=status==1?2:status==2?1:3-starter;
  aiWait=0;return;
 }
 turn=3-who;aiWait=(turn==2&&mode!=3)?18:0;
}
int transform(int cell,int variant){
 int x=cell%3,y=cell/3;
 if(variant&4)x=2-x;
 for(int i=0;i<(variant&3);i++){int a=x;x=2-y;y=a;}
 return y*3+x;
}
}
extern "C" void curly_begin(int trial,int variant,int difficulty,int first){
 for(int i=0;i<9;i++)board[i]=0;
 seed=variant>=0?variant:0;mode=trial?1:(difficulty>=0&&difficulty<=3?difficulty:1);
 rng=0x9e3779b9u^(static_cast<unsigned>(seed)*0x85ebca6bu);if(!rng)rng=1;
 starter=trial?1:(first==2?2:1);
 turn=starter;status=winMask=moves=age=humanMoves=0;last=-1;cursor=4;nextStarter=starter;
 if(trial){
  // Four legal opening placements; opponent's threat requires a real tactical defense.
  board[transform(0,seed%8)]=board[transform(8,seed%8)]=1;
  board[transform(4,seed%8)]=board[transform(6,seed%8)]=2;
  moves=4;turn=1;last=transform(6,seed%8);
 }
 aiWait=(turn==2&&mode!=3)?18:0;
}
extern "C" int curly_key(int key){
 if(status||(turn==2&&mode!=3))return 0;
 if(key==LEFT&&cursor%3>0){cursor--;return 1;}
 if(key==RIGHT&&cursor%3<2){cursor++;return 1;}
 if(key==UP&&cursor>=3){cursor-=3;return 1;}
 if(key==DOWN&&cursor<6){cursor+=3;return 1;}
 if(key==A&&!board[cursor]){place(cursor);return 2;}
 return 0;
}
extern "C" int curly_tick(int expired){
 if(status)return status;
 if(expired){status=4;return status;}
 age++;
 if(turn==2&&mode!=3&&aiWait>0&&--aiWait==0)place(computer());
 return status;
}
extern "C" int curly_get(int k){
 switch(k){
 case 0:return status;case 1:return turn;case 2:return cursor;case 3:return starter;case 4:return mode;case 5:return moves;case 6:return seed;case 7:return aiWait;
 case 8:return winMask;case 9:return last;case 10:return nextStarter;case 11:return age;case 12:return humanMoves;
 default:return k>=13&&k<22?board[k-13]:-1;
 }
}
