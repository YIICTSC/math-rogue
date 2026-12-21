// Independently authored Kana Trail Tickets dossier; no Bananonsense source compiled.
namespace {
constexpr int W=8,H=4,N=W*H;
struct Search{int length;char grid[N+1];};
constexpr Search rooms[9][2]={
 {{3,"12525267342372377522123722421132"},{3,"12515615261621354612723475722313"}},
 {{4,"12364712175287215246283373865541"},{3,"12524143343215445661236773175536"}},
 {{4,"12368211468212348457252243173555"},{3,"12542174262372517265334653341654"}},
 {{4,"12163843442355133633241438436422"},{3,"12555754517334431643266277147123"}},
 {{4,"12365123733362885277433517235436"},{3,"12551364115316777261546173246441"}},
 {{4,"12364814518541271533763431121342"},{3,"12535141245735416637123736626513"}},
 {{4,"12312516771258884583115324447473"},{3,"12521353225312377725542566637612"}},
 {{3,"12533117771415321123354716221774"},{3,"12556161277657225122211332441422"}},
 {{3,"12552351551237431663663552262715"},{3,"12511443656263143553545454112135"}}
};
int x,y,index,room,ticks,axis,sent,ink,phase,score,event,serial,flash;
bool shortMode;
const Search& card(){return rooms[shortMode?8:room][index];}
int xMax(){return W-(axis?1:card().length);}
int yMax(){return H-(axis?card().length:1);}
bool match(){
 for(int j=0;j<card().length;j++){
  if(card().grid[(y+(axis?j:0))*W+x+(axis?0:j)]!='1'+j)return false;
 }
 return true;
}
void cue(int k){event=k;++serial;}
}
extern "C" {
void trail_begin(int r,int s,int host){
 room=r>=0&&r<8?r:0;shortMode=s!=0;ticks=shortMode?(host?-1:300):3000;
 x=y=index=axis=sent=phase=score=event=serial=flash=0;ink=3;
}
int trail_tick(int k){
 if(phase)return 0;
 if(ticks>0&&!--ticks){phase=3;cue(6);return -1;}
 if(flash){if(!--flash){++index;x=y=axis=0;}return 0;}
 if(k&32){axis^=1;if(x>xMax())x=xMax();if(y>yMax())y=yMax();cue(3);return 0;}
 if(k&1){if(x>0)--x;}
 else if(k&2){if(x<xMax())++x;}
 else if(k&4){if(y>0)--y;}
 else if(k&8){if(y<yMax())++y;}
 else if(k&16){
  if(!match()){if(!--ink){phase=2;cue(6);return -1;}cue(2);return 0;}
  ++sent;
  if(sent==2){phase=1;score=(shortMode?180:200+room*25)-(3-ink)*8;cue(5);return 1;}
  flash=12;cue(4);return 0;
 }
 return 0;
}
int trail_get(int n){
 switch(n){
  case 0:return phase;case 1:return room;case 2:return x;case 3:return y;case 4:return ticks;case 5:return sent;
  case 6:return event;case 7:return serial;case 8:return score;case 9:return axis;case 10:return index;case 11:return ink;
  case 12:return card().length;case 13:return flash;case 14:return shortMode;
  default:if(n>=16&&n<16+N)return card().grid[n-16]-'0';return 0;
 }
}
}
