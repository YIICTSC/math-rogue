export const mossMaps=[{"kana":"ひかりだまり","en":"Light Pool","rows":["##.m.E","S~1~2~","m#..3#"],"safe":[12,8,3,10,16,5],"start":6,"plan":[{"steps":[8],"at":12,"button":32},{"steps":[4,2,2],"at":8,"button":16},{"steps":[2,4],"at":3,"button":32},{"steps":[2,8],"at":10,"button":16},{"steps":[8],"at":16,"button":16},{"steps":[4,2,4],"at":5,"button":16}]},{"kana":"きりの みずみち","en":"Mist Channel","rows":["mS.###","~#1~mE","...~2."],"safe":[0,8,10,16,11],"start":1,"plan":[{"steps":[1],"at":0,"button":32},{"steps":[2,2,8],"at":8,"button":16},{"steps":[2,2],"at":10,"button":32},{"steps":[8],"at":16,"button":16},{"steps":[2,4],"at":11,"button":16}]},{"kana":"もりの したみず","en":"Underwood","rows":["E~2.m#","##~#1.","#m~~S."],"safe":[13,10,4,2,0],"start":16,"plan":[{"steps":[1,1,1],"at":13,"button":32},{"steps":[2,2,2,4],"at":10,"button":16},{"steps":[4],"at":4,"button":32},{"steps":[1,1],"at":2,"button":16},{"steps":[1,1],"at":0,"button":16}]},{"kana":"ひとしずく さか","en":"Dewdrop Ridge","rows":["##1~mS","..~~##","E3.m2."],"safe":[4,2,15,16,13,12],"start":5,"plan":[{"steps":[1],"at":4,"button":32},{"steps":[1,1],"at":2,"button":16},{"steps":[2,8,8],"at":15,"button":32},{"steps":[2],"at":16,"button":16},{"steps":[1,1,1],"at":13,"button":16},{"steps":[1],"at":12,"button":16}]},{"kana":"まがり そよかぜ","en":"Bending Zephyr","rows":["m~1~m#","S.#~2E",".3m..#"],"safe":[0,2,4,10,14,13,11],"start":6,"plan":[{"steps":[4],"at":0,"button":32},{"steps":[2,2],"at":2,"button":16},{"steps":[2,2],"at":4,"button":32},{"steps":[8],"at":10,"button":16},{"steps":[1,8,1],"at":14,"button":32},{"steps":[1],"at":13,"button":16},{"steps":[2,2,2,4,2],"at":11,"button":16}]},{"kana":"ゆうつゆ こみち","en":"Evening Dew","rows":[".2..mE","m~##~3","S.1~~."],"safe":[6,14,4,1,11,5],"start":12,"plan":[{"steps":[4],"at":6,"button":32},{"steps":[2,8,2],"at":14,"button":16},{"steps":[2,2,4,4],"at":4,"button":32},{"steps":[1,1,1],"at":1,"button":16},{"steps":[2,2,2,2,8],"at":11,"button":16},{"steps":[4],"at":5,"button":16}]},{"kana":"ほしごけ の いわ","en":"Starmoss Rock","rows":["E.3~m#","~#.~#1","2m~.mS"],"safe":[16,11,13,12,4,2,0],"start":17,"plan":[{"steps":[1],"at":16,"button":32},{"steps":[2,4],"at":11,"button":16},{"steps":[8,1,1,1,1],"at":13,"button":32},{"steps":[1],"at":12,"button":16},{"steps":[2,2,2,4,4,2],"at":4,"button":32},{"steps":[1,1],"at":2,"button":16},{"steps":[1,1],"at":0,"button":16}]},{"kana":"あけぼの の いずみ","en":"Dawn Spring","rows":["S.m1~#","##~#2m","E3m~~~"],"safe":[2,3,11,10,14,13,12],"start":0,"plan":[{"steps":[2,2],"at":2,"button":32},{"steps":[2],"at":3,"button":16},{"steps":[2,8,2],"at":11,"button":32},{"steps":[1],"at":10,"button":16},{"steps":[8,1,1],"at":14,"button":32},{"steps":[1],"at":13,"button":16},{"steps":[1],"at":12,"button":16}]},{"kana":"はじめの くぼみ","en":"First Hollow","rows":[".m.###","S~1~2E","###m##"],"safe":[1,8,10,11],"start":6,"plan":[{"steps":[2,4],"at":1,"button":32},{"steps":[2,8],"at":8,"button":16},{"steps":[2,2],"at":10,"button":16},{"steps":[2],"at":11,"button":16}]}];
export const mossFields=["phase","t","room","from","air","pending","vents","readings","stage","serial","event","flow","goal","points","left","age","wet","need","stamp","origin","loss"];
export const mossKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const mossReader='learning-rogue:mosslight-breath-survey:v1';
export const mossTrial=8;
export const wetTile=(x)=>x==='~'||/[123]/.test(x??'');
export const mossInit=(stage,host)=>{
 const map=mossMaps[stage], g=map.rows.join('');
 return {phase:0,t:0,room:map.start,from:map.start,air:20,pending:0,vents:0,readings:0,stage,serial:0,event:0,flow:0,goal:g.indexOf('E'),points:0,left:stage===8?(host?-1:360):1500,age:7,wet:0,need:g.includes('3')?7:3,stamp:0,origin:-1,loss:0};
};
export function mossAdvance(s,press=0){
 const ev=(event)=>{s.event=event;s.serial++;};
 if(s.phase)return 0;
 s.t++;
 if(s.left>0&&--s.left===0){s.phase=3;ev(7);return 3;}
 s.age=Math.min(7,s.age+1);
 const g=mossMaps[s.stage].rows.join('');
 const dir=press&15, dx=dir===1?-1:dir===2?1:0, dy=dir===4?-1:dir===8?1:0;
 if(s.pending&&s.t%3===0){
  s.pending-=2;const gain=Math.min(2,28-s.air);s.air+=gain;
  if(gain&&s.room!==s.origin&&s.flow<31)s.flow++;
 }
 if(dir&&(!dx&&!dy))ev(2);
 if(dx||dy){
  const x=s.room%6+dx,y=Math.floor(s.room/6)+dy,at=y*6+x;
  if(x<0||x>=6||y<0||y>=3||g[at]==='#')ev(2);
  else{s.from=s.room;s.room=at;s.age=0;s.wet=+wetTile(g[at]);s.air-=g[at]==='~'?5:s.wet?3:0;}
 }
 if(s.t%(s.wet?6:24)===0)s.air--;
 if(s.air<=0){s.air=0;s.phase=2;s.loss=1;ev(6);return 2;}
 if(dir)return 0;
 const tile=g[s.room];
 if(press&32){
  const bit=1<<s.room;
  if(tile==='m'&&!(s.vents&bit)){
   s.vents|=bit;s.pending=Math.min(30,s.pending+26);s.origin=s.room;ev(3);
  }else ev(2);
  return 0;
 }
 if(!(press&16))return 0;
 const slot='123'.indexOf(tile);
 if(slot>=0){
  const bit=1<<slot;
  if(s.readings&bit)ev(2);
  else if(s.air<8)ev(5);
  else{s.readings|=bit;s.stamp++;s.air-=5;ev(4);}
  return 0;
 }
 if(tile==='E'&&s.readings===s.need&&s.flow>=2){
  s.phase=1;s.points=220+45*s.stamp+3*s.air+s.flow;ev(8);return 1;
 }
 ev(tile==='E'?5:2);
 return 0;
}
