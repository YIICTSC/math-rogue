import type {MoonFrame,Palette,Scene} from './moonCore';
const rooms=[["しずかな はら","Quiet Plain"],["つきの こうてい","Moon Yard"],["こはくの たに","Amber Vale"],["みずいろの ひろば","Blue Terrace"],["こおりの はしば","Frost Basin"],["あさひの おか","Dawn Ridge"],["そらの みなと","Sky Harbor"],["ぎんがの きち","Galaxy Base"],["おためし","Trial"]];
const colors=['#d6e583','#ffca98','#ffd188','#acf1f2','#d1e4ff','#ffd7a3','#dfb9ff','#ffcfe7','#ecd680'];
export function drawMoon(c:CanvasRenderingContext2D,scene:Scene,m:MoonFrame|undefined,choice:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#142017':'#161a31',ground=mono?'#384938':'#3b405d',edge=mono?'#819b78':'#6e7b9c';
 const ink=mono?'#e9f6d1':'#fff1e4',bad=mono?'#a9c99d':'#f2a696',glow=mono?'#effcc9':colors[m?.stage??choice];
 const box=(x:number,y:number,w:number,h:number,k:string)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const label=(s:string,x:number,y:number,size=7,k=ink)=>{c.font='bold '+size+'px "Noto Sans CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';c.fillStyle=k;c.textBaseline='top';c.fillText(s,x,y);};
 const sparkle=(x:number,y:number)=>{box(x-2,y,5,1,glow);box(x,y-2,1,5,glow);};
 const capsule=(x:number,y:number,a:number,lift=false,brake=false)=>{
  c.save();c.translate(Math.round(x),Math.round(y));c.rotate(a*.16);
  box(-4,-3,9,5,ink);box(-2,-5,5,2,glow);box(-1,-3,3,2,bg);
  box(-4,2,1,2,ink);box(4,2,1,2,ink);box(-5,4,3,1,glow);box(3,4,3,1,glow);
  if(lift){box(-1,3,3,3,bad);box(0,6,1,2,glow);}
  if(brake){box(-7,-1,2,1,glow);box(6,-1,2,1,glow);}
  c.restore();
 };
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 for(let i=0;i<14;i++){const x=(i*41+11+choice*3)%128,y=10+(i*19+7+choice*5)%35;box(x,y,1,1,edge);}
 if(scene!=='field'||!m){
  box(82,39,43,8,ground);box(88,39,29,1,glow);capsule(103,27,-1,true);sparkle(94,16);sparkle(116,15);
  label(scene==='title'?(ja?'げつめん':'QUIET MOON'):scene==='complete'?(ja?'ぜんぶ ちゃくち':'All pads reached'):(rooms[choice]?.[+!ja]??''),5,11,9);
  label(scene==='title'?(ja?'ちゃくち きょうしつ':'LANDING LAB'):scene==='complete'?(ja?'ベスト ':'BEST ')+best:(choice+1)+' / '+open,5,24,8,glow);
  label(scene==='sites'?(ja?'Aで はじめる':'A: Start site'):(ja?'Aで えらぶ':'A: Choose site'),5,53);return;
 }
 box(0,0,128,10,bg);box(0,55,128,1,edge);
 label(rooms[m.stage]?.[+!ja]??'',3,1,7,glow);
 label(ja?'ねん':'FUEL',64,1,6);box(82,3,23,3,ground);box(82,3,Math.ceil(23*m.f/m.capacity),3,glow);
 if(m.left>=0)label(Math.ceil(m.left/30)+'s',108,1,7);
 else if(m.h>0){label('H '+Math.floor(m.h/12),107,1,6);}
 const deck=55;
 for(let x=0;x<128;x++){
  const on=Math.abs(x-m.pad)<=m.half-3;
  const ridge=on?0:(24+(Math.floor(x/7)%3)*10)/12;
  box(x,deck-ridge,1,Math.ceil(2+ridge),ground);
 }
 box(m.pad-m.half,deck,m.half*2+1,2,glow);
 box(m.pad-m.half,deck-2,2,2,ink);box(m.pad+m.half-1,deck-2,2,2,ink);
 for(let x=m.pad-m.half+4;x<m.pad+m.half-1;x+=5)box(x,deck+1,2,1,bg);
 const at=m.x/12,alt=m.h/12*.77;
 if(!m.phase&&!pause&&!cut){
  for(let y=deck-2;y>Math.max(11,deck-6-alt);y-=4)box(at,y,1,1,m.inside?glow:edge);
 }
 c.save();c.beginPath();c.rect(0,10,128,46);c.clip();
 capsule(at,deck-5-alt,m.a,!!m.lift&&!cut&&!pause,!!m.brake&&!cut&&!pause);
 c.restore();
 box(0,57,128,7,bg);
 label((ja?'たて ':'DOWN ')+Math.max(0,m.sy)+'/'+m.drop,3,57,6,m.sy>m.drop?bad:ink);
 label((ja?'よこ ':'SIDE ')+Math.abs(m.sx)+'/'+m.slide,48,57,6,Math.abs(m.sx)>m.slide?bad:ink);
 label((ja?'かたむき ':'TILT ')+Math.abs(m.a),94,57,6,Math.abs(m.a)>1?bad:ink);
 if(pause||cut||m.phase){
  box(16,25,98,13,bg);box(16,25,98,1,glow);
  const title=cut||m.phase===3?(ja?'じかんぎれ':'Time over'):pause?(ja?'いちじていし':'Paused'):m.phase===1?(ja?'やさしく ちゃくち':'Gentle touchdown'):
    m.r===1?(ja?'はんいの そと':'Outside landing pad'):m.r===2?(ja?'はやすぎた':'Too much speed'):(ja?'かたむきすぎ':'Too much tilt');
  label(title,20,28,8);
 }
}
