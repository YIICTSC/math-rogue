// Original Learning Rogue Four Lights workshop. Author's MIT score slice only.
#include <stdint.h>
#define EX(n) extern "C" __attribute__((used,visibility("default"))) int n
constexpr int CARDS=24,DECK=8,FULL=9;
enum {PLAYER_C=0,PLAYER_P=1,GAME_MODE_ADVANCED=1,ABILITY_MAGIC=2,ABILITY_HUNT=3};
enum {Choose,Reveal,Clear,Lost};
enum {Silent,Committed,Win,Lose,Next,Failed};
struct CardInfo{int suit,power,ability;};
struct Draw{int n,goal,last,own[DECK],rival[DECK],fields[DECK];};
struct Score{int p,c,winner,tied;};
static constexpr CardInfo cards[CARDS]={
 {0,2,-1},
 {0,3,1},
 {0,4,-1},
 {0,5,2},
 {0,6,1},
 {0,7,-1},
 {1,2,1},
 {1,3,3},
 {1,4,-1},
 {1,5,1},
 {1,6,3},
 {1,7,-1},
 {2,2,-1},
 {2,3,1},
 {2,4,2},
 {2,5,3},
 {2,6,-1},
 {2,7,1},
 {3,2,2},
 {3,3,-1},
 {3,4,1},
 {3,5,1},
 {3,6,2},
 {3,7,-1},
};
static constexpr Draw plans[]={
 {4,3,0,{4,23,0,21},{17,8,15,18},{3,2,1,1}},
 {5,3,1,{6,16,14,1,4},{22,19,21,14,11},{2,2,3,0,1}},
 {5,3,0,{23,11,12,6,13},{13,12,3,14,16},{3,3,2,0,1}},
 {6,4,1,{4,0,21,18,22,6},{23,12,22,11,15,7},{1,3,2,0,2,1}},
 {6,4,0,{5,19,1,11,4,17},{14,21,17,23,3,7},{3,0,2,3,1,3}},
 {6,4,1,{17,0,9,6,1,11},{15,20,14,18,4,10},{0,3,1,0,2,1}},
 {7,5,0,{17,5,20,1,0,2,14},{9,3,23,12,7,22,1},{3,1,0,2,3,3,0}},
 {7,5,1,{23,18,0,1,9,13,10},{9,0,4,5,16,6,10},{3,3,1,0,2,2,1}},
 {7,5,0,{22,0,17,9,18,12,3},{13,12,3,23,2,4,16},{1,0,1,2,0,3,1}},
 {8,6,1,{7,4,11,14,13,22,16,12},{17,11,15,14,16,10,22,6},{0,0,3,2,3,1,1,1}},
};
static int phase,level,shortMode,round,rounds,goal,cursor,used,lastWin,myWins,oppWins,effect,note,revealTick,
 picks,lastSlot,ownShown,oppShown,fieldShown,ownAdjusted,oppAdjusted,roundWinner,tieWas,lastBefore,ties,tiesWon,points;
