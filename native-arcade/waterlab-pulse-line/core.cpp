// Learning Rogue's original four-direction pulse waterway. No source or assets from Pipe Boy.
namespace {
constexpr int W=9,H=5,N=W*H,A=16,B=32,LIMIT=720;
constexpr int U=1,R=2,D=4,L=8;
enum Tile {EMPTY,HORIZ,VERT,NE,SE,SW,NW,FILTER_EW,FILTER_NS,VALVE_E,VALVE_S,VALVE_N,VALVE_W,SOURCE,SINK,WALL};
enum Cause {NONE,NO_PIPE,INLET_CLOSED,REVERSE_VALVE,NOT_VERIFIED,RETURN_FLOW};
struct Course {const char grid[N+1];const char queue[25];};
constexpr Course courses[]={
 {"...#.#.#..#..F.....#.#.....S.......G....#.#.#","-d|b---cva-b"},
 {"#.#.#.#.#S...#...G#.f.............#..#.#.#.#.","-ca->-d|b--b"},
 {"...................f....#.#..#.#...GS.#.#.#..","d||b---cv|a---b"},
 {"#.#......#........S....#f#..#.#.#.#..#.#.#..G","--d^b--c||a--b"},
 {".#.#.........F...#....#.#.G#.....#.#S........","---dc><-a|b----ca-b"},
 {"S.......G..#.#...##...#.f..#.#.............#.","--c|d><b|a----d||b--b"},
 {"...............#.G..#.f.#.#S.#...#..#.#......","d||b--c||a--dv^|b-b"},
 {".#.......S..#.#....#...F.........#.#..#.....G","-db----c|d><-b|a-----b"},
 {"#.#.#.#..#..F....GS......#....#.#.#..#.#.#.#.","-db>----b"},
};
int phase,age,stage,quick,managed,cursor,head,heading,placed,pressure,points,filtered,valved,settling,event,serial,fault,distance,source,sink,qlen,edits;
int grid[N],wet[N];
constexpr int limit(int m,int a,int b){return m<a?a:(m>b?b:m);}
int tile(char c){
 switch(c){
 case '-':return HORIZ;case '|':return VERT;case 'a':return NE;case 'b':return SE;case 'c':return SW;case 'd':return NW;
 case 'F':return FILTER_EW;case 'f':return FILTER_NS;case '>':return VALVE_E;case 'v':return VALVE_S;case '^':return VALVE_N;case '<':return VALVE_W;
 case 'S':return SOURCE;case 'G':return SINK;case '#':return WALL;default:return EMPTY;
 }
}
int ports(int code){
 switch(code){
 case HORIZ:case FILTER_EW:case VALVE_E:case VALVE_W:return L|R;
 case VERT:case FILTER_NS:case VALVE_S:case VALVE_N:return U|D;
 case NE:return U|R;case SE:return R|D;case SW:return D|L;case NW:return U|L;
 case SINK:return L;default:return 0;
 }
}
int opposite(int p){return p==U?D:p==D?U:p==R?L:R;}
int arrow(int t){return t==VALVE_E?R:t==VALVE_W?L:t==VALVE_N?U:t==VALVE_S?D:0;}
int near(int i,int p){
 if(p==R&&i%W<W-1)return i+1;
 if(p==L&&i%W>0)return i-1;
 if(p==U&&i>=W)return i-W;
 if(p==D&&i<N-W)return i+W;
 return -1;
}
void sound(int k){event=k;++serial;}
void spill(int why){fault=why;--pressure;if(pressure<=0){phase=2;sound(9);}else sound(7);}
int available(int i){return i>=0&&i<qlen?tile(courses[stage].queue[i]):0;}
void pulse(){
 if(settling){settling=0;filtered=1;points+=47;fault=0;sound(4);return;}
 const int at=near(head,heading);
 if(at<0||grid[at]==EMPTY||grid[at]==WALL){spill(NO_PIPE);return;}
 if(wet[at]){spill(RETURN_FLOW);return;}
 const int part=grid[at],inlet=opposite(heading),align=ports(part);
 if(!(align&inlet)){spill(INLET_CLOSED);return;}
 const auto valve=arrow(part);
 if(valve&&valve==inlet){spill(REVERSE_VALVE);return;}
 if(part==SINK){
  if(!filtered||!valved){spill(NOT_VERIFIED);return;}
  fault=0;head=at;wet[at]=1;++distance;
  points+=12+pressure*11;phase=1;sound(8);return;
 }
 if(valve){if(!valved)points+=39;valved=1;}
 const bool check=part==FILTER_EW||part==FILTER_NS;
 if(check)settling=1;
 head=at;heading=align^inlet;wet[at]=1;++distance;points+=12;fault=0;
 sound(check?3:valve?5:2);
}
}
extern "C" void pulse_begin(int room,int shortRun,int hostTimer){
 quick=shortRun!=0;stage=quick?8:limit(room,0,7);managed=hostTimer!=0;
 phase=age=placed=points=filtered=valved=settling=event=serial=fault=distance=qlen=edits=0;pressure=2;heading=R;
 for(int i=0;i<N;++i){grid[i]=tile(courses[stage].grid[i]);wet[i]=0;if(grid[i]==SOURCE)source=i;if(grid[i]==SINK)sink=i;}
 while(courses[stage].queue[qlen])++qlen;
 cursor=source+1;head=source;wet[source]=1;
}
extern "C" int pulse_tick(int mask){
 if(phase)return phase;
 if(age<360000)++age;
 if(quick&&!managed&&age>=LIMIT){phase=3;sound(10);return phase;}
 if(mask&B){pulse();return phase;}
 if(mask&A){
  const int t=grid[cursor],incoming=available(placed);
  if(!incoming||wet[cursor]||t==SOURCE||t==SINK||t==WALL||t==FILTER_EW||t==FILTER_NS){sound(6);return phase;}
  if(t)++edits;
  grid[cursor]=incoming;++placed;fault=0;sound(1);return phase;
 }
 const int p=mask&1?L:mask&2?R:mask&4?U:mask&8?D:0;
 if(p){const auto at=near(cursor,p);if(at>=0)cursor=at;}
 return phase;
}
extern "C" int pulse_get(int key){
 if(key>=24&&key<24+N)return grid[key-24];
 if(key>=72&&key<72+N)return wet[key-72];
 if(key>=120&&key<145)return available(key-120);
 switch(key){
 case 0:return phase;case 1:return age;case 2:return cursor;case 3:return head;case 4:return heading;
 case 5:return placed;case 6:return qlen-placed;case 7:return pressure;case 8:return points;
 case 9:return filtered;case 10:return valved;case 11:return settling;case 12:return event;case 13:return serial;case 14:return fault;
 case 15:return distance;case 16:return quick&&!managed?limit(LIMIT-age,0,LIMIT):0;case 17:return stage;
 case 18:return available(placed);case 19:return available(placed+1);case 20:return available(placed+2);
 case 21:return source;case 22:return sink;case 23:return edits;default:return 0;
 }
}
