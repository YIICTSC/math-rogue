// Original Learning Rogue cabinet rule engine. See SOURCE.txt for provenance.
using U = unsigned;
enum : U{L=1,R=2,UKEY=4,D=8,A=16,B=32,W=7,H=5,N=W*H,PLAY=0,CLEAR=1,OUT=2,TIME=3};
struct Map{const char* c;U locks;};
static constexpr Map maps[]={
 {"..a#a.." ".#.#.#." "A.b#b.B" ".#.#.#." "u..#..v",2},
 {".A.#..B" ".#.#.#." "..a#a.." ".#.#..#" "u.b#b.v",2},
 {"v..#u.." ".#.#.#." "..a#a.." "##.#.##" "A..#..B",1},
 {"A.a#a.." ".#.#.#." "..b#b.B" "..##.#." "v.c#c.u",3},
 {"..a#a.v" ".#.#..." "..b#b.." ".#.#.#." "u.A#B..",2},
 {"..c#c.u" ".#.#..." "A.a#a.B" ".#.#.#." "v.b#b..",3},
 {"A.a#a.." "##.#..#" "..b#b.." ".#.#.#." "u..#v.B",2},
 {"v.b#b.B" ".#.#.##" "..c#c.." "##.#.#." "A.a#a.u",3},
 {"A..#..u" ".#.#.#." "..a#a.." ".#.#.#." "v..#..B",1},
};
static constexpr U find(const Map&m,char a){for(U i=0;i<N;++i)if(m.c[i]==a)return i;return N;}
static constexpr bool good(const Map&m){
 if(!m.locks||m.locks>3||m.c[N])return false;
 U starts[4]={0,0,0,0},port[3]={0,0,0};
 for(U i=0;i<N;++i){const char c=m.c[i];if(!c)return false;
   if(c=='A')++starts[0];else if(c=='B')++starts[1];else if(c=='u')++starts[2];else if(c=='v')++starts[3];
   else if(c>='a'&&c<='c')++port[c-'a'];else if(c!='#'&&c!='.')return false;
 }
 for(U n:starts)if(n!=1)return false;
 for(U i=0;i<3;++i)if(port[i]!=(i<m.locks?2u:0u))return false;
 for(U k=0;k<m.locks;++k){const char c=static_cast<char>('a'+k);U a=find(m,c),b=a+1;while(b<N&&m.c[b]!=c)++b;
  if(a/W!=b/W||b-a!=2||m.c[a+1]!='#')return false;}
 return true;
}
static_assert(good(maps[0])&&good(maps[1])&&good(maps[2])&&good(maps[3])&&good(maps[4])&&good(maps[5])&&good(maps[6])&&good(maps[7])&&good(maps[8]));
static const Map* m=&maps[8];
static U pos[2],dock[2],active,locks,fuses,status,event,serial,frame,held;
static int left;
static void signal(U e){event=e;++serial;}
static void move(U k){
 const U p=pos[active];
 if((k==L&&p%W==0)||(k==R&&p%W==W-1)||(k==UKEY&&p<W)||(k==D&&p>=N-W)){signal(2);return;}
 const U target=k==L?p-1:k==R?p+1:k==UKEY?p-W:p+W;
 if(target==pos[active^1]||m->c[target]=='#'){signal(2);return;}
 pos[active]=target;signal(1);
}
static void swapBoth(){
 const char want=static_cast<char>('a'+locks);
 if(locks>=m->locks||m->c[pos[0]]!=want||m->c[pos[1]]!=want){signal(5);if(!--fuses){status=OUT;signal(7);}return;}
 // Simultaneous commitment changes both physical positions, retaining both cart identities.
 const U a=pos[0],b=pos[1];pos[0]=b;pos[1]=a;++locks;signal(4);
}
extern "C" {
void cart_begin(U stage,U shortMode,U host){
 m=&maps[shortMode?8:stage<8?stage:0]; 
 pos[0]=find(*m,'A');pos[1]=find(*m,'B');dock[0]=find(*m,'u');dock[1]=find(*m,'v');
 active=locks=status=event=serial=frame=held=0;fuses=3;left=shortMode&&!host?360:-1;
}
U cart_tick(U input){
 input&=63;const U edge=input&~held;held=input;
 if(status)return status;
 ++frame;
 if(edge&&!(edge&(edge-1))){
  if(edge==A){active^=1;signal(3);}
  else if(edge==B)swapBoth();
  else move(edge);
  if(!status&&locks==m->locks&&pos[0]==dock[0]&&pos[1]==dock[1]){status=CLEAR;signal(6);}
 }
 if(!status&&left>0&&!--left){status=TIME;signal(8);}
 return status;
}
int cart_get(U k){
 switch(k){case 0:return status;case 1:return pos[0];case 2:return pos[1];case 3:return active;
 case 4:return locks;case 5:return fuses;case 6:return event;case 7:return serial;case 8:return frame;
 case 9:return left;case 10:return dock[0];case 11:return dock[1];case 12:return m->locks;
 case 13:return status==CLEAR?180+40*locks+fuses*5:0;}
 if(k>=20&&k<20+N){const char c=m->c[k-20];return c=='#'?0:c>='a'&&c<='c'?2+c-'a':1;}
 return -1;
}
}
