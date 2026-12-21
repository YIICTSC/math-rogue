// Original Learning Rogue rules and levels. Limited adaptation of Brian Smith's MIT
// Forest Trader inventory bound and job destination/item predicate. See SOURCE/COPYING.
enum {W=12,H=5,ROOMS=8,SHORT_LIMIT=750};
struct Room {const char* name; int capacity,budget;const char* cells;};
static constexpr Room rooms[]={
#include "rooms.inc"
};
static int untimed;
static int level,trial,pos,cargo,done,goal,steps,moved,tick,phase,prev,hold,repeats,event,note,pickups,denied,blocks,score,returned;
static int bitcount(int n){return (n&1)+((n>>1)&1)+((n>>2)&1);}
static const Room& room(){return rooms[trial?0:level+1];}
static void emit(int n){event++;note=n;}
static int kind(char tile,char first){return tile>=first && tile<first+3 ? tile-first : -1;}
static void act(bool back){
 const char cell=room().cells[pos];const int pickup=kind(cell,'A'),target=kind(cell,'a');
 if(back && pickup>=0 && (cargo&(1<<pickup))){cargo^=1<<pickup;++returned;emit(5);return;}
 // Capacity model adapted narrowly from author sketch L433 and inventory L438/L442.
 if(!back && pickup>=0 && ((cargo|done)&(1<<pickup))==0 && bitcount(cargo)<room().capacity){cargo|=1<<pickup;++pickups;emit(1);return;}
 // Author's destination plus item identity test (L412); no author payout formula.
 if(!back && target>=0 && (cargo&(1<<target)) && !(done&(1<<target))){
   cargo^=1<<target;done|=1<<target;score+=30+steps/4;
   if(done==goal){phase=1;score+=25+steps;emit(3);}else emit(2);
   return;
 }
 ++denied;emit(4);
}
extern "C" {
int ll_start(int stage,int shortRun){
 trial=(shortRun!=0);untimed=shortRun==2;level=stage<0?0:stage>=ROOMS?ROOMS-1:stage;
 pos=0;goal=0;for(int i=0;i<W*H;++i){const char t=room().cells[i];if(t=='@')pos=i;int k=kind(t,'a');if(k>=0)goal|=1<<k;}
 steps=room().budget;cargo=done=moved=tick=phase=prev=hold=repeats=event=note=pickups=denied=blocks=score=returned=0;return 0;
}
int ll_cancel(){prev=hold=repeats=0;return phase;}
int ll_tick(int input){
 if(phase)return phase;
 ++tick;
 if(trial && !untimed && tick>=SHORT_LIMIT){phase=3;emit(6);return phase;}
 const int fresh=input&~prev;prev=input;
 if(fresh&16){act(false);return phase;} if(fresh&32){act(true);return phase;}
 const int dir=input&15;
 if(dir==0 || (dir&(dir-1))){hold=repeats=0;return phase;}
 if(dir==hold && repeats>0){--repeats;return phase;}
 repeats=dir==hold?3:6;hold=dir;
 const int x=pos%W,y=pos/W, nx=x+(dir==1?-1:dir==2?1:0),ny=y+(dir==4?-1:dir==8?1:0);
 if(nx<0||ny<0||nx>=W||ny>=H || room().cells[ny*W+nx]=='#'){++blocks;return phase;}
 if(!steps){phase=2;emit(6);return phase;}
 --steps;++moved;pos=ny*W+nx;return phase;
}
int ll_get(int k){
 switch(k){case 0:return phase;case 1:return tick;case 2:return pos%W;case 3:return pos/W;
 case 4:return cargo;case 5:return done;case 6:return goal;case 7:return steps;case 8:return room().capacity;
 case 9:return moved;case 10:return pickups;case 11:return denied;case 12:return blocks;case 13:return score;
 case 14:return event;case 15:return note;case 16:return trial;case 17:return trial&&!untimed?SHORT_LIMIT:0;case 18:return returned;
 case 19:return room().cells[pos];default:return 0;}
}
int ll_cell(int i){return i>=0&&i<W*H?room().cells[i]:0;}
}
