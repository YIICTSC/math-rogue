/*
 * Split motion locally adapted from Bangi/Bangi/game.h lines 612-635 only.
 * Copyright (C) 2016 Ignacio Vina (@igvina), Apache License 2.0.
 * Changed: fixed-point independent opposite lanes, icon recipients and timing.
 * New Learning Rogue boards, rules, illustration and audio; no Arduboy media or API.
 */
namespace {
enum Phase {Cover,Shelf,Play,Pause,Clear,Finish,Time,Out};
enum Key {Left=1,Right=2,Up=4,Down=8,A=16,B=32,Esc=64};
enum Event {Silent,Flip,Launch,Miss,Pair,All};
struct Lane{int left,right,s0,s1,s2,flip;constexpr int socket(int n)const{return n==0?s0:n==1?s1:s2;}};
struct Board{int count,tries;Lane lane[3];};
// Receivers, socket coordinates and icon orientation independently authored.
constexpr Board stages[]={
 {2,4,{{0,8,2,4,7,0},{3,11,3,6,7,1}}},
 {2,4,{{2,10,4,5,6,1},{0,6,3,4,5,0}}},
 {3,5,{{2,10,4,6,9,0},{0,9,2,4,7,1},{3,11,7,8,9,1}}},
 {3,5,{{1,7,2,4,7,1},{3,10,4,5,7,0},{2,8,2,5,8,0}}},
 {3,4,{{4,10,3,6,7,0},{0,11,2,6,9,1},{1,9,5,7,8,0}}},
 {3,4,{{0,8,1,3,4,1},{4,11,5,6,8,1},{1,7,4,6,9,0}}},
 {3,3,{{2,8,4,5,7,1},{0,10,1,4,5,0},{3,9,6,8,10,1}}},
 {3,3,{{0,7,0,3,6,0},{4,11,5,8,9,1},{1,11,2,5,6,0}}},
};
constexpr Board trialBoard={2,4,{{1,7,2,4,6,0},{4,10,2,5,7,1}}};
constexpr int nStages=sizeof(stages)/sizeof(stages[0]),units=4,speed=1,maxTicks=56;
int phase,returnPhase,stage,selected,open,trial,active,socket,flip,tries,lit,qualified,eventSeq,lastEvent,flights,mistakes,ticks;
int at,pL,pR,reachL,reachR,lifeL,lifeR,frame,remaining;
bool inFlight;
constexpr int clamp(int n,int lo,int hi){return n<lo?lo:n>hi?hi:n;}
constexpr int absN(int n){return n<0?-n:n;}
const Board& board(){return trial?trialBoard:stages[stage];}
const Lane& row(){return board().lane[active];}
void pulse(int e){lastEvent=e;++eventSeq;}
void resetBoard(){
 phase=Play;active=0;socket=1;flip=0;tries=board().tries;lit=0;flights=0;mistakes=0;inFlight=false;remaining=0;
 at=pL=pR=reachL=reachR=lifeL=lifeR=0;frame=0;
}
int firstUnlit(int start,int step){
 for(int i=1;i<=board().count;++i){const int n=(start+i*step+3*board().count)%board().count;if(!(lit&(1<<n)))return n;}
 return start;
}
void releasePair(){
 // The only source-derived rule: duplicate smaller pieces at the same point with opposite x velocity.
 at=row().socket(socket)*units;pL=pR=at;reachL=reachR=0;lifeL=lifeR=1;frame=0;inFlight=true;remaining=0;++flights;pulse(Launch);
}
void resolve(){
 inFlight=false;
 if(lifeL==2&&lifeR==2&&absN(reachL-reachR)<=units&&flip==row().flip){
  lit|=1<<active;qualified=1;
  if(lit==((1<<board().count)-1)){phase=Clear;if(!trial&&stage+1<nStages&&open<stage+2)open=stage+2;pulse(All);return;}
  active=firstUnlit(active,1);socket=1;remaining=8;pulse(Pair);return;
 }
 ++mistakes;--tries;remaining=14;
 if(!tries)phase=Out;
 pulse(Miss);
}
}
extern "C" void bg_reset(int unlocked,int isTrial) {
 stage=0;selected=0;open=clamp(unlocked,1,nStages);trial=isTrial!=0;qualified=0;eventSeq=0;lastEvent=0;ticks=0;
 resetBoard();if(!trial)phase=Cover;
}
extern "C" void bg_command(int key) {
 if(key==Esc){if(phase==Play){returnPhase=phase;phase=Pause;}else if(phase==Pause)phase=returnPhase;return;}
 if(phase==Pause||phase==Time)return;
 if(phase==Cover){if(key==A||key==B)phase=Shelf;return;}
 if(phase==Shelf){
  if(key==Left||key==Up)selected=(selected+open-1)%open;
  if(key==Right||key==Down)selected=(selected+1)%open;
  if(key==A){stage=selected;resetBoard();}
  if(key==B)phase=Cover;
  return;
 }
 if(phase==Clear){
  if(trial)return;
  if(key==A){if(stage+1>=nStages)phase=Finish;else{++stage;selected=stage;resetBoard();}}
  if(key==B){selected=stage;phase=Shelf;}
  return;
 }
 if(phase==Finish||phase==Out){
  if(!trial&&key==B){selected=stage;phase=Shelf;}
  if(!trial&&key==A){if(phase==Out)resetBoard();else{selected=0;phase=Shelf;}}
  return;
 }
 if(phase!=Play||inFlight||remaining)return;
 if(key==Left)socket=(socket+2)%3;
 if(key==Right)socket=(socket+1)%3;
 if(key==Up||key==Down){active=firstUnlit(active,key==Down?1:-1);socket=1;}
 if(key==B){flip^=1;pulse(Flip);}
 if(key==A)releasePair();
}
extern "C" void bg_step(){
 if(phase!=Play)return;
 ++ticks;
 if(remaining){--remaining;return;}
 if(!inFlight)return;
 ++frame;
 const int left=row().left*units,right=row().right*units;
 if(lifeL==1){
  pL-=speed;
  if(at>left&&pL==left){lifeL=2;reachL=frame;}
  else if(pL<0)lifeL=0;
 }
 if(lifeR==1){
  pR+=speed;
  if(at<right&&pR==right){lifeR=2;reachR=frame;}
  else if(pR>11*units)lifeR=0;
 }
 if((lifeL!=1&&lifeR!=1)||frame>=maxTicks)resolve();
}
extern "C" int bg_read(int i){
 switch(i){
  case 0:return phase;case 1:return stage;case 2:return selected;case 3:return open;
  case 4:return active;case 5:return socket;case 6:return flip;case 7:return tries;case 8:return lit;
  case 9:return qualified;case 10:return eventSeq;case 11:return lastEvent;case 12:return flights;case 13:return mistakes;
  case 14:return ticks;case 15:return remaining;case 16:return inFlight;case 17:return pL;case 18:return pR;case 19:return lifeL;
  case 20:return lifeR;case 21:return frame;case 22:return board().count;case 23:return trial;case 24:return nStages;
  default:break;
 }
 if(i<30||i>=30+board().count*6)return -1;
 const Lane &v=board().lane[(i-30)/6];switch((i-30)%6){
  case 0:return v.left;case 1:return v.right;case 2:return v.s0;case 3:return v.s1;case 4:return v.s2;default:return v.flip;
 }
}