static bool info;
// Immutable rule tables do not need a runtime struct copy or a libc memcpy import.
static const Draw *plan;
static constexpr int SCALE=15;
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static Score compare(CardInfo pCard,CardInfo cCard,int current_suit,int prior,int game_mode){
 int last_winner=prior,PLAYER_P_score=0,PLAYER_C_score=0,round_winner[1]={0},round_count=1;
 #include "score-round.inc"
 return Score{pCard.power,cCard.power,round_winner[0],int(pCard.power==cCard.power)};
}
static bool open(int slot){return slot>=0&&slot<rounds&&!(used&(1<<slot));}
static void signal(int n){++effect;note=n;}
static void move(int d){
 for(int j=1;j<=rounds;++j){const int k=(cursor+d*j+rounds*2)%rounds;if(open(k)){cursor=k;break;}}
}
static void selectCard(){
 if(!open(cursor)||round>=rounds)return;
 const int own=plan->own[cursor],opp=plan->rival[round],field=plan->fields[round];
 const Score j=compare(cards[own],cards[opp],field,lastWin,GAME_MODE_ADVANCED);
 lastBefore=lastWin;ownShown=own;oppShown=opp;fieldShown=field;
 ownAdjusted=j.p;oppAdjusted=j.c;roundWinner=j.winner;tieWas=j.tied;
 if(j.winner){++myWins;if(j.tied)++tiesWon;}else ++oppWins;
 ties+=j.tied;lastWin=j.winner;used|=1<<cursor;lastSlot=cursor;++picks;
 phase=Reveal;revealTick=0;signal(Committed);
}
static void advance(){
 ++round;
 if(round==rounds){
  if(myWins>=goal){phase=Clear;points=myWins*100+25*tiesWon+(shortMode?0:level*15);signal(Win);}
  else {phase=Lost;signal(Failed);}
 }else{
  phase=Choose;move(1);signal(Next);
 }
}
EX(fr_begin)(int room,int tiny){
 shortMode=!!tiny;level=shortMode?0:max(0,min(FULL-1,room));plan=&plans[shortMode?0:level+1];
 phase=Choose;round=0;rounds=plan->n;goal=plan->goal;lastWin=plan->last;cursor=0;
 used=myWins=oppWins=effect=note=revealTick=picks=ownAdjusted=oppAdjusted=roundWinner=tieWas=ties=tiesWon=points=0;
 lastSlot=ownShown=oppShown=fieldShown=-1;lastBefore=lastWin;info=false;
 return phase;
}
EX(fr_command)(int cmd){
 if(phase==Reveal){if(cmd==5&&revealTick>=5)advance();return phase;}
 if(phase!=Choose)return phase;
 if(cmd==1)move(-1);else if(cmd==2)move(1);
 else if(cmd==3||cmd==4||cmd==6)info=!info;
 else if(cmd==5)selectCard();
 return phase;
}
EX(fr_tick)(){
 if(phase==Reveal&&++revealTick>=SCALE)advance();
 return phase;
}
EX(fr_get)(int i){
 switch(i){
 case 0:return phase;case 1:return round;case 2:return rounds;case 3:return goal;case 4:return cursor;case 5:return used;
 case 6:return lastWin;case 7:return myWins;case 8:return oppWins;case 9:return picks;case 10:return effect;case 11:return note;
 case 12:return revealTick;case 13:return lastSlot;case 14:return ownShown;case 15:return oppShown;case 16:return fieldShown;
 case 17:return ownAdjusted;case 18:return oppAdjusted;case 19:return roundWinner;case 20:return tieWas;case 21:return lastBefore;
 case 22:return ties;case 23:return tiesWon;case 24:return shortMode;case 25:return level;case 26:return info;case 27:return points;
 }
 return 0;
}
EX(fr_hand)(int i,int k){
 if(i<0||i>=rounds)return -1;
 switch(k){case 0:return plan->own[i];case 1:return plan->rival[i];case 2:return plan->fields[i];}
 return -1;
}
EX(fr_card)(int i,int k){
 if(i<0||i>=CARDS)return -1;
 const CardInfo c=cards[i];
 switch(k){case 0:return c.suit;case 1:return c.power;case 2:return c.ability;}
 return -1;
}
EX(fr_preview)(int slot,int i){
 if(!open(slot)||round>=rounds)return -1;
 const Score r=compare(cards[plan->own[slot]],cards[plan->rival[round]],plan->fields[round],lastWin,GAME_MODE_ADVANCED);
 switch(i){case 0:return r.p;case 1:return r.c;case 2:return r.winner;case 3:return r.tied;}
 return -1;
}
EX(fr_eval)(int a,int b,int field,int previous,int variant){
 if(a<0||a>=CARDS||b<0||b>=CARDS||field<0||field>=4)return -1;
 const Score p=compare(cards[a],cards[b],field,!!previous,!!variant);
 return p.p | (p.c<<4) | (p.winner<<8) | (p.tied<<9);
}
