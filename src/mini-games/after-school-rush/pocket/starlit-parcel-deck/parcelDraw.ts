import type {ParcelFrame,Palette,Scene} from './parcelCore';
const roomNames=[["ほしのこうてい","Starlit Yard"],["あめのデッキ","Rain Deck"],["はくぶつかん","Museum Dock"],["つきのろうか","Moon Corridor"],["ゆきのホーム","Snow Platform"],["かざみのふとう","Windward Pier"],["あかつきのせんろ","Dawn Causeway"],["ぎんがのえき","Galaxy Terminal"],["おためし","Trial"]];
const colors=['#ffd97d','#91c9e6','#ebbb89','#d4b1fc','#a4e7e4','#e3a0b9','#d4db73','#9ecaff','#ffe08d'];
export function drawParcel(c:CanvasRenderingContext2D,scene:Scene,m:ParcelFrame|undefined,choice:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#161e19':'#151d2b',bay=mono?'#30483b':'#2e3a54',stroke=mono?'#678867':'#607392';
 const text=mono?'#eaf7d5':'#eef3ec',ship=mono?'#a8c397':'#e7a2a3',mark=mono?'#e7f7d0':colors[m?.stage??choice];
 const sq=(x:number,y:number,w:number,h:number,s:string)=>{c.fillStyle=s;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const txt=(t:string,x:number,y:number,size=7,s=text)=>{c.font='bold '+size+'px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';c.textBaseline='top';c.fillStyle=s;c.fillText(t,x,y);};
 const bolt=(x:number,y:number)=>{sq(x,y+1,5,1,text);sq(x+2,y-1,1,5,text);};
 const parcel=(x:number,y:number,lit:boolean)=>{sq(x-4,y-3,9,7,lit?mark:stroke);sq(x-3,y-2,7,5,bg);sq(x-1,y-1,3,3,lit?text:mark);sq(x-3,y,7,1,lit?text:mark);};
 c.imageSmoothingEnabled=false;sq(0,0,128,64,bg);
 if(scene!=='field'||!m){
  sq(79,12,43,31,bay);sq(78,39,46,2,stroke);sq(112,19,3,20,mark);sq(93,20,3,20,stroke);parcel(96,31,true);parcel(106,30,false);bolt(99,12);bolt(117,10);bolt(83,18);
  txt(scene==='title'?(ja?'ほうかご':'AFTER SCHOOL'):scene==='complete'?(ja?'ぜんぶ とどいた':'All parcels delivered'):(roomNames[choice]?.[+!ja]??''),5,11,8);
  txt(scene==='title'?(ja?'ほしびん デッキ':'STARLIT PARCEL'):scene==='complete'?(ja?'ベスト ':'BEST ')+best:(choice+1)+' / '+open,5,24,8,mark);
  txt(scene==='routes'?(ja?'A で しゅっぱつ':'A: Start route'):(ja?'A で えらぶ':'A: Choose route'),5,53,7);return;
 }
 txt(roomNames[m.stage]?.[+!ja]??'',3,1,7,mark);txt((ja?'はこ ':'CARGO ')+[0,1,1,2][m.stamped]+'/2',63,1,7);
 if(m.left>=0)txt(Math.ceil(m.left/30)+'s',109,1,7,mark);
 else{sq(106,3,18,3,bay);sq(106,3,Math.max(1,18-Math.ceil(m.charge*18/29)),3,mark);}
 c.save();c.beginPath();c.rect(0,10,128,51);c.clip();sq(0,10,128,51,bay);
 for(const i of [31,63,95]){
  sq(i-6,11,13,50,bg);sq(i-7,10,1,51,stroke);sq(i+7,10,1,51,stroke);
  for(let j=11;j<60;j+=7)sq(i,j,1,3,stroke);
 }
 for(let i=0;i<6;i++){
  const h=m.half[i%3],x=[31,63,95][i%3],y=m.traffic[i];if(y<-h||y>64+h)continue;
  sq(x-3,y-h,7,h*2+1,ship);sq(x-2,y-h+1,5,2,text);sq(x-2,y+h-2,5,2,text);sq(x-1,y-2,3,5,bg);sq(x,y-1,1,3,stroke);
 }
 parcel(47,m.zones[0],!!(m.stamped&1));parcel(79,m.zones[1],!!(m.stamped&2));
 sq(115,m.zones[2]-7,11,15,m.stamped===3?mark:stroke);sq(117,m.zones[2]-4,8,9,bg);
 for(let i=0;i<3;i++)sq(119+i*2,m.zones[2]-3,1,7,m.stamped===3?text:stroke);
 if(m.phase===2)bolt(m.x-2,m.y);
 else{if(m.charge>23)sq(m.x-8,m.y,5,1,mark);sq(m.x-3,m.y-2,7,5,text);sq(m.x-1,m.y-4,3,2,mark);sq(m.x+1,m.y-1,2,2,bg);sq(m.x-2,m.y+3,2,1,mark);sq(m.x+1,m.y+3,2,1,mark);}
 c.restore();
 if(cut||pause||m.phase){
  sq(18,25,92,14,bg);sq(19,25,90,1,mark);
  txt(cut||m.phase===3?(ja?'じかんぎれ':'Time over'):pause?(ja?'いちじていし':'Paused'):m.phase===1?(ja?'とどいた！':'Delivered!'):(ja?'ぶつかった':'Cart crossing blocked'),24,28,8,text);
 }else{sq(0,60,128,4,bg);for(let i=0;i<16;i++)sq(4+i*8,62,2,1,stroke);}
}
