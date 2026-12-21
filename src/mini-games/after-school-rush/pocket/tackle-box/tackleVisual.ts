import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {TacklePhase as P,type TacklePalette,type TackleScreen} from './tackleCore';
const glyph:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],
 '4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],
 '8':[7,5,7,5,7],'9':[7,5,7,1,7],'/':[1,1,2,4,4],':':[0,2,0,2,0],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[6,5,6,4,4],Q:[7,5,5,7,1],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],
 Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};
const extra:Readonly<Record<string,readonly string[]>>={
 き:['0010000','1111100','0010000','1111110','0001000','0100000','0011100'],
 と:['0100000','0100100','0011000','0100000','1000000','1000001','0111110'],
 ろ:['0111100','0001000','0010000','0111100','0000010','0000010','0011100'],
 け:['1000100','1000100','1011111','1000100','1000100','1000100','0001000'],
 に:['0100000','0101110','0100000','0100000','0100000','1001000','0000110'],
 ね:['0100000','1110000','0101100','0110010','1100010','0101010','0101101'],
 ひ:['0110001','0010010','0100010','0100010','1000010','1000010','0111100'],
 え:['0011000','0000000','0111110','0001100','0010100','0100100','1000011'],
 ぬ:['0100100','0100100','0011110','0101101','1001001','1010101','0101011'],
 れ:['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 ら:['0011100','0000010','0100000','0111100','0100010','0000010','0011100'],
 が:['0010101','0010000','1111001','0010100','0100100','0100100','1001000'],
 ゆ:['0101000','0110110','1101001','1101001','0101110','0001000','0010000'],
 ば:['0101010','0100000','0111110','0100100','0100100','0101110','0110101'],
 だ:['0010101','1111000','0010010','0100100','0100000','1010001','1001110'],
 ず:['0001010','1111101','0001000','0011100','0010100','0001000','0110000'],
 フ:['1111110','0000010','0000010','0000100','0001000','0010000','1100000'],
 ッ:['0000000','0000000','0101001','0101001','0000010','0000100','0011000'],
};
export const harborNames=[
 ['つきの みなと','MOONWAKE PIER'],['ゆきの いりえ','FROST COVE'],['ひかりの うみ','SUNGLASS SEA'],
 ['しおの せと','TIDE PASS'],['よるの みお','NIGHT CHANNEL'],
] as const;
export const fishNames=[
 ['つきなみ','MOON SPRAT'],['ひかりこい','LAMP CARP'],['さざなみ','RIPPLEFIN'],
 ['ゆきさかな','SNOW PERCH'],['きらこい','GLASS CARP'],['しろいし','WHITEFIN'],
 ['あかいせ','EMBER DART'],['うみのほし','STAR SKATE'],['きんのうろこ','GOLD SCALE'],
 ['あおいせ','BLUE DART'],['しおはね','SALT SKIP'],['ねむりさかな','DUSK PERCH'],
 ['まよいこい','DRIFT CARP'],['ほしのしっぽ','STAR TAIL'],['つきのさかな','MOON FIN'],
] as const;
const labels={
 title:['タックルボックス','TACKLE BOX'],start:['はじめる','START'],select:['えらぶ','SELECT'],hold:['おしたまま','HOLD'],
 release:['はなす','RELEASE'],wait:['うきをまつ','WATCH FLOAT'],reel:['れんだ','TAP TO REEL'],
 hit:['きた','BITE'],catch:['つれた','CAUGHT'],lost:['にげた','GOT AWAY'],catalog:['さかなのほん','CATCH LOG'],
 no:['まだいない','NOT LOGGED'],time:['じかんぎれ','TIME UP'],study:['おためし','TRIAL'],return:['もどる','BACK'],
 complete:['みんな つれた','LOG COMPLETE'],new:['つぎの みなと','NEW PIER'],
} as const;
const more:Readonly<Record<string,readonly string[]>>={
 ざ:['0010101','1111110','0010000','0001000','0100000','0100000','0011100'],
 ボ:['0000101','0010000','1111111','0010000','1010101','1010101','0010000'],
 は:['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 ぶ:['0010101','0000000','0011000','0000100','0101010','1001001','0010000'],
 か:['0010010','0010001','1111001','0010100','0100100','0100100','1001000'],
 ぎ:['0010101','1111100','0001000','1111100','0000100','0100000','0011000'],
 げ:['1010101','1010100','1011110','1010100','1010100','1000100','0001000'],
 っ:['0000000','0000000','0000000','0011100','0100010','0000010','0011100'],
 ぽ:['0100001','0100110','0111110','0100100','0100100','0101110','0110101'],
};
const dialect:Readonly<Record<string,readonly string[]>>={
 む:['0010010','1111001','0010000','0110000','1010000','0110001','0011110'],
 を:['0010000','1111100','0100000','0111010','1001100','0010100','0001110'],
};
const known=(x:string)=>hasLcdKana(x)||x in extra||x in more||x in dialect;
export const tackleKanaComplete=()=>[...Object.values(labels),...harborNames,...fishNames].every(([ja])=>[...ja].every(known));
const themes={
 original:[['#10171e','#374a50','#82a399','#edf3ca'],['#182028','#394c56','#9daeb3','#e6efe0'],['#1f2029','#474849','#a49b89','#fff4cb'],['#121d22','#39504b','#83a98d','#e9f5d9'],['#151827','#4c485f','#9b9baa','#eff2c6']],
 pocket:[['#17253a','#37637e','#76bab5','#ffe49f'],['#1b263d','#4c6995','#9bc6e8','#f5f6da'],['#311f32','#745063','#ea9687','#ffe9ac'],['#102836','#267072','#79c697','#f6eba6'],['#201735','#57466c','#bf9ac9','#ffdf9c']],
};
type C=CanvasRenderingContext2D;
export function renderTackle(c:C,s:TackleScreen,palette:TacklePalette,kana:boolean,frame:number,untimedTrial=false){
 const [dark,lake,foam,ink]=themes[palette][s.water];
 const f=(x:number,y:number,w:number,h:number,k=ink)=>{c.fillStyle=k;c.fillRect(x,y,w,h);};
 const rect=(x:number,y:number,w:number,h:number,k=foam)=>{f(x,y,w,1,k);f(x,y+h-1,w,1,k);f(x,y,1,h,k);f(x+w-1,y,1,h,k);};
 const ascii=(str:string,x:number,y:number,k=ink)=>{[...str].forEach((ch,n)=>(glyph[ch]??[]).forEach((row,j)=>{
  for(let i=0;i<3;i++)if(row&(4>>i))f(x+n*4+i,y+j,1,1,k);}));
 };
 const row=(pair:readonly [string,string],x:number,y:number,k=ink)=>{
  if(!kana){ascii(pair[1],x,y+1,k);return;}
  [...pair[0]].forEach((ch,n)=>{
   const cx=x+n*8,special=extra[ch]??more[ch]??dialect[ch];
   if(!special){drawLcdKana(c,ch,cx,y,k);return;}
   special.forEach((line,j)=>[...line].forEach((v,i)=>{if(v==='1')f(cx+i,y+j,1,1,k);}));
  });
 };
 const middle=(pair:readonly [string,string],y:number,k=ink)=>row(pair,(128-(kana?pair[0].length*8:pair[1].length*4))>>1,y,k);
 const line=(x1:number,y1:number,x2:number,y2:number,k=foam)=>{
  const dx=Math.abs(x2-x1),dy=-Math.abs(y2-y1),sx=x1<x2?1:-1,sy=y1<y2?1:-1;
  let e=dx+dy;for(;;){f(x1,y1,1,1,k);if(x1===x2&&y1===y2)break;const v=2*e;
   if(v>=dy){e+=dy;x1+=sx;}if(v<=dx){e+=dx;y1+=sy;}}
 };
 const animal=(x:number,y:number,n:number,k=ink)=>{
  const w=16+(n%3)*4,h=7+(n%4);
  f(x+5,y,w-6,h,k);f(x+2,y+2,4,h-4,k);f(x+w-1,y+2,3,h-4,k);
  f(x,y-2,2,4,k);f(x,y+h-2,2,4,k);f(x+4,y+Math.floor(h/2),3,2,k);
  f(x+w-6,y+2,2,2,dark);f(x+9,y+h-2,6,1,lake);
  if(n%3===0)f(x+9,y-2,5,2,foam);else if(n%3===1)f(x+12,y+4,2,h-2,foam);else f(x+9,y+h,4,2,foam);
 };
 const sparks=(x:number,y:number,k=ink)=>{f(x-2,y,5,1,k);f(x,y-2,1,5,k);};
 const sun=(x:number,y:number)=>{
  f(x+2,y,8,1);f(x+1,y+1,10,2);f(x,y+3,12,6);f(x+2,y+9,8,2);f(x+3,y+2,2,2,foam);
 };
 const landscape=()=>{
  f(0,13,128,51,lake);f(0,13,128,1,foam);
  for(let i=0;i<15;i++){
   const x=(i*29+s.water*7+(frame%4)+13) % 120,y=16+((i*11+s.water*3) % 42);f(x,y,3+i%4,1,i%3===1?foam:dark);
  }
  f(0,24,35,23,dark);f(0,25,35,1,foam);f(0,30,36,2,foam);f(4,45,3,9,dark);f(25,44,3,10,dark);
  f(5,23,4,6,foam);f(7,19,1,4);f(12,25,18,1);
  f(22,16,5,5,ink);f(21,15,7,1,ink);f(23,20,3,6,ink);f(22,25,1,5);f(26,25,1,5);
  f(26,21,3,1,ink);line(29,21,38,13,ink);
  if(s.water===0){f(109,15,3,14,dark);f(106,13,9,3,dark);sparks(110,16);}
  else if(s.water===1){for(const x of [96,106,118]){f(x,13,3,2);f(x,19,1,4,foam);}}
  else if(s.water===2){sun(106,15);}
  else if(s.water===3){for(const x of [96,103,112]){f(x,13,2,13,dark);f(x-2,17,5,1,foam);}}
  else{sparks(105,16);sparks(116,22,foam);}
 };
 f(0,0,128,64,dark);
 if(s.phase===P.Title){ 
  f(0,34,128,29,lake);sun(93,23);f(0,34,128,1,foam);
  for(let i=0;i<8;i++)f((i*21+frame)%115,39+i*2,9+i,1,i%2?foam:dark);
  animal(20,42,2);sparks(78,39);rect(2,2,124,60,foam);
  middle(labels.title,7);middle(harborNames[0],18,foam);ascii('A',14,51);row(labels.start,21,50);return;
 }
 if(s.phase===P.Journal){
  rect(2,2,124,60);middle(labels.catalog,5);
  ascii(String(s.journal+1)+'/15',49,15,foam);
  const seen=!!(s.mask&(1<<s.journal));
  if(seen){animal(52,28,s.journal);middle(fishNames[s.journal],43);}
  else {rect(57,25,14,11,lake);middle(labels.no,43,foam);}
  if(s.mask===32767)middle(labels.complete,53,foam);else {ascii('B',13,54);row(labels.return,21,53,foam);}
  return;
 }
 landscape();
 row(s.trial?labels.study:harborNames[s.water],3,3);
 if(!s.trial)ascii(String(s.water+1)+'/5',106,4,foam);
 if(s.phase===P.Dock){
  f(0,49,128,15,dark);ascii('A',4,54);row(labels.hold,11,53);
  if(!s.trial){ascii('B',65,54);row(labels.catalog,73,53);}
  if(s.trial&&!untimedTrial)ascii(String(Math.max(0,22-Math.floor(s.time/60))),113,54,foam);
 }else if(s.phase===P.Aim||s.phase===P.Cast){
  const x=33+s.depth*15,y=28+s.lane*7+Math.floor(s.depth/2);
  if(s.phase===P.Aim){line(38,13,x,y,lake);sparks(x,y);}
  else {line(38,13,x,y,foam);f(x-1,y+(frame%2),3,5,ink);f(x-1,y+2,3,1,dark);}
  f(0,49,128,15,dark);middle(s.phase===P.Aim?labels.release:labels.wait,53,s.phase===P.Aim?ink:foam);
 }else if(s.phase===P.Reel){
  const x=58+(frame%5)*6,y=33+(frame%2)*4;
  line(38,13,x+12,y+2,foam);animal(x,y,s.fish,ink);sparks(x-4,y-2,foam);
  f(0,46,128,18,dark);ascii('A',3,49);row(labels.reel,11,48);
  if(s.reel<40)row(labels.hit,103,48,foam);
  rect(1,57,126,6,foam);if(s.meter>0)f(2,58,Math.min(124,s.meter),4,ink);
 }else{
  rect(11,18,106,31,ink);f(12,19,104,29,dark);
  if(s.phase===P.Caught){
   row(labels.catch,17,21);animal(75,24,s.fish);row(fishNames[s.fish],16,39,foam);
   ascii(String(s.length)+'CM',91,41,foam);
  }else middle(s.phase===P.Timeout?labels.time:labels.lost,30);
  f(0,50,128,14,dark);
  if(!s.trial){
   ascii('A',4,54);row(labels.return,11,53,foam);
   ascii('B',64,54);row(labels.catalog,72,53,foam);
  }
 }
}
