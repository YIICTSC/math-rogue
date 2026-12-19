// Independent portable board/editor for Learning Rogue. Pure Filmote BSD logic
// used with full original attribution; hardware and upstream boards/media omitted.
#include <stdint.h>
#include "adapter.h"
#include "boards.h"
namespace {
constexpr unsigned NUMBER_OF_GATES=12,NUMBER_OF_CONNECTORS=26;
constexpr int TERMINAL_MINUS=20,TERMINAL_PLUS=21,CONNECTOR_INPUT_A=0,CONNECTOR_INPUT_B=1;
enum class ItemType:uint8_t{AND,NAND,OR,NOR,XOR,XNOR,NOT,BLANK,SWITCH_UP,SWITCH_DOWN,LED};
struct Gate{
 ItemType type;bool input1,input2;
 #include "gate_rules.inc"
};
struct Connector{uint8_t fromItem,toItem,toInput;bool active;};
struct OutcomeData{uint8_t switchState0,switchState1,switchState2,ledState0,ledState1,ledState2;bool successful;};
struct Level{
 Gate items[NUMBER_OF_GATES];uint8_t numberOfOutcomes;OutcomeData outcome[8];
 bool levelComplete(){for(unsigned k=0;k<numberOfOutcomes;k++)if(!outcome[k].successful)return false;return true;}
};
#include "logic_rules.inc"
enum Screen:int{Title,Select,Board,Menu,Results,Help,Done,Reset};
Screen page=Title;
Level level{};
Connector wires[NUMBER_OF_CONNECTORS]{};
unsigned picked=0,unlocked=1,revision=0,matched=0,shown=0,selectedMenu=0,toggles=0;
bool didTest=false,complete=false;
int cursor=0,pin=0,pendingIndex=-1,pinOwner=-1; bool committing=false;
unsigned prev=0;int srcs[24]{},dsts[24]{},ports[24]{},choiceCount=0;
unsigned values[8]{};
const Lesson& lesson(){return lessons[picked];}
int columnOf(int i){return i/3;}
bool active(int i){return i>=0&&i<12&&level.items[i].type!=ItemType::BLANK;}
bool inputExists(int i,int p){
 return active(i)&&p>=0&&p<2&&(!p||(level.items[i].type!=ItemType::NOT&&level.items[i].type!=ItemType::LED));
}
bool powered(int i){return i==TERMINAL_MINUS||i==TERMINAL_PLUS;}
bool validWire(int s,int d,int p){
 if(!inputExists(d,p))return false;
 if(powered(s))return true;
 return active(s)&&s<9&&columnOf(s)<columnOf(d)&&d>=3;
}
bool insert(int s,int d,int p,bool flip){
 if(!validWire(s,d,p))return false;
 int vacant=-1;
 for(unsigned i=0;i<NUMBER_OF_CONNECTORS;i++){
  auto &c=wires[i];
  if(c.active&&c.toItem==d&&c.toInput==p){
   if(c.fromItem==s&&flip)c.active=false;
   else c.fromItem=s;
   updateResults(level.items,wires);revision++;return true;
  }
  if(!c.active&&vacant<0)vacant=i;
 }
 if(vacant<0)return false;
 wires[vacant]={static_cast<uint8_t>(s),static_cast<uint8_t>(d),static_cast<uint8_t>(p),true};
 updateResults(level.items,wires);revision++;return true;
}
void live(){
 for(unsigned i=0;i<lesson().nIn;i++)level.items[i].type=(toggles&(1u<<i))?ItemType::SWITCH_UP:ItemType::SWITCH_DOWN;
 updateResults(level.items,wires);
}
unsigned output(){
 unsigned m=0;for(unsigned j=0;j<lesson().nOut;j++)if(level.items[9+j].output())m|=1u<<j;
 return m;
}
bool configure(int index,int type){
 if(index<3||index>8||type<0||type>7||!(lesson().editable&(1u<<(index-3))))return false;
 if(static_cast<int>(level.items[index].type)==type)return true;
 level.items[index].type=static_cast<ItemType>(type);
 for(auto &c:wires)if(c.active&&(c.toItem==index||c.fromItem==index)&&!validWire(c.fromItem,c.toItem,c.toInput))c.active=false;
 live();revision++;return true;
}
void choose(int index){
 picked=index;toggles=0;complete=didTest=false;matched=shown=0;selectedMenu=0;
 committing=false;pendingIndex=-1;choiceCount=0;pinOwner=-1;
 cursor=index==0?4:0;pin=index==0?1:0;
 for(auto &g:level.items){g.type=ItemType::BLANK;g.input1=g.input2=false;}
 for(auto &w:wires){w.active=false;w.fromItem=w.toItem=w.toInput=0;}
 const auto &data=lesson();
 for(unsigned i=0;i<data.nIn;i++)level.items[i].type=ItemType::SWITCH_DOWN;
 for(unsigned i=0;i<6;i++)level.items[i+3].type=static_cast<ItemType>(data.type[i]);
 for(unsigned i=0;i<data.nOut;i++)level.items[i+9].type=ItemType::LED;
 for(unsigned i=0;i<data.nIn;i++){insert(TERMINAL_PLUS,i,0,false);insert(TERMINAL_MINUS,i,1,false);}
 for(const auto &fixed:data.opening)if(fixed[0]>=0)insert(fixed[0],fixed[1],fixed[2],false);
 level.numberOfOutcomes=static_cast<uint8_t>(1u<<data.nIn);
 for(unsigned i=0;i<level.numberOfOutcomes;i++){
   const unsigned mask=data.mask[i];
   level.outcome[i]={static_cast<uint8_t>(data.nIn>=1?i&1:2),static_cast<uint8_t>(data.nIn>=2?(i>>1)&1:2),static_cast<uint8_t>(data.nIn>=3?(i>>2)&1:2),
    static_cast<uint8_t>(data.nOut>=1?mask&1:2),static_cast<uint8_t>(data.nOut>=2?(mask>>1)&1:2),static_cast<uint8_t>(data.nOut>=3?(mask>>2)&1:2),false};
   values[i]=0;
 }
 live();revision++;page=Board;
}
void append(int s,int d,int p){
 if(choiceCount>=24||!validWire(s,d,p))return;
 for(int i=0;i<choiceCount;i++)if(srcs[i]==s&&dsts[i]==d&&ports[i]==p)return;
 srcs[choiceCount]=s;dsts[choiceCount]=d;ports[choiceCount]=p;choiceCount++;
}
void populate(){
 committing=true;choiceCount=0;pendingIndex=-1;
 if(pinOwner==cursor){
   pin=(pin+1)%3;
   if(pin==1&&!inputExists(cursor,1))pin=2;
 }else{pin=(picked==0&&cursor==4&&!islevelFullyWired(&level,wires))?1:0;}
 pinOwner=cursor;
 if(cursor>=9)pin=0;
 if(pin==2){
   for(int x=columnOf(cursor)+1;x<4;x++)for(int lane=0;lane<3;lane++){
     int order=(cursor%3+lane)%3,d=x*3+order;
     append(cursor,d,0);append(cursor,d,1);
   }
 }else{
   for(int x=columnOf(cursor)-1;x>=0;x--)for(int lane=0;lane<3;lane++){
     int order=(cursor%3+lane)%3;
     append(x*3+order,cursor,pin);
   }
   append(TERMINAL_MINUS,cursor,pin);append(TERMINAL_PLUS,cursor,pin);
 }
}
void inspect(){
 matched=shown=0;didTest=true;complete=islevelFullyWired(&level,wires);
 test(&level,wires);complete=complete&&level.levelComplete();
 for(unsigned i=0;i<level.numberOfOutcomes;i++){
  for(unsigned j=0;j<lesson().nIn;j++)level.items[j].type=(i&(1u<<j))?ItemType::SWITCH_UP:ItemType::SWITCH_DOWN;
  updateResults(level.items,wires);values[i]=output();if(level.outcome[i].successful)matched++;
 }
 live();if(complete&&unlocked<picked+2)unlocked=picked+2;page=Results;
}
void move(unsigned edge){
 const auto next=(edge&2)?1:(edge&1)?-1:0;
 if(cursor==12){if(next<0)cursor=9;return;}
 if(next){if(next>0&&cursor>=9)cursor=12;else if(next<0&&cursor>=3)cursor-=3;else if(next>0&&cursor<9)cursor+=3;}
 else if((edge&4)&&cursor%3>0)cursor--;
 else if((edge&8)&&cursor%3<2)cursor++;
}
}
void logix_release(){prev=0;pendingIndex=-1;committing=false;choiceCount=0;}
void logix_reset(int n){
 unlocked=n>=1&&n<=static_cast<int>(LessonCount+1)?n:1;
 choose(0);page=Title;prev=0;
}
int logix_open(int n){if(n<0||n>=static_cast<int>(LessonCount)||n>=static_cast<int>(unlocked))return 0;choose(n);return 1;}
int logix_gate(int at,int kind){return page==Board&&configure(at,kind);}
int logix_wire(int from,int at,int port){return page==Board&&insert(from,at,port,false);}
void logix_tick(int mask){
 unsigned held=mask&63,edge=held&~prev,off=prev&~held;
 prev=held;
 if(page==Title){if(edge&16)page=Select;return;}
 if(page==Select){
  if((edge&1)&&picked>0)picked--;
  if((edge&2)&&picked+1<LessonCount&&picked+1<unlocked)picked++;
  if(edge&16)choose(picked);
  if(edge&32)page=Title;
  return;
 }
 if(page==Results){
  if(edge&4&&shown>0)shown--;
  if(edge&8&&shown+1<level.numberOfOutcomes)shown++;
  if(edge&32)page=Board;
  if(edge&16&&complete){if(picked+1==LessonCount)page=Done;else choose(picked+1);}
  else if(edge&16)page=Board;
  return;
 }
 if(page==Done){if(edge&48)page=Select;return;}
 if(page==Reset){if(edge&16)choose(picked);if(edge&32)page=Menu;return;}
 if(page==Help){
   if(edge&4&&shown>0)shown--;
   if(edge&8&&shown<6)shown++;
   if(edge&48)page=Menu;
   return;
 }
 if(page==Menu){
  if(edge&4&&selectedMenu>0)selectedMenu--;
  if(edge&8&&selectedMenu<4)selectedMenu++;
  if(edge&32){page=Board;return;}
  if(edge&16){
    if(selectedMenu==0)inspect();
    else if(selectedMenu==1){didTest=complete=false;shown=0;page=Results;}
    else if(selectedMenu==2){shown=0;page=Help;}
    else if(selectedMenu==3)page=Reset;
    else page=Select;
  }
  return;
 }
 if(cursor==12&&(edge&16)){selectedMenu=0;page=Menu;return;}
 if((edge&16)&&active(cursor))populate();
 if((held&16)&&committing){
   if((edge&15)&&choiceCount){
    const int dir=(edge&4)?-1:((edge&8)?1:((!!(edge&2))==(pin==2)?1:-1));
    if(pendingIndex<0)pendingIndex=0;
    else pendingIndex=(pendingIndex+dir+choiceCount)%choiceCount;
   }
   return;
 }
 if((off&16)&&committing){
   if(pendingIndex>=0)insert(srcs[pendingIndex],dsts[pendingIndex],ports[pendingIndex],true);
   committing=false;pendingIndex=-1;return;
 }
 if(held&32){
   if(cursor>=0&&cursor<static_cast<int>(lesson().nIn)){
    if(edge&4)toggles|=1u<<cursor;
    if(edge&8)toggles&=~(1u<<cursor);
    if(edge&12){revision++;live();}
   }else if(cursor>=3&&cursor<9&&(edge&12)){
      const int shift=(edge&4)?1:7;configure(cursor,(static_cast<int>(level.items[cursor].type)+shift)%8);
   }
   return;
 }
 if(off&32)return;
 if(edge&15){const int before=cursor;move(edge);if(before!=cursor){pinOwner=-1;if(picked!=0||cursor!=4)pin=0;}}
}
int logix_read(int k){
 if(k>=32&&k<44)return static_cast<int>(level.items[k-32].type);
 if(k>=48&&k<60)return level.items[k-48].output();
 if(k>=64&&k<76)return (k>=67&&k<=72)?!!(lesson().editable&(1u<<(k-67))):0;
 if(k>=80&&k<88)return lesson().mask[k-80];
 if(k>=100&&k<108)return didTest?level.outcome[k-100].successful:-1;
 if(k>=112&&k<120)return didTest?values[k-112]:-1;
 if(k>=128&&k<128+static_cast<int>(NUMBER_OF_CONNECTORS)){
  const auto &c=wires[k-128];return c.active?1+c.fromItem+(c.toItem<<5)+(c.toInput<<9):0;
 }
 switch(k){
 case 0:return page;case 1:return picked;case 2:return unlocked;case 3:return cursor;
 case 4:return pin;case 5:return pendingIndex>=0?srcs[pendingIndex]:-1;case 6:return pendingIndex>=0?dsts[pendingIndex]:-1;
 case 7:return matched;case 8:return level.numberOfOutcomes;case 9:return selectedMenu;
 case 10:return lesson().nIn;case 11:return lesson().nOut;case 12:return toggles;case 13:return output();case 14:return shown;
 case 15:return revision;case 16:return didTest&&complete;case 17:return committing;case 18:return pendingIndex>=0?ports[pendingIndex]:-1;
 case 19:return LessonCount;case 20:return islevelFullyWired(&level,wires);case 21:return didTest;
 default:return 0;
 }
}
