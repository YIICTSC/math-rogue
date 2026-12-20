/*
 * Ring Puzzle board rotation: adapted from ring_puzzle_game/Game.cpp
 * Copyright (c) 2017 Skuratovich Sergey. MIT; see COPYING.txt.
 * This adapter replaces the Arduboy platform, level data, UI and randomizer.
 */
using Byte = unsigned char;
using Num = unsigned int;
namespace {
constexpr int LEFT=1, RIGHT=2, UP=4, DOWN=8, A=16, B=32;
constexpr int FULL_STAGES=12, RANDOM_STAGE=13;
enum Mode { Cursor, Rotate, Preview };
enum Phase { Title, Shelf, Play, Clear, End };
int tiles[16]{};
int side=4,phase=Title,stage=0,unlocked=1,column=0,row=0,mode=Cursor,last=0,moves=0,outcome=0;
Num elapsed=0,randomState=1;
bool trial=false;
// Base layouts begin solved. Every origin below was authored for the new edition.
// A number's tens digit is the line; one's digit is direction (0/1/2/3=left/right/up/down).
constexpr Byte lessons[FULL_STAGES][13]={
 {1,255},
 {11,2,255},
 {1,12,21,255},
 {13,20,3,11,255},
 {10,22,31,12,1,255},
 {32,1,22,30,3,10,255},
 {13,21,30,12,1,23,10,255},
 {1,3,11,32,10,21,12,31,255},
 {23,1,33,10,12,21,2,30,11,255},
 {11,22,31,3,20,13,1,32,10,13,255},
 {33,10,3,21,2,12,30,11,13,22,31,255},
 {32,1,22,10,13,30,2,31,11,23,20,12,255}
};
constexpr Byte trialPlan[]{1,13,255};
int wrap(int i){return (i+side)%side;}
int indexOf(int c,int r){return wrap(c)*side+wrap(r);}
bool solved(){
 for(int i=0;i<side*side;i++) if(tiles[i]!=i) return false;
 return true;
}
// Adapted expression: carry one tile around the selected ring, wrapping each coordinate.
void rotate(int c,int r,int direction){
 const int dc=direction==0?side-1:direction==1?1:0;
 const int dr=direction==2?side-1:direction==3?1:0;
 int carried=tiles[indexOf(c,r)];
 for(int count=0;count<side;count++){
  c+=dc; r+=dr;
  const int i=indexOf(c,r), next=tiles[i];
  tiles[i]=carried; carried=next;
 }
}
void fromCode(Byte code){const int d=code%10,line=code/10;rotate(d<2?0:line,d<2?line:0,d);}
Num nextRandom(){
 randomState^=randomState<<13;randomState^=randomState>>17;randomState^=randomState<<5;return randomState;
}
void openBoard(){
 side=trial?3:4; column=row=moves=0;elapsed=0;mode=Cursor;outcome=0;
 for(int i=0;i<side*side;i++)tiles[i]=i;
 if(trial){for(const auto code:trialPlan)if(code!=255)fromCode(code);}
 else if(stage<FULL_STAGES){for(const auto code:lessons[stage]){if(code==255)break;fromCode(code);}}
 else{
  for(int i=0;i<16;i++){
   const Num n=nextRandom();fromCode(static_cast<Byte>(((n>>9)%4u)*10u+n%4u));
  }
  if(solved())rotate(0,0,1);
 }
 phase=Play;
}
int direction(int pressed){
 if(pressed&LEFT)return 0;
 if(pressed&RIGHT)return 1;
 if(pressed&UP)return 2;
 if(pressed&DOWN)return 3;
 return -1;
}
}
extern "C" {
void ring_reset(int progress,int shortTrial,Num seed){
 trial=shortTrial!=0;randomState=seed?seed:1;stage=last=moves=outcome=column=row=0;mode=Cursor;elapsed=0;
 unlocked=(progress>=1&&progress<=RANDOM_STAGE)?progress:1;
 for(int i=0;i<16;i++)tiles[i]=i;
 side=4;phase=Title;
 if(trial)openBoard();
}
void ring_release(){last=0;mode=Cursor;}
void ring_tick(int mask){
 mask&=63;
 const int pressed=mask&~last;
 last=mask;
 if(phase==Title){if(pressed&(A|B)){phase=Shelf;stage=0;}return;}
 if(phase==Shelf){
  if(pressed&B){phase=Title;return;}
  if(pressed&A){openBoard();return;}
  if(pressed&(LEFT|UP))stage=(stage+unlocked-1)%unlocked;
  else if(pressed&(RIGHT|DOWN))stage=(stage+1)%unlocked;
  return;
 }
 if(phase==End){if(pressed&(A|B))phase=Shelf;return;}
 if(phase==Clear){
  if(trial)return;
  if(pressed&B){phase=Shelf;return;}
  if(pressed&A){
   if(stage==FULL_STAGES-1){phase=End;stage=FULL_STAGES;return;}
   if(stage<FULL_STAGES)++stage;
   openBoard();
  }
  return;
 }
 if(elapsed<359994u)++elapsed;
 if(mode==Rotate&&!(mask&A))mode=Cursor;
 if(mode==Preview&&!(mask&B))mode=Cursor;
 if(mode==Cursor){
  if(pressed&A)mode=Rotate;
  else if(pressed&B)mode=Preview;
 }
 const int d=direction(pressed);
 if(mode==Preview || d<0)return;
 if(mode==Rotate){
  rotate(column,row,d);
  if(moves<9999)++moves;
  if(solved()){
   outcome=1;mode=Cursor;phase=Clear;
   if(!trial&&stage+2>unlocked&&stage<FULL_STAGES)unlocked=stage+2;
  }
 }else{
  if(d==0)column=wrap(column-1);else if(d==1)column=wrap(column+1);
  if(d==2)row=wrap(row-1);else if(d==3)row=wrap(row+1);
 }
}
int ring_read(int field){
 switch(field){
  case 0:return phase;
  case 1:return side;
  case 2:return stage;
  case 3:return unlocked;
  case 4:return column;
  case 5:return row;
  case 6:return mode;
  case 7:return moves;
  case 8:return static_cast<int>(elapsed);
  case 9:return outcome;
  case 10:return trial?1:0;
  case 11:return RANDOM_STAGE;
  default:return field>=16&&field<16+side*side?tiles[field-16]:-1;
 }
}
}
