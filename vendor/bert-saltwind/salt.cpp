// Original independent Learning Rogue harbor exploration. Read SOURCE.txt.
struct Board{const char* coast;int start,cargo[2],needs[2],stock[4][2],limit;};
static const Board levels[]={
 {"..L......0..1.2..##..##....3....",8,{0,0}, {2,3}, {{1,6},{12,-1},{3,-1},{4,-1}},24},
 {"...#..3.0..>.##L...#2.....1...<.",9,{2,0}, {1,3}, {{9,3},{4,-1},{14,-1},{2,-1}},31},
 {"..2..#...<....3.L.###....0...1..",31,{3,2}, {0,1}, {{13,-1},{8,6},{14,-1},{8,-1}},32},
 {"0...#.1<.>.#.......3#.L.2.......",26,{1,0}, {2,3}, {{2,9},{11,-1},{6,-1},{3,13}},32},
 {"...L.#..1..>...3..###....0...2..",27,{0,1}, {2,3}, {{3,13},{4,-1},{6,-1},{2,8}},36},
 {"...0..2.3...##.....>.1.L.#......",24,{3,3}, {0,2}, {{13,6},{12,-1},{9,-1},{3,-1}},37},
 {"1....L....##.<2.3..>......0.##..",31,{0,2}, {1,3}, {{3,-1},{8,1},{13,-1},{9,-1}},39},
 {"0..#..L....2>.....##..1...3...<.",24,{1,0}, {2,3}, {{1,7},{2,-1},{6,8},{13,-1}},41},
 {"......L..0..1.2..##..##....3....",8,{0,0}, {2,3}, {{1,6},{1,-1},{3,-1},{4,-1}},20}
};
static const Board* board;
static int phase,tick,pos,active,cargo[2],stock[4],turns,seconds,repeat,direction,event,serial,score,stage,trades,denied,drift,posts;
static void pulse(int n){event=n;serial++;}
static int port(){
 int c=board->coast[pos];
 return c>='0'&&c<='3'?c-'0':-1;
}
static int offer(){
 const int id=port();
 return id>=0&&stock[id]<2?board->stock[id][stock[id]]:-1;
}
static int pairs(){return (cargo[0]==board->needs[0]&&cargo[1]==board->needs[1])||(cargo[1]==board->needs[0]&&cargo[0]==board->needs[1]);}
extern "C" void salt_begin(int area,int trial,int host){
 stage=trial?8:area>=0&&area<8?area:0;
 board=levels+stage;pos=board->start;cargo[0]=board->cargo[0];cargo[1]=board->cargo[1];
 for(int& v:stock)v=0;
 phase=tick=active=turns=repeat=direction=event=serial=score=trades=denied=drift=posts=0;
 seconds=host?-1:trial?270:1800;
}
static int target(int from,int d){
 const int x=from%8+(d==2?1:d==1?-1:0),y=from/8+(d==8?1:d==4?-1:0);
 if(x<0||x>=8||y<0||y>=4||board->coast[y*8+x]=='#')return from;
 return y*8+x;
}
extern "C" int salt_tick(int held,int edge){
 if(phase)return phase;
 tick++;
 if(seconds>0&&--seconds==0){phase=3;return phase;}
 if(edge&32){active^=1;pulse(2);return 0;}
 if(edge&16){
  const int id=port(),p=offer();
  if(board->coast[pos]=='L'){
   if(!pairs()){++denied;pulse(6);return 0;}
   ++posts;score=240+(board->limit-turns)*3+trades*7;
   phase=1;pulse(8);return 1;
  }
  if(id<0){++denied;pulse(9);return 0;}
  if(p<0){++denied;pulse(5);return 0;}
  if(cargo[active]!=p/4){++denied;pulse(4);return 0;}
  cargo[active]=p%4;stock[id]++;trades++;pulse(3);return 0;
 }
 const int d=held&15;
 if(!d||(d&(d-1))!=0){repeat=direction=0;return 0;}
 if(!(edge&d)&&direction==d&&--repeat>0)return 0;
 direction=d;repeat=6;
 const int to=target(pos,d);
 if(to==pos){pulse(10);return 0;}
 pos=to;turns++;
 if(board->coast[pos]=='<'||board->coast[pos]=='>'){
  const int slide=target(pos,board->coast[pos]=='<'?1:2);
  if(slide!=pos){pos=slide;++drift;pulse(7);}else pulse(1);
 }else pulse(1);
 if(turns==board->limit){phase=2;pulse(11);}
 return phase;
}
extern "C" int salt_get(int n){
 const int p=offer();
 switch(n){case 0:return phase;case 1:return tick;case 2:return pos;case 3:return active;
 case 4:return cargo[0];case 5:return cargo[1];case 6:return port();
 case 7:return p<0?-1:p/4;case 8:return p<0?-1:p%4;
 case 9:return board->needs[0];case 10:return board->needs[1];case 11:return turns;case 12:return board->limit;
 case 13:return seconds;case 14:return serial;case 15:return event;case 16:return score;case 17:return stage;
 case 18:return trades;case 19:return denied;case 20:return drift;case 21:return posts;case 22:return pairs();
 case 23:return board->coast[pos]=='L';case 24:return stock[0]+3*stock[1]+9*stock[2]+27*stock[3];
 case 25:return repeat;case 26:return direction;default:return -1;}
}
