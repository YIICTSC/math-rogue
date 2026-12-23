// New Learning Rogue implementation. See distributed SOURCE.txt for narrow rule provenance.
using U=unsigned;
enum : U {LEFT=1,RIGHT=2,UP=4,DOWN=8,DROP=16,STAMP=32,ACTIVE=0,WON=1,OUT=2,TIME=3,W=7,H=5};
struct Point { U col,h; };
struct Layout { U floor[W],start[W],body,aim,lo,hi,pieces,count; Point goals[3]; };
static constexpr Layout labs[]={
 {{0,1,2,1,2,2,3},{0,0,1,0,1,0,0},1,2,2,4,4,3,{{2,2},{5,2},{6,3}}},
 {{3,2,1,2,2,1,0},{0,0,0,1,1,0,0},5,3,2,4,4,3,{{4,2},{2,2},{0,3}}},
 {{1,1,2,2,1,2,2},{0,2,1,0,2,0,0},0,1,1,4,4,3,{{1,2},{4,2},{6,2}}},
 {{2,2,2,3,2,3,3},{0,0,2,0,2,1,0},1,4,2,5,4,3,{{2,3},{5,3},{6,3}}},
 {{1,1,2,1,2,1,2},{0,2,1,0,1,2,0},0,5,1,5,5,3,{{1,2},{3,2},{5,2}}},
 {{1,1,2,1,2,1,2},{0,2,0,2,0,2,0},0,3,1,5,5,3,{{1,2},{3,2},{6,2}}},
 {{0,1,0,1,0,1,2},{0,0,3,1,3,0,0},1,2,2,4,4,3,{{2,1},{4,1},{6,2}}},
 {{3,2,3,2,3,2,2},{0,2,0,2,0,2,0},6,5,1,5,5,3,{{5,3},{3,3},{0,3}}},
 {{0,1,1,2,1,2,2},{0,0,2,0,2,0,0},1,3,2,4,3,2,{{2,2},{5,2},{0,0}}},
};
static constexpr bool layouts_ok(){
  for(const auto &l:labs){
    if(l.hi>=W||l.lo>=l.hi||l.body>=W||l.aim<l.lo||l.aim>l.hi||l.count<2||l.count>3||l.pieces==0)return false;
    for(U c=0;c<W;++c)if(l.floor[c]+l.start[c]>H||(l.start[c]&&(c<l.lo||c>l.hi)))return false;
    for(U i=0;i<l.count;++i){U c=l.goals[i].col;if(c>=W||l.goals[i].h<l.floor[c]||l.goals[i].h>H)return false;
      for(U j=0;j<i;++j)if(l.goals[j].col==c)return false;}
  }return true;
}
static_assert(layouts_ok());
static const Layout *lab=&labs[8];
static U cubes[W],body,aim,leftPieces,marked,ink,rows,phase,event,serial,age,previous;
static int deadline;
static U height(U c){return lab->floor[c]+cubes[c];}
static void signal(U e){event=e;++serial;}
static void stamp(){
  if(body==lab->goals[marked].col&&height(body)==lab->goals[marked].h&&rows){
    ++marked;signal(7);
    if(marked==lab->count){phase=WON;signal(8);}
  }else{--ink;signal(6);if(!ink)phase=OUT;}
}
static void drop(){
  if(!leftPieces||height(aim)==H){signal(3);return;}
  ++cubes[aim];--leftPieces;signal(4);
  // Only a shelf made entirely of movable boxes clears, never the anchored terrain.
  // One removed box per column lowers the remainder. Recheck from the bottom.
  bool clear=true;
  while(clear){
    clear=false;
    for(U r=1;r<=H&&!clear;++r){
      bool span=true;
      for(U c=lab->lo;c<=lab->hi;++c)if(lab->floor[c]>=r||height(c)<r){span=false;break;}
      if(span){for(U c=lab->lo;c<=lab->hi;++c)--cubes[c];++rows;clear=true;}
    }
    if(clear)signal(5);
  }
}
extern "C" {
void stair_begin(U stage,U shortMode,U host){
  lab=&labs[shortMode?8:stage<8?stage:0];
  for(U c=0;c<W;++c)cubes[c]=lab->start[c];
  body=lab->body;aim=lab->aim;leftPieces=lab->pieces;ink=3;
  marked=rows=phase=event=serial=age=previous=0;deadline=shortMode&&!host?285:-1;
}
U stair_tick(U input){
  input&=63;U edge=input&~previous;previous=input;
  if(phase)return phase;
  ++age;
  // Simultaneous chords never perform a drop or stamp accidentally.
  if(edge&&!((edge-1)&edge)){
    if(edge==LEFT||edge==RIGHT){
      int c=static_cast<int>(body)+(edge==LEFT?-1:1);
      if(c>=0&&c<static_cast<int>(W)&&height(body)<=height(c)+1&&height(c)<=height(body)+1){
        body=static_cast<U>(c);signal(1);
      }else signal(2);
    }else if(edge==UP||edge==DOWN){
      if(edge==UP)aim=aim==lab->hi?lab->lo:aim+1;
      else aim=aim==lab->lo?lab->hi:aim-1;
      signal(1);
    }else if(edge==DROP)drop();
    else if(edge==STAMP)stamp();
  }
  if(!phase&&deadline>0&&!--deadline){phase=TIME;signal(9);}
  return phase;
}
int stair_get(U k){
  switch(k){
    case 0:return phase; case 1:return body; case 2:return aim; case 3:return leftPieces;
    case 4:return marked;case 5:return ink;case 6:return rows;case 7:return event;
    case 8:return serial;case 9:return deadline;case 10:return age;case 11:return lab->count;
    case 12:return lab->lo;case 13:return lab->hi;case 14:return height(body);
    case 15:return phase==WON?190+20*marked+5*leftPieces+3*ink+4*rows:0;
    default:
      if(k>=20&&k<20+W)return lab->floor[k-20];
      if(k>=30&&k<30+W)return cubes[k-30];
      if(k>=40&&k<40+lab->count)return lab->goals[k-40].col;
      if(k>=50&&k<50+lab->count)return lab->goals[k-50].h;
      return -1;
  }
}
}
