#include "trick-rules.h"
extern "C" {
#define GW __attribute__((visibility("default")))
enum { PLAYER, RIVAL };
enum { CHOOSE, REVEAL, WON, LOST };
enum { CARD = 1, DRAFT, GOOD, BAD, INVALID };
constexpr int tables = 5;
constexpr unsigned editions[tables] = {0x43191a9u, 0x77ced2bu, 0x2652aa1u, 0x14e25a7u, 0xbd9db91u};
struct Hand { int cards[13], count; };
struct Duel {
  Hand hands[2];
  int stock[26], draw, drawLimit, trump, lead, rivalLead, cursor;
  int trick, draftTricks, scoringTricks, playerScore, rivalScore, qualified, committed;
  int phase, table, brief, chosen, other, winner, prize, gained[2];
  int event, note;
} d;

static int minv(int a, int b) { return a < b ? a : b; }
static int maxv(int a, int b) { return a > b ? a : b; }
static unsigned shuffleBits(unsigned& s) { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; }
static void insert(Hand& h, int card) {
  if (h.count >= 13) return;
  int i = h.count++;
  while (i && h.cards[i-1] > card) { h.cards[i] = h.cards[i-1]; --i; }
  h.cards[i] = card;
}
static int remove(Hand& h, int index) {
  int x = h.cards[index];
  --h.count; for (int i=index;i<h.count;++i) h.cards[i] = h.cards[i+1];
  return x;
}
static int quality(int card) {
 return whist_rules::rank(card) + (whist_rules::suit(card) == d.trump ? 5 : 0);
}
static bool drafting() { return d.trick < d.draftTricks; }
static bool mayPlay(int side, int selection, int already) {
  return whist_rules::legal(d.hands[side].cards,d.hands[side].count,selection,already);
}
static int rivalPick(int already) {
  const Hand& h = d.hands[RIVAL];
  int chosen=-1, best=-1000;
  // Independent CPU. No inspection of the player's remaining hand or hidden draw.
  const bool preferWin = !drafting() || quality(d.stock[d.draw]) >= 10;
  for(int i=0;i<h.count;++i) if(mayPlay(RIVAL,i,already)) {
    const int c=h.cards[i], v=quality(c);
    int score;
    if(already<0) {
      const int height=whist_rules::rank(c);
      score=preferWin ? v*4+(height>=12?8:0) : -v*4;
    } else {
      const bool wins=whist_rules::winning_side(already,c,d.trump)==1;
      score=(wins==preferWin?100:0)-v;
    }
    if (score>best) {best=score; chosen=i;}
  }
  return chosen;
}
static void prepare() {
  d.cursor=minv(d.cursor,maxv(0,d.hands[PLAYER].count-1));
  d.rivalLead=d.lead==RIVAL ? d.hands[RIVAL].cards[rivalPick(-1)] : -1;
}
static void cue(int n) { d.note=n; ++d.event; }
GW void gw_begin(int table, int brief) {
  // All fields reset explicitly; no libc imports.
  d.hands[0].count=d.hands[1].count=0;
  d.draw=d.trick=d.cursor=d.playerScore=d.rivalScore=d.qualified=d.committed=d.event=d.note=0;
  d.phase=CHOOSE;d.table=maxv(0,minv(tables-1,table));d.brief=brief?1:0;
  d.chosen=d.other=d.winner=d.prize=d.gained[0]=d.gained[1]=-1;
  if(d.brief) {
    // First two decisions draft visible cards; last three actually score.
    // Each teaching card is unique. Trump is the first face-up seed/leaf.
    const int mine[3]={4,10,17}, them[3]={2,9,28}, stock[4]={12,38,19,39};
    for(int i=0;i<3;++i) { insert(d.hands[PLAYER],mine[i]); insert(d.hands[RIVAL],them[i]); }
    for(int i=0;i<4;++i) d.stock[i]=stock[i];
    d.draftTricks=2;d.scoringTricks=3;d.drawLimit=4;d.lead=PLAYER;
  } else {
    int deck[52];for(int i=0;i<52;++i)deck[i]=i;
    unsigned seed=editions[d.table];
    for(int i=51;i>0;--i){int j=shuffleBits(seed)%(i+1);const int a=deck[i];deck[i]=deck[j];deck[j]=a;}
    for(int i=0;i<13;++i){insert(d.hands[PLAYER],deck[2*i]);insert(d.hands[RIVAL],deck[2*i+1]);}
    for(int i=0;i<26;++i)d.stock[i]=deck[26+i];
    d.drawLimit=26;d.draftTricks=13;d.scoringTricks=13;d.lead=d.table%2;
  }
  d.trump=whist_rules::suit(d.stock[0]);prepare();
}
GW void gw_move(int amount) {
  if(d.phase!=CHOOSE) return;
  const int count=d.hands[PLAYER].count;
  if(!count)return;
  if(amount<0)d.cursor=amount<-1?maxv(0,d.cursor-4):(d.cursor+count-1)%count;
  else if(amount>0)d.cursor=amount>1?minv(count-1,d.cursor+4):(d.cursor+1)%count;
}
GW void gw_commit() {
  if(d.phase!=CHOOSE) return;
  if(!mayPlay(PLAYER,d.cursor,d.rivalLead)){cue(INVALID);return;}
  d.chosen=remove(d.hands[PLAYER],d.cursor);
  if(d.lead==PLAYER) d.other=remove(d.hands[RIVAL],rivalPick(d.chosen));
  else {
    int i=0; while(i<d.hands[RIVAL].count && d.hands[RIVAL].cards[i]!=d.rivalLead)++i;
    d.other=remove(d.hands[RIVAL],i);
  }
  const int first=d.lead==PLAYER?d.chosen:d.other, second=d.lead==PLAYER?d.other:d.chosen;
  d.winner=whist_rules::winning_side(first,second,d.trump)==0?d.lead:1-d.lead;
  d.gained[0]=d.gained[1]=-1;d.prize=-1;
  if(drafting()){
    d.prize=d.stock[d.draw]; d.gained[d.winner]=d.stock[d.draw++];d.gained[1-d.winner]=d.stock[d.draw++];
    for(int side=0;side<2;++side)insert(d.hands[side],d.gained[side]);
  } else {
    if(d.winner==PLAYER)++d.playerScore;else ++d.rivalScore;
    d.qualified=1;
  }
  ++d.committed; d.phase=REVEAL; cue(d.gained[PLAYER]>=0?DRAFT:(d.winner==PLAYER?GOOD:BAD));
}
GW void gw_next() {
  if(d.phase!=REVEAL) return;
  if(++d.trick>=d.draftTricks+d.scoringTricks){ d.phase=d.playerScore>d.rivalScore?WON:LOST; return; }
  d.phase=CHOOSE; d.lead=d.winner; prepare();
}
GW int gw_card(int side, int i) {
  if(side<0 || side>1 || i<0 || i>=d.hands[side].count)return -1;
  return d.hands[side].cards[i];
}
GW int gw_valid(int selection) { return d.phase==CHOOSE && mayPlay(PLAYER,selection,d.rivalLead); }
GW int gw_duel(int lead, int reply, int trump) {
 if(lead<0||lead>=52||reply<0||reply>=52||trump<0||trump>3) return -1;
 return whist_rules::winning_side(lead, reply, trump);
}
GW int gw_get(int field) {
 switch(field){
 case 0:return d.phase; case 1:return d.trick;case 2:return d.draftTricks;case 3:return d.scoringTricks;
 case 4:return d.trump;case 5:return d.lead;case 6:return d.rivalLead;case 7:return d.cursor;
 case 8:return d.hands[0].count;case 9:return d.hands[1].count;case 10:return d.drawLimit-d.draw;
 case 11:return d.draw<d.drawLimit?d.stock[d.draw]:-1;case 12:return d.playerScore;case 13:return d.rivalScore;
 case 14:return d.qualified;case 15:return d.committed;case 16:return d.chosen;case 17:return d.other;
 case 18:return d.winner;case 19:return d.prize;case 20:return d.gained[0];case 21:return d.event;
 case 22:return d.note;case 23:return d.table;case 24:return d.brief;
 }
 return -1;
}
}
