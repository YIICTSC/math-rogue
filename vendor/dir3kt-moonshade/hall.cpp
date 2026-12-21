// Original Learning Rogue gameplay, see public/arcade/moonshade-clearance-hall/SOURCE.txt.
struct Hall{const char* floor;int start,mark[3],limit;};
static const Hall halls[9]={
 {"...#...#...aa..bb...##..##...#...#..",9,{13,17,-1},20},
 {"..##..##....#..bb...aa...#...#...##.",17,{4,18,-1},25},
 {"..aa..##....#...#...##..bb...#...#..",1,{32,35,9},34},
 {"..##..bb...#...#.....#...#...aa..##.",35,{27,13,8},40},
 {"...#..##...aa..#....#....#...##..bb.",27,{0,5,26},40},
 {"..##..bb...#....#...aa..##....#..#..",26,{9,5,35},42},
 {"..#...##...aa...#....#..bb...##..#..",28,{0,31,8},42},
 {"..aa..##...#....#....#..#....##..bb.",8,{18,13,32},43},
 {"..##..##...aa..bb...##..##...##..##.",10,{13,17,-1},20}
};
static int phase,tick,pos,low,marks,required,arch,entry,passes,left,steps,stage,serial,event,score,repeat,dir,blocked,standNo,crawl,wrong;
static const Hall* map;
static int ceiling(int p){const char tile=map->floor[p];return tile=='a'?1:tile=='b'?2:0;}
static void emit(int n){event=n;++serial;}
static int count(int mask){return (mask&1)+((mask>>1)&1)+((mask>>2)&1);}
extern "C" void hall_begin(int area,int trial,int host){
 stage=trial?8:area>=0&&area<8?area:0;map=&halls[stage];pos=map->start;
 phase=tick=low=marks=arch=passes=steps=serial=event=score=repeat=dir=blocked=standNo=crawl=wrong=0;
 required=map->mark[2]<0?3:7;entry=-1;left=host?-1:trial?270:1800;
}
static bool done(){
 if(marks!=required||passes!=3)return false;
 score=115*count(marks)+(map->limit-steps)*3;phase=1;emit(8);return true;
}
static void move(int d){
 const int x=pos%9,y=pos/9;
 const int xx=x+(d==1?-1:d==2?1:0),yy=y+(d==4?-1:d==8?1:0);
 if(xx<0||xx>=9||yy<0||yy>=4){++blocked;emit(10);return;}
 const int to=yy*9+xx;
 if(map->floor[to]=='#'){++blocked;emit(10);return;}
 const int roof=ceiling(to);
 if(roof&&!low){++blocked;emit(5);return;}
 if(roof&&!arch)entry=x;
 if(!roof&&arch){
  if(entry>=0&&((x>entry&&xx>x)||(x<entry&&xx<x)))passes|=arch;
  entry=-1;
 }
 pos=to;arch=roof;++steps;if(low)++crawl;
 if(steps>=map->limit){phase=2;emit(9);return;}
 if(!done())emit(1);
}
extern "C" int hall_tick(int held,int edge){
 if(phase)return phase;
 ++tick;if(left>0&&--left==0){phase=3;return phase;}
 if(edge&32){
  if(low&&arch){++standNo;emit(4);}
  else{low=1-low;emit(low?2:3);}return phase;
 }
 if(edge&16){
  int slot=-1;for(int i=0;i<3;i++)if(map->mark[i]==pos){slot=i;break;}
  if(low||slot<0){++wrong;emit(6);return 0;}
  const int bit=1<<slot;if(marks&bit){emit(11);return 0;}
  marks|=bit;
  if(!done())emit(7);
  return phase;
 }
 const int mask=held&15;const int k=mask&&!(mask&(mask-1))?mask:0;
 if(!k){repeat=dir=0;return 0;}
 if((edge&k)||k!=dir||--repeat<=0){dir=k;repeat=6;move(k);}
 return phase;
}
extern "C" int hall_get(int p){
 switch(p){case 0:return phase;case 1:return tick;case 2:return pos;case 3:return low;case 4:return arch;
 case 5:return marks;case 6:return required;case 7:return passes;case 8:return left;case 9:return steps;
 case 10:return map->limit;case 11:return serial;case 12:return event;case 13:return score;case 14:return stage;
 case 15:return blocked;case 16:return standNo;case 17:return crawl;case 18:return wrong;case 19:return entry;
 case 20:return repeat;case 21:return dir;default:return -1;}
}
