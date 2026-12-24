// Original single-block falling-grid logic. Only the public NewBlocks README rules were referenced.
namespace{
constexpr int W=5,H=10,C=50;
int board[C],status,x,y,tile,score,placed,lines,level,fall,age,seed,gap,danger,lastClear,lastX,lastY,trial,restoring;
unsigned rng;
int period(){return trial?90:(level>=12?14:60-(level-1)*4);}
bool free(int a,int z){return a>=0&&a<W&&z>=0&&z<H&&!board[z*W+a];}
unsigned random(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return rng;}
int ghost(){int z=y;while(free(x,z+1))z++;return z;}
void spawn(){
 y=0;fall=0;int a=static_cast<int>(random()%(trial?4:5));x=trial&&a>=gap?a+1:a;
 if(trial&&placed==0&&x==danger){for(int i=0;i<W;i++)if(i!=gap&&i!=danger){x=i;break;}}
 tile=1+static_cast<int>(random()%6);
 if(!free(x,y))status=2;
}
void lock(){
 if(status||!free(x,y)){status=2;return;}
 board[y*W+x]=tile;placed++;score++;lastX=x;lastY=y;lastClear=0;
 for(int row=H-1;row>=0;){
  bool full=true;for(int col=0;col<W;col++)if(!board[row*W+col])full=false;
  if(full){for(int z=row;z>0;z--)for(int col=0;col<W;col++)board[z*W+col]=board[(z-1)*W+col];for(int col=0;col<W;col++)board[col]=0;lines++;score+=20;lastClear++;}
  else row--;
 }
 level=1+lines/5;fall=0;
 if(trial&&lastClear){status=1;return;}
 for(int col=0;col<W;col++)if(board[col]){status=2;return;}
 spawn();
}
}
extern "C" void block_begin(int isTrial,int variant){
 for(int i=0;i<C;i++)board[i]=0;
 trial=isTrial!=0;seed=variant;restoring=0;status=score=placed=lines=fall=age=lastClear=0;lastX=lastY=-1;level=1;gap=danger=-1;
 rng=0xa341316cu^(static_cast<unsigned>(variant)*0x9e3779b9u);if(!rng)rng=1;
 if(trial){
  int z=((variant%8)+8)%8;gap=(2+z)%5;danger=(gap+2+z%3)%5;
  if(danger==gap)danger=(gap+1)%5;
  for(int col=0;col<W;col++)if(col!=gap)board[(H-1)*W+col]=1+(col+z)%6;
  // A tall stack creates a real top-out risk; an authored staggered neighbor clarifies depth.
  for(int row=1;row<H-1;row++)board[row*W+danger]=1+(row+z)%6;
  int neighbor=(gap+1)%W;if(neighbor==danger)neighbor=(gap+4)%W;
  if(neighbor!=gap&&neighbor!=danger){board[8*W+neighbor]=3;board[7*W+neighbor]=4;}
 }
 spawn();
}
extern "C" int block_key(int bit){
 if(status||restoring)return 0;
 if(bit==1||bit==2){int a=x+(bit==1?-1:1);if(free(a,y)){x=a;return 1;}return 0;}
 if(bit==8||bit==16||bit==32){y=ghost();lock();return 2;}
 return 0;
}
extern "C" int block_tick(int expired){
 if(status||restoring)return status;if(expired){status=3;return status;}if(age<2147483646)age++;
 if(++fall>=period()){fall=0;if(free(x,y+1))y++;else lock();}
 return status;
}
// Checked local full-run restore. No network or gameplay override.
extern "C" void block_restore_begin(int sx,int sy,int st,int sc,int sp,int sl,int sr,int sf,int sa,int ss){
 for(int i=0;i<C;i++)board[i]=0;trial=0;restoring=1;status=0;gap=danger=-1;lastClear=0;lastX=lastY=-1;
 x=sx;y=sy;tile=st;score=sc;placed=sp;lines=sl;rng=static_cast<unsigned>(sr);fall=sf;age=sa;seed=ss;level=1+((sl>=0&&sl<=200000)?sl/5:0);
}
extern "C" int block_restore_cell(int at,int value){if(!restoring||at<0||at>=C||value<0||value>6)return 0;board[at]=value;return 1;}
extern "C" int block_restore_end(){
 if(!restoring)return 0;restoring=0;int count=0;
 if(placed<0||placed>1000000||lines<0||lines>200000||placed<lines*5||score!=placed+20*lines||tile<1||tile>6||!rng||fall<0||fall>=period()||age<0||!free(x,y))return 0;
 for(int col=0;col<W;col++){if(board[col])return 0;bool seen=false;for(int row=0;row<H;row++){if(board[row*W+col]){seen=true;count++;}else if(seen)return 0;}}
 for(int row=0;row<H;row++){bool full=true;for(int col=0;col<W;col++)if(!board[row*W+col])full=false;if(full)return 0;}
 return count==placed-lines*5?1:0;
}
extern "C" int block_get(int i){
 switch(i){case 0:return status;case 1:return x;case 2:return y;case 3:return tile;case 4:return score;case 5:return placed;case 6:return lines;case 7:return level;case 8:return period();case 9:return fall;case 10:return age;case 11:return seed;case 12:return static_cast<int>(rng);case 13:return gap;case 14:return danger;case 15:return lastClear;case 16:return lastX;case 17:return lastY;case 18:return trial;case 19:return ghost();}
 return i>=20&&i<70?board[i-20]:-1;
}
