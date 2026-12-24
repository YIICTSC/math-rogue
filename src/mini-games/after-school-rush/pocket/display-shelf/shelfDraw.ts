import type {ShelfView} from './shelfCore';
export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field';
type Model={english:boolean;palette:Palette;scene:Scene;stage:number;open:number;best:number;pause:boolean;feedback:number;view?:ShelfView};
export function drawShelf(g:CanvasRenderingContext2D,v:Model){
 g.imageSmoothingEnabled=false;
 const en=v.english;
 const [bg,ward,ink,casing,cyan,tea,old,accent]=v.palette==='pocket'?
  ['#172d36','#315058','#f8eccd','#8d694e','#91e4dc','#ead382','#859c99','#fda88b']:
  ['#1b2b24','#375141','#f1fadb','#88a88b','#f1fadb','#d1dfad','#92aa8b','#f1fadb'];
 const r=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const txt=(s:string,x:number,y:number,h=6,c=ink)=>{
  g.fillStyle=c;g.font='bold '+h+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';g.textBaseline='alphabetic';g.fillText(s,x,y);
 };
 const pixels=[
  ['00100','01110','11111','01110','01010'],
  ['01110','11000','11000','11000','01110'],
  ['00111','01110','11100','11000','10000'],
  ['00100','01110','01110','11111','01110'],
  ['01110','11011','10001','11011','01110'],
  ['11111','10001','10101','10001','11111'],
 ];
 const mark=(id:number,x:number,y:number,k=1,color=ink)=>{pixels[id-1]?.forEach((row,b)=>[...row].forEach((v,a)=>{if(v==='1')r(x+a*k,y+b*k,k,k,color);}));};
 r(0,0,128,64,bg);
 if(v.scene!=='field'||!v.view){
  r(5,8,39,45,casing);r(7,10,35,41,ward);
  for(let i=0;i<3;i++){r(9,14+11*i,30,8,bg);r(8,22+11*i,32,2,casing);mark(i+1,15,16+i*11,1,tea);mark(i+4,28,16+i*11,1,cyan);}
  if(v.scene==='levels'){txt(en?'SELECT SHELF':'たなを えらぶ',49,19,8);txt((v.stage+1)+' / '+v.open+'  '+(en?'A: OPEN':'Aで ひらく'),49,33,7,cyan);txt((en?'BEST ':'ベスト ')+v.best,49,45,7);}
  else{txt(en?'DISPLAY SHELF':'ずこうしつ',50,20,8);txt(en?'STUDIO':'かざり だな',50,33,8,tea);txt(en?'A: START':'Aで はじめる',50,47,7);}
  return;
 }
 const {state,draft,history,target}=v.view;
 r(2,2,124,59,casing);r(3,3,122,57,ward);
 r(5,5,118,10,bg);txt(en?'DISPLAY SHELF':'かざり だな',7,12,7);
 txt((en?'TRIES ':'のこり ')+(state.limit-state.tries),87,12,6,state.limit-state.tries<=1?accent:tea);
 r(5,17,50,29,bg);r(57,17,66,29,bg);
 r(11,36,37,3,casing);
 for(let i=0;i<state.sockets;i++){
   const x=7+i*12;
   r(x,22,10,13,state.cursor===i?cyan:casing);r(x+1,23,8,11,ward);
   mark(draft[i],x+2,26,1,state.cursor===i?cyan:tea);
   if(state.cursor===i){r(x+2,39,6,1,cyan);r(x+3,40,4,1,cyan);}
 }
 txt(en?'YOUR ROW':'ならべる',7,44,5);
 // Match marks for same spot and displaced spot are both labeled and have separate visually identifiable columns.
 txt(en?'HERE':'ここ',100,23,en?4:5,cyan);txt(en?'MOVE':'ほか',113,23,en?4:5,tea);
 const end=history.length-state.page*3,start=Math.max(0,end-3);
 for(let j=start;j<end;j++){
   const y=25+(j-start)*7,p=history[j];
   if(j===end-1)r(59,y,62,7,ward);
   txt(j<2?(en?'S':'み'):''+(j-1),59,y+6,5,j<2?old:ink);
   p.marks.forEach((m,i)=>mark(m,67+i*8,y+1,1,j<2?old:ink));
   txt(String(p.exact),106,y+6,6,cyan);txt(String(p.shifted),118,y+6,6,tea);
 }
 r(5,49,118,9,bg);
 const msg=v.feedback===5?(en?'USE EACH MARK ONCE':'おなじ しるしは ひとつまで'):
  v.feedback===4?(en?'ALREADY CHECKED':'けんぴんずみ'):
  v.feedback===2?(en?'CHECK THE COUNTS':'ふたつの かずを みよう'):
  (en?'A: CHECK  B: NOTES':'Aでけんぴん  Bでみなおす');
 txt(msg,7,55,6,v.feedback>=4?accent:ink);
 if(state.page)txt((state.page+1)+'/'+Math.ceil(history.length/3),107,55,5,tea);
 if(v.pause||state.phase){
  r(11,15,106,35,ink);r(13,17,102,31,bg);r(15,19,98,27,ward);
  const label=v.pause?(en?'PAUSED':'いちじていし'):
    state.phase===1?(en?'SHELF COMPLETE':'たなの かざり かんせい'):
    state.phase===2?(en?'NO CHECKS LEFT':'けんぴんは おわり'):(en?'TIME OVER':'じかんぎれ');
  txt(label,20,30,8,state.phase===1?cyan:ink);
  if(state.phase===1||state.phase===2){
    target.forEach((m,i)=>mark(m,22+i*12,35,1,tea));
    if(state.phase===1)txt(String(state.score),80,42,7,cyan);
  }
 }
}
