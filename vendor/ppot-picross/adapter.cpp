#include <stdint.h>
#include <stddef.h>
namespace {
namespace Constants {
 constexpr uint8_t NumberOfNumbers=8,KeyRepeatDelay=15;
 constexpr uint16_t PuzzleIndex=152,PuzzleWidth=154,PuzzleHeight=155,PuzzleStart=158;
 constexpr uint16_t PuzzleCols=PuzzleStart+16*16,PuzzleRows=PuzzleCols+16*NumberOfNumbers;
 constexpr uint16_t BButtonDelay=64;
}
enum class GridValue:uint8_t {Blank,Selected,Marked,SelectedInImage=16};
uint8_t storage[1024];
uint8_t eeprom_read_byte(const uint8_t* p){const auto i=reinterpret_cast<uintptr_t>(p);return i<sizeof(storage)?storage[i]:0;}
void eeprom_update_byte(uint8_t* p,uint8_t value){const auto i=reinterpret_cast<uintptr_t>(p);if(i<sizeof(storage))storage[i]=value;}
uint16_t eeprom_read_word(const uint16_t* p){const auto i=reinterpret_cast<uintptr_t>(p);return i+1<sizeof(storage)?storage[i]|(uint16_t(storage[i+1])<<8):0;}
void eeprom_update_word(uint16_t* p,uint16_t value){const auto i=reinterpret_cast<uintptr_t>(p);if(i+1<sizeof(storage)){storage[i]=value;storage[i+1]=value>>8;}}
void* starSet(void* ptr,int value,size_t n){auto b=static_cast<uint8_t*>(ptr);for(size_t i=0;i<n;i++)b[i]=uint8_t(value);return ptr;}
#define memset starSet
class Puzzle{
 public:
  Puzzle();
  static uint16_t getPuzzleIndex();static void setPuzzleIndex(uint16_t);
  uint8_t getX();uint8_t getY();uint8_t getSize();
  GridValue getGrid();GridValue getGrid(uint8_t,uint8_t);
  uint8_t getCol(uint8_t,uint8_t);uint8_t getRow(uint8_t,uint8_t);
  void setX(uint8_t);void setY(uint8_t);void setSize(uint8_t);
  void setGrid(GridValue);void setGrid(uint8_t,uint8_t,GridValue);
  void setCol(uint8_t,uint8_t,uint8_t);void setRow(uint8_t,uint8_t,uint8_t);
  void incX();void decX();void incY();void decY();bool isColMatch(uint8_t);bool isRowMatch(uint8_t);void updateRowCols();
 private:
  uint8_t x=0,y=0,rows[Constants::NumberOfNumbers*16],cols[Constants::NumberOfNumbers*16];
};
#include "puzzle_rules.inc"
#include "boards.h"
Puzzle puzzle;
enum Phase:uint8_t {Title,Select,Play,Leave,Clear,Complete};
enum Keys:uint8_t {Left=1,Right=2,Up=4,Down=8,A=16,B=32};
constexpr uint8_t stages=sizeof(constellations)/sizeof(constellations[0]);
Phase state=Title;
GridValue stroke=GridValue::Blank;
uint8_t stage=0,unlocked=1,previous=0,bothFrames=0,repeatAt=0;
uint16_t edits=0,stamp=0,sequence=0,completed=0;
uint32_t frame=0;
bool full=false,restoring=false;
uint8_t expected=0;
void countLines(const Constellation& c){
 for(uint8_t i=0;i<c.size;i++){
  uint8_t row[8]={},col[8]={},nr=0,nc=0,rr=0,cc=0;
  for(uint8_t j=0;j<c.size;j++){
   const bool x=(c.design[i]>>j)&1,y=(c.design[j]>>i)&1;
   if(x){rr++;expected++;}else if(rr){row[nr++]=rr;rr=0;}
   if(y){cc++;}else if(cc){col[nc++]=cc;cc=0;}
  }
  if(rr)row[nr++]=rr;if(cc)col[nc++]=cc;
  for(uint8_t j=0;j<8;j++){puzzle.setRow(i,j,row[j]);puzzle.setCol(i,j,col[j]);}
 }
}
void check(){
 completed=0;const uint8_t n=puzzle.getSize();
 for(uint8_t i=0;i<n;i++)completed+=(!puzzle.isColMatch(i)?0:1)+(!puzzle.isRowMatch(i)?0:1);
 if(state==Play&&completed==2*n){
   if(stage+1==stages)full=true;
   else if(unlocked<stage+2)unlocked=stage+2;
   state=Clear;
 }
}
void start(){
 const auto& c=constellations[stage];puzzle.setSize(c.size);Puzzle::setPuzzleIndex(stage);
 puzzle.setX(0);puzzle.setY(0);edits=0;expected=0;frame=0;bothFrames=repeatAt=0;
 for(uint8_t y=0;y<c.size;y++)for(uint8_t x=0;x<c.size;x++)storage[Constants::PuzzleStart+y*c.size+x]=(c.design[y]&(1<<x))?16:0;
 countLines(c);puzzle.updateRowCols();state=Play;restoring=true;stroke=GridValue::Blank;sequence++;stamp++;check();
}
void update(GridValue next){
 if(puzzle.getGrid()==next)return;
 puzzle.setGrid(next);edits++;stamp++;check();
}
}
extern "C" void starcross_reset(){
 memset(storage,0,sizeof(storage));puzzle.setX(0);puzzle.setY(0);state=Title;
 stage=0;unlocked=1;previous=bothFrames=repeatAt=expected=0;edits=stamp=sequence=completed=0;
 frame=0;full=restoring=false;stroke=GridValue::Blank;
}
extern "C" void starcross_restore_unlock(uint32_t n){
 if(state!=Title)return;
 unlocked=uint8_t(n<1?1:n>stages?stages:n);full=n>stages;
}
extern "C" void starcross_restore_cell(uint32_t i,uint32_t v){
 const auto n=puzzle.getSize();
 if(state==Play&&restoring&&v<=2&&i<uint32_t(n)*n){
   auto& c=storage[Constants::PuzzleStart+i];c=(c&16)|uint8_t(v);
 }
}
extern "C" void starcross_finish_resume(uint32_t x,uint32_t y,uint32_t count){
 if(state!=Play||!restoring)return;
 const auto n=puzzle.getSize();puzzle.setX(uint8_t(x<n?x:0));puzzle.setY(uint8_t(y<n?y:0));edits=uint16_t(count>65535?65535:count);
 restoring=false;puzzle.updateRowCols();stamp++;check();
}
extern "C" void starcross_cancel_input(){previous=bothFrames=0;}
extern "C" void starcross_tick(int mask){
 const uint8_t key=mask&63,edges=key&~previous;previous=key;
 if(state==Play)frame++;
 switch(state){
  case Title:if(edges&(A|B))state=Select;break;
  case Select:
   if((edges&Left)&&stage>0)stage--;if((edges&Right)&&stage+1<unlocked)stage++;
   if(edges&A)start();else if(edges&B)state=Title;break;
  case Play:{
   if(key==(A|B)){if(++bothFrames>=Constants::BButtonDelay){state=Leave;bothFrames=0;}return;}
   if(key)restoring=false;
   bothFrames=0;
   uint8_t direction=0;
   for(uint8_t bit=1;bit<=8;bit<<=1)if((edges&bit)||((key&bit)&&(frame%Constants::KeyRepeatDelay==repeatAt))){direction=bit;break;}
   if(direction){
    if(edges&direction)repeatAt=frame%Constants::KeyRepeatDelay;
    if(direction==Left)puzzle.decX();else if(direction==Right)puzzle.incX();else if(direction==Up)puzzle.decY();else puzzle.incY();
    if(((key&A)&&!(edges&A))||((key&B)&&!(edges&B)))update(stroke);
   }else if(edges&A){
    stroke=puzzle.getGrid()==GridValue::Selected?GridValue::Blank:GridValue::Selected;update(stroke);
   }else if(edges&B){
    stroke=puzzle.getGrid()==GridValue::Marked?GridValue::Blank:GridValue::Marked;update(stroke);
   }
   break;}
  case Leave:if(edges&A)state=Select;else if(edges&B)state=Play;break;
  case Clear:
   if(edges&B)state=Select;
   else if(edges&A){if(stage+1==stages)state=Complete;else {stage++;start();}}
   break;
  case Complete:if(edges&(A|B))state=Title;break;
 }
}
extern "C" int starcross_read(int index){
 const uint8_t n=puzzle.getSize();
 switch(index){
  case 0:return state;case 1:return stage+1;case 2:return unlocked;case 3:return puzzle.getX();case 4:return puzzle.getY();
  case 5:return n;case 6:return edits;case 7:return completed;case 8:return expected;case 9:return stages;case 10:return full;
  case 11:return stamp;case 12:return sequence;case 13:return constellations[stage].size;case 14:return bothFrames;
  case 15:{int number=0;for(uint8_t y=0;y<n;y++)for(uint8_t x=0;x<n;x++)number+=puzzle.getGrid(x,y)==GridValue::Selected;return number;}
 }
 if(index>=32&&index<32+n*n)return int(puzzle.getGrid(uint8_t((index-32)%n),uint8_t((index-32)/n)));
 if(index>=256&&index<256+n*8)return puzzle.getRow(uint8_t((index-256)/8),uint8_t((index-256)%8));
 if(index>=384&&index<384+n*8)return puzzle.getCol(uint8_t((index-384)/8),uint8_t((index-384)%8));
 if(index>=512&&index<512+n)return puzzle.isRowMatch(uint8_t(index-512));
 if(index>=544&&index<544+n)return puzzle.isColMatch(uint8_t(index-544));
 return 0;
}
