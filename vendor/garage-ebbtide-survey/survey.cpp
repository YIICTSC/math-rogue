// Original Learning Rogue tidal survey. No upstream program code is included.
// LLVM may lower aggregate initialization to memset in freestanding WASM.
#if defined(__wasm__)
extern "C" void* memset(void* out,int value,decltype(sizeof(0)) count) {
 auto* ptr=static_cast<volatile unsigned char*>(out);
 while(count--) *ptr++=static_cast<unsigned char>(value);
 return out;
}
#endif
namespace {
constexpr int W=11,H=5,Left=1,Right=2,Up=4,Down=8,A=16,B=32;
constexpr char data[9][W*H+1]={
 "###########" "#.1.#.2.#.#" "#S..>...>.E" "#...#...#.#" "###########" , // Ebbtide Inlet
 "###########" "#..#..2..E#" "#S.>.#^####" "#.1#....3.#" "###########" , // Rain Jetty
 "###########" "#E.#.2..1.#" "#..<..#.S.#" "#..#<....##" "###########" , // Dusk Cape
 "###########" "#1..#..#..#" "#S#.>2.>.E#" "#...#..#3.#" "###########" , // Clear Harbor
 "###########" "#.E.#.2..S#" "#3..<...#.#" "#...#...1.#" "###########" , // Sunrise Shore
 "###########" "#1...#..2E#" "#S##.>...##" "#...3#...##" "###########" , // Snow Rocks
 "###########" "#S..1##.3E#" "#.#v#..^.##" "#..2.>...##" "###########" , // Wave Causeway
 "###########" "#.2..>.#..#" "#E##^#.#3S#" "#.1.<....##" "###########" , // Starlight Cut
 "###########" "#.1.#######" "#S..>..2.E#" "###########" "###########" // Practice Cut
};
struct State {
 int stage,p,phase,t,left,closed,marks,need,chart,attempts,serial,event,repeat,dir,cross,points;
};
State s;
int direction(char c){switch(c){case '<':return Left;case '>':return Right;case '^':return Up;case 'v':return Down;default:return 0;}}
int reverse(int d){return d==Left?Right:d==Right?Left:d==Up?Down:Up;}
int lockIndex(int p){int mask=1;for(int i=0;i<p;++i)if(direction(data[s.stage][i]))mask<<=1;return mask;}
void signal(int event){s.event=event;++s.serial;}
void move(int d) {
 const int x=s.p%W+(d==Right)-(d==Left), y=s.p/W+(d==Down)-(d==Up);
 if(x<0||x>=W||y<0||y>=H)return;
 const int q=y*W+x; const char old=data[s.stage][s.p], next=data[s.stage][q];
 if(next=='#')return;
 const int entering=direction(next);
 if(entering && (entering!=d || (s.closed & lockIndex(q)))){
  ++s.attempts;signal(4);return;
 }
 const int leaving=direction(old);
 if(leaving){
  if(d!=leaving&&d!=reverse(leaving))return;
  if(d==leaving){s.closed|=lockIndex(s.p);++s.cross;signal(3);}
 }
 s.p=q;
}
}
extern "C" {
void ebbtide_begin(int stage,int trial,int host){
 const int level=trial?8:(stage<0?0:stage>7?7:stage);
 s={level,0,0,0,host&&trial?-1:(trial?360:30*70),0,0,0,0,0,0,0,0,0,0,0};
 for(int n=0;n<W*H;++n){
  const char c=data[s.stage][n];
  if(c=='S')s.p=n;
  if(c>='1'&&c<='3')s.need|=1<<(c-'1');
 }
}
int ebbtide_tick(unsigned held,unsigned edge){
 if(s.phase)return 0;
 ++s.t;
 if(s.left>0&&--s.left==0){s.phase=3;signal(7);return 3;}
 if(edge&B){s.chart^=1;s.repeat=s.dir=0;signal(8);return 0;}
 if(s.chart)return 0;
 const int dirs=static_cast<int>((edge|held)&15);
 const int fresh=static_cast<int>(edge&15);
 const int applicable=fresh?fresh:dirs;
 const int d=(applicable&Left)?Left:(applicable&Right)?Right:(applicable&Up)?Up:(applicable&Down)?Down:0;
 if(d&&(fresh||d!=s.dir||s.repeat<=0)){move(d);s.repeat=5;}
 else if(s.repeat>0)--s.repeat;
 s.dir=d;
 if(edge&A){
  const char c=data[s.stage][s.p];
  if(c>='1'&&c<='3'){
   const int bit=1<<(c-'1');
   if(!(s.marks&bit)){s.marks|=bit;signal(2);}
  }else if(c=='E'){
   if(s.marks!=s.need||s.cross==0){s.phase=2;signal(5);return 2;}
   s.phase=1;s.points=250+s.cross*20+(s.stage==8?0:30);signal(6);return 1;
  }else{signal(1);}
 }
 return 0;
}
int ebbtide_get(int k){
 switch(k){
 case 0:return s.phase;case 1:return s.t;case 2:return s.p;case 3:return s.closed;case 4:return s.marks;
 case 5:return s.need;case 6:return s.chart;case 7:return s.attempts;case 8:return s.stage;
 case 9:return s.serial;case 10:return s.event;case 11:return s.cross;case 12:return s.dir;
 case 13:return s.points;case 14:return s.left;case 15:return s.repeat;
 default:return 0;
 }
}
}
