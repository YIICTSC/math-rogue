import {StellarPhase,type StellarFrame,type StellarInk,type StellarMob} from './stellarCore';
type Scene='cover'|'dock'|'flight'|'ending';
type Theme=readonly [bg:string,deep:string,mid:string,ink:string,spark:string];
const colors:readonly Theme[]=[
 ['#12162b','#30345b','#727abc','#fbf3cf','#7fe0e0'],
 ['#0b2230','#224465','#61a3c5','#e7f4ee','#9be3d0'],
 ['#25172b','#5c3868','#c56b98','#fff0d2','#ffc48e'],
 ['#12202c','#385468','#bf9b68','#fff3c2','#8cdbcf'],
];
const mono:Theme=['#131a26','#3c4555','#8f9eb0','#fff5d8','#dadbdc'];
const glyph:Record<string,string>={
 'ほ':'10010/11111/01110/11010/10011','し':'10000/10000/10000/10001/01110','の':'01110/10101/10101/11001/00010',
 'こ':'01110/00000/00000/10000/01111','う':'00110/00000/01110/10001/00110','ろ':'01110/01000/01110/00001/01110',
 'じ':'10001/10010/10000/10001/01110','か':'01001/11101/01010/10010/10100','ん':'01000/01000/11100/10101/10010',
 'て':'11111/00010/00100/00100/00011','い':'10001/10001/10001/10100/01000','き':'01110/11111/00100/10000/01110',
 'ゅ':'00000/10100/11111/10101/00010','ょ':'00000/00111/00100/01100/00111','や':'01010/11111/01001/01000/00100',
 'す':'00100/11111/00100/01100/00100','み':'01110/00010/11111/10101/10010','ク':'00100/01111/10001/00010/01100',
 'リ':'10001/10001/01010/00010/00100','ア':'11111/00001/00110/00100/01000','っ':'00000/00000/01110/00001/00110',
 'ぱ':'11001/01010/10011/10010/10100','つ':'00000/11110/00001/00010/00100','ぎ':'00101/11110/01110/00010/01100',
 'ぜ':'01011/11110/01010/01000/01111','ぶ':'01101/00010/10101/00100/10001','え':'01110/00000/11110/00100/01011',
 'ら':'01110/10000/11110/00001/01110','と':'00001/01010/10100/10000/01111','ぷ':'01001/00110/11100/01000/10000'
};
const words=[
 ['ほしの こうろ','STAR ROUTE'],['じかん ていし','TIME STOP'],['きゅうじょ','RESCUE'],['やすみ','PAUSE'],
 ['クリア','CLEAR'],['しっぱい','ROUTE LOST'],['つぎ','NEXT'],['ぜんぶ クリア','ALL CLEAR'],['こうろを えらぶ','SELECT ROUTE']
] as const;
glyph['を']='01000/11111/01100/00110/01111';
export function stellarKanaComplete(){return words.every(([s])=>[...s].every(ch=>ch===' '||ch in glyph));}
const ship=[
 '.......#........',
 '.....+###.......',
 '...+###@##+.....',
 '.+#++++@#####+..',
 '###############+',
 '.+##++++####+...',
 '....++#+.+#.....',
 '.....+..........',
];
const shapes=[
 ['..+..','.###.','##@##','.###.','..+..'],
 ['.+..+...','..#+....','#####+..','.#+###+.','.+#.#...'],
 ['...##...','..#++#..','.#+@@+#.','...##...','.#.##.#.','...##...'],
 ['......+......','...+++#+.....','..++#####++..','.+####@####+.','+#@###+###@#+','.+###+++###+.','..##++#++##..','..+..###..+..','.....+++.....'],
];
export function drawStellar(c:CanvasRenderingContext2D,page:Scene,s:StellarFrame|undefined,selected:number,unlocked:number,mode:StellarInk,jp:boolean){
 const sector=s?.sector??selected, w=s?.world??0,t=s?.ticks??0;
 const theme=mode==='pocket'?colors[sector]:mono, [bg,deep,mid,ink,spark]=theme;
 const f=(p:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=p;c.fillRect(x|0,y|0,w,h);};
 const line=(color:string,x:number,y:number,a:number,b:number)=>{
  c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(x+.5,y+.5);c.lineTo(a+.5,b+.5);c.stroke();
 };
 const lineBox=(p:string,x:number,y:number,w:number,h:number)=>{f(p,x,y,w,1);f(p,x,y+h-1,w,1);f(p,x,y,1,h);f(p,x+w-1,y,1,h);};
 const sprite=(data:readonly string[],x:number,y:number,light=ink,secondary=mid,accent=spark)=>{
  data.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='.')f(v==='#'?light:v==='+'?secondary:accent,x+i,y+j);}));
 };
 const text=(label:string,x:number,y:number,color=ink)=>{
  if([...label].every(ch=>ch===' '||ch in glyph)){
   const n=[...label].reduce((t,ch)=>t+(ch===' '?4:6),-1);let a=(x-n/2)|0;
   for(const ch of label){if(ch===' '){a+=4;continue;}glyph[ch].split('/').forEach((row,j)=>[...row].forEach((b,i)=>{if(b==='1')f(color,a+i,y+j);}));a+=6;}
  }else{c.fillStyle=color;c.font='bold 7px monospace';c.textAlign='center';c.textBaseline='top';c.fillText(label,x,y);}
 };
 const tag=(i:number,x:number,y:number, color=ink)=>text(words[i][jp?0:1],x,y,color);
 f(bg,0,0,128,64);
 for(let i=0;i<42;i++){
  const x=((1280000+((i*49+i*i*3)%128)-Math.floor(w/((i%3)+2)))%128);
  const y=9+(i*17+i*i*3)%55;
  f(i%7===0?mid:deep,x,y,i%8===0?2:1,1);
 }
 // Terrain here is descriptive parallax. It never reuses game maps or hides hit markers.
 const skyline=(offset:number,y:number)=>{
  for(let i=0;i<11;i++){
   const x=(128*300+i*15-offset)%150-11, xi=(i*13+7)%12;
   if(sector===0){line(deep,x,y,x+9,y-xi);line(deep,x+9,y-xi,x+16,y-2);}
   if(sector===1){f(deep,x,y-xi,1,xi+3);f(deep,x+1,y-xi+4,4,1);f(deep,x+7,y-3,2,4);}
   if(sector===2){line(deep,x,y-xi,x+9,y-xi-5);line(deep,x+9,y-xi-5,x+15,y-xi-1);}
   if(sector===3){f(deep,x,y-xi-1,7,xi+2);if(i%2)f(mid,x+4,y-6,1,2);}
  }
 };
 skyline(Math.floor(w/3),61);
 if(page!=='flight'){
  if(page==='cover'){
   c.fillStyle=deep;c.beginPath();c.ellipse(65,36,55,18,-.17,0,Math.PI*2);c.fill();
   c.strokeStyle=mid;c.beginPath();c.ellipse(65,36,55,18,-.17,0,Math.PI*2);c.stroke();
   text('STELLAR IMPACT',64,13);tag(0,64,25,spark);sprite(ship,55,36);text('A / B',64,54);
  }else if(page==='dock'){
   tag(8,64,11);
   for(let i=0;i<4;i++){
    const x=12+i*28;lineBox(i===selected?ink:mid,x,25,20,20);
    if(i<unlocked){sprite(shapes[i],x+6,30,i===selected?spark:mid);text(String(i+1),x+10,48);}
    else {f(deep,x+7,32,6,6);f(mid,x+9,34,2,2);}
   }
  }else{
   for(let i=0;i<12;i++){
    const x=9+(i*27)%110,y=15+(i*i*13)%31;f(ink,x-2,y,5,1);f(mid,x,y-2,1,5);
   }
   sprite(ship,56,26);f(bg,30,43,68,12);tag(7,64,46);
  }
  return;
 }
 if(!s)return;
 const px=s.x,py=s.y;
 if(s.stopped){
   const rr=Math.max(1,Math.min(35,Math.floor(s.ringR/2)));
   c.strokeStyle=mid;c.setLineDash([2,2]);c.beginPath();c.arc(s.ringX,s.ringY,rr,0,Math.PI*2);c.stroke();c.setLineDash([]);
   for(let i=0;i<10;i++)f(deep,(t+i*23)%126,12+(i*17)%48,1,1);
 }
 f(deep,0,8,128,1);
 sprite(ship,px,py,s.invulnerable&&!(t&8)?mid:ink,mid,spark);
 if(t%9<7)f(spark,Math.max(0,px-(1+t%3)),py+4,2+t%3,1);
 for(const [x,y] of s.friendly){f(spark,x,y,5,1);f(ink,x+3,y,2,1);}
 for(const [x,y] of s.hazards){f(mid,x-1,y,3,1);f(ink,x,y);}
 for(const m of s.objects)drawMob(m);
 function drawMob(m:StellarMob){
  const shape=shapes[m.kind],canvasX=m.x-Math.floor(shape[0].length/2),canvasY=m.y-Math.floor(shape.length/2);
  sprite(shape,canvasX,canvasY,m.kind===0?spark:ink,m.kind===3?mid:deep,m.kind===0?ink:spark);
  if(m.kind===3)for(let i=0;i<Math.min(9,m.hp);i++)f(spark,canvasX+i+2,canvasY-3);
 }
 for(let z=0;z<3;z++){
  f(z<s.hp?ink:deep,4+z*6,2,4,3);
  f(z<s.charges?spark:deep,28+z*6,2,3,3);
 }
 const charge=Math.floor((37-s.cd)*14/37);f(deep,49,3,14,2);f(spark,49,3,charge,2);
 if(s.trial){tag(2,91,1,mid);text(s.relays+'/2',118,1);}
 else text(String(s.score).padStart(5,'0'),113,1);
 if(s.stopped){f(bg,39,10,50,8);tag(1,64,11,spark);}
 if(s.phase!==StellarPhase.Flight){
  lineBox(mid,36,21,56,23);f(bg,37,22,54,21);
  tag(s.phase===StellarPhase.Paused?3:s.phase===StellarPhase.Clear?4:5,64,26);
  if(s.phase===StellarPhase.Clear&&!s.trial)tag(6,64,34,mid);
 }
}
