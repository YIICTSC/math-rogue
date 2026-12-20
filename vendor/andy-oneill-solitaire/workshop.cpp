// Solitaire: Learning Rogue Klondike Workshop, original 128x64 rules adapter.
// Andy O'Neill (2017), MIT: own original rule snippets preserved in akkera102's
// Arduboy adaptation. See COPYING.txt and the public SOURCE.txt for exact scope.
// No upstream board, display, sound, libraries, code for save, compiler, or ROM.
using u32=unsigned int;
using u8=unsigned char;
enum Phase{Cover,Deal,Play,Pause,Won};
enum Event{NoEvent,Draw,Recycle,Placed,Stored,Reveal,Declined,Victory,Retry};
enum Key{Left=1,Right=2,Up=4,Down=8,A=16,B=32,Menu=64};
enum PileID{Stock,Waste,F0,F1,F2,F3,T0,T1,T2,T3,T4,T5,T6,NumPiles};
constexpr int Cards=52, Deals=16, Saved=102;
constexpr u32 seeds[Deals]={10,21,7,5,6,8,11,14,17,22,24,28,31,34,37,2};
struct Pile{int n;u8 v[Cards];};
struct State{
 Pile p[NumPiles];
 int hidden[7],phase,deal,x,lane,depth,src,start,qual,trial,variant,evt,seq,turns,moves,seen;
};
static State s;
static u8 save[Saved];
static int rank(int c){return c%13+1;}
static int suit(int c){return c/13;}
static bool red(int c){return (suit(c)&1)!=0;} // spokes and diamond share a luminosity pattern
static int face(int p){return s.p[p].n?s.p[p].v[s.p[p].n-1]:-1;}
static void popInto(Pile& from,Pile& to){if(from.n&&to.n<Cards)to.v[to.n++]=from.v[--from.n];}
static void put(int p,int v){s.p[p].v[s.p[p].n++]=static_cast<u8>(v);}
static void pulse(int event){s.evt=event;s.seq=(s.seq+1)&65535;}
static int table(void){return s.lane?T0+s.x:s.x==0?Stock:s.x==1?Waste:s.x-1;}
static int hand(void){int p=table();return s.p[p].n-1-(p>=T0?s.depth:0);}
static int homeCount(){return s.p[F0].n+s.p[F1].n+s.p[F2].n+s.p[F3].n;}
static bool reserve(int to,int c,int count){
 if(count!=1)return false;
 int v=face(to);
 // Scoped MIT-origin foundation test: one ace starts a pile; then same-suit successor.
 return v<0?rank(c)==1:suit(v)==suit(c)&&rank(v)+1==rank(c);
}
static bool landing(int to,int c){
 int v=face(to);
 // Scoped MIT-origin tableau test: alternating color + descending value, empty needs King.
 return v<0?rank(c)==13:red(v)!=red(c)&&rank(v)==rank(c)+1;
}
static bool origin(int src,int index){
 if(src<=Stock||src>=NumPiles||index<0||index>=s.p[src].n)return false;
 return src>=T0?index>=s.hidden[src-T0]:index==s.p[src].n-1;
}
static bool legal(int from,int idx,int to){
 if(!origin(from,idx)||from==to||to<F0||to>=NumPiles)return false;
 const int card=s.p[from].v[idx];
 return to<T0?reserve(to,card,s.p[from].n-idx):landing(to,card);
}
static void clear(int phase){
 for(auto& p:s.p)p.n=0;
 for(auto& h:s.hidden)h=0;
 s.x=s.lane=s.depth=0;s.src=s.start=-1;s.turns=s.moves=s.seen=0;
 s.phase=phase;s.qual=0;s.evt=NoEvent;
}
static void board(){
 clear(Play);
 if(s.trial){
  // Two arrangements teach the COLOR + RANK lock, a reveal, and building up foundations.
  // Six real cards are outside foundations, forty-six are already arranged.
  for(int i=0;i<48;i++)if(i%13<10||i/13>=2)put(F0+suit(i),i);
  for(int i=48;i<52;i++)put(F3,i);
  const int left=s.variant?T3:T0,right=s.variant?T5:T2;
  put(left,10);put(left,24);put(left+1,12);s.hidden[left-T0]=1;
  put(right,23);put(right,11);put(right+1,25);s.hidden[right-T0]=1;
  s.x=left-T0;s.lane=1;
 }else{
  int d[Cards];
  for(int i=0;i<Cards;i++)d[i]=i;
  u32 x=seeds[s.deal];
  for(int i=Cards-1;i>0;i--){x^=x<<13;x^=x>>17;x^=x<<5;const int j=x%static_cast<u32>(i+1);int t=d[i];d[i]=d[j];d[j]=t;}
  int k=0;
  for(int i=0;i<7;i++)for(int c=i;c<7;c++)put(T0+c,d[k++]);
  for(int i=0;i<7;i++)s.hidden[i]=i;
  while(k<Cards)put(Stock,d[k++]);
 }
}
static void deselect(){s.src=s.start=-1;}
static void place(int from,int idx,int to){
 Pile& a=s.p[from];Pile& z=s.p[to];
 for(int i=idx;i<a.n;i++)z.v[z.n++]=a.v[i];
 a.n=idx;
 const bool turned=from>=T0&&a.n&&a.n==s.hidden[from-T0];
 if(turned){s.hidden[from-T0]--;s.seen++;}
 s.turns++;s.moves++;s.depth=0;deselect();
 if(s.trial&&(turned||to<T0))s.qual=1;
 if(homeCount()==Cards){s.phase=Won;pulse(Victory);}
 else pulse(to<T0?Stored:turned?Reveal:Placed);
}
static void draw(){
 if(s.p[Stock].n){popInto(s.p[Stock],s.p[Waste]);s.turns++;pulse(Draw);}
 else if(s.p[Waste].n){while(s.p[Waste].n)popInto(s.p[Waste],s.p[Stock]);s.turns++;pulse(Recycle);}
 else pulse(Declined);
}
extern "C" void kc_reset(int deal,int trial,int variant){
 s.deal=deal>=0&&deal<Deals?deal:0;s.trial=trial!=0;s.variant=variant&1;s.seq=0;clear(Cover);
}
extern "C" void kc_cmd(int key){
 if(s.phase==Cover){if(key==A) {if(s.trial)board();else s.phase=Deal;}return;}
 if(s.phase==Deal){
  if(key==Left)s.deal=(s.deal+Deals-1)%Deals;
  if(key==Right)s.deal=(s.deal+1)%Deals;
  if(key==A)board();
  if(key==B)s.phase=Cover;
  return;
 }
 if(s.phase==Won){
  if(!s.trial){
   if(key==A){s.deal=(s.deal+1)%Deals;board();pulse(Retry);}
   if(key==B){s.phase=Deal;deselect();}
  }
  return;
 }
 if(s.phase==Pause){
  if(key==Menu||key==B)s.phase=Play;
  if(key==A){board();pulse(Retry);}
  return;
 }
 if(key==Menu){if(!s.trial)s.phase=Pause;return;}
 const int p=table(),i=hand();
 if(key==Right||key==Left){
  int dir=key==Right?1:-1;
  s.x=(s.x+dir+7)%7;
  if(!s.lane&&s.x==2)s.x+=dir;
  s.depth=0;return;
 }
 if(key==Up){
  if(s.lane&&s.depth&&s.src<0){s.depth--;return;}
  s.lane=0;if(s.x==2)s.x=3;s.depth=0;return;
 }
 if(key==Down){
  if(!s.lane){s.lane=1;s.depth=0;return;}
  if(s.src<0&&i>s.hidden[p-T0])s.depth++;
  return;
 }
 if(key==B){
  if(s.src>=0){deselect();return;}
  if(p==Waste||p>=T0){
   const int idx=s.p[p].n-1;
   if(origin(p,idx))for(int f=F0;f<=F3;f++)if(legal(p,idx,f)){place(p,idx,f);return;}
  }
  pulse(Declined);return;
 }
 if(key!=A)return;
 if(s.src>=0){
  if(s.src==p){deselect();return;}
  if(legal(s.src,s.start,p)){place(s.src,s.start,p);return;}
  pulse(Declined);return;
 }
 if(p==Stock){draw();return;}
 if(origin(p,i)){s.src=p;s.start=i;return;}
 pulse(Declined);
}
extern "C" int kc_read(int i){
 switch(i){
  case 0:return s.phase;case 1:return s.deal;case 2:return s.x;case 3:return s.lane;
  case 4:return s.depth;case 5:return s.src;case 6:return s.start;case 7:return s.trial;
  case 8:return s.qual;case 9:return s.evt;case 10:return s.seq;case 11:return s.turns;
  case 12:return s.moves;case 13:return s.seen;case 14:return homeCount();case 15:return Deals;
  case 16:return table();case 17:return s.variant;default:return 0;
 }
}
extern "C" int kc_len(int p){return p>=0&&p<NumPiles?s.p[p].n:0;}
extern "C" int kc_card(int p,int i){return i>=0&&i<kc_len(p)?s.p[p].v[i]:-1;}
extern "C" int kc_hidden(int col){return col>=0&&col<7?s.hidden[col]:0;}
extern "C" int kc_legal(int to){return s.phase==Play&&s.src>=0&&legal(s.src,s.start,to);}
extern "C" int kc_saved(){return Saved;}
extern "C" u8* kc_data(){return save;}
extern "C" int kc_dump(){
 if(s.trial||(s.phase!=Play&&s.phase!=Pause&&s.phase!=Won))return 0;
 volatile u8* bytes=save;
 for(int i=0;i<Saved;i++)bytes[i]=0;
 save[0]=0x4b;save[1]=1;save[2]=s.deal;
 save[3]=s.turns&255;save[4]=(s.turns>>8)&255;
 save[5]=s.moves&255;save[6]=(s.moves>>8)&255;save[7]=s.seen;
 save[8]=s.phase==Won;save[9]=s.x;save[10]=s.lane;
 for(int col=0;col<7;col++)save[11+col]=s.hidden[col];
 int k=31;
 for(int i=0;i<NumPiles;i++){
  save[18+i]=s.p[i].n;
  for(int c=0;c<s.p[i].n;c++)save[k++]=s.p[i].v[c];
 }
 return k==83;
}
extern "C" int kc_restore(){
 if(s.trial||save[0]!=0x4b||save[1]!=1||save[2]>=Deals||save[8]>1||save[9]>=7||save[10]>1||(!save[10]&&save[9]==2))return 0;
 const int moves=save[5]+256*save[6],turns=save[3]+256*save[4],seen=save[7];
 if(moves>turns||seen>21||seen>moves)return 0;
 volatile u8 used[Cards];
 for(int i=0;i<Cards;i++)used[i]=0;
 int k=31,totalFound=0;
 for(int p=0;p<NumPiles;p++){
  const int n=save[18+p];
  if(n>Cards||k+n>83||(p>=T0&&save[11+p-T0]>(n?n-1:0)))return 0;
  if(p>=F0&&p<T0&&n>13)return 0;
  const int begin=k;
  for(int i=0;i<n;i++){
   const int c=save[k++];
   if(c>=Cards||used[c])return 0;
   used[c]=true;
   if(p>=F0&&p<T0&&(rank(c)!=i+1||suit(c)!=suit(save[begin])))return 0;
   if(p>=T0&&i>save[11+p-T0]){
    const int below=save[k-2];if(red(below)==red(c)||rank(below)!=rank(c)+1)return 0;
   }
  }
  if(p>=F0&&p<T0)totalFound+=n;
 }
 if(k!=83||static_cast<bool>(save[8])!=(totalFound==Cards))return 0;
 clear(save[8]?Won:Play);s.deal=save[2];s.turns=turns;s.moves=moves;s.seen=seen;s.x=save[9];s.lane=save[10];k=31;
 for(int p=0;p<NumPiles;p++)for(int i=0;i<save[18+p];i++)put(p,save[k++]);
 for(int c=0;c<7;c++)s.hidden[c]=save[11+c];
 return 1;
}
