import type {CourtCore,CourtState,Palette,Scene} from './courtCore';
const C={
 mono:{bg:'#d2d7b4',dark:'#17251e',path:'#8e9c83',panel:'#b0bd9c',own:'#17251e',opp:'#e5e8d4',accent:'#34483b',focus:'#fcfff0'},
 color:{bg:'#e1e9c6',dark:'#263d42',path:'#94ae94',panel:'#c0d4ab',own:'#2e6f92',opp:'#d99a4c',accent:'#536e47',focus:'#fff8d8'}
};
const W=(l:number,a:string,b:string,c:string)=>[a,b,c][l];
export function drawCourt(ctx:CanvasRenderingContext2D,e:CourtCore,scene:Scene,s:CourtState|undefined,stage:number,open:number,best:number,record:number,lang:number,palette:Palette,pause:boolean,cut:boolean,resume:boolean){
 const c=palette==='pocket'?C.color:C.mono;ctx.imageSmoothingEnabled=false;
 const fill=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 const txt=(x:number,y:number,str:string,size=7,color=c.dark,align:CanvasTextAlign='left')=>{ctx.fillStyle=color;ctx.font='bold '+size+'px "Noto Sans CJK JP", sans-serif';ctx.textBaseline='top';ctx.textAlign=align;ctx.fillText(str,x,y);};
 const point=(i:number)=>[6+(i%6)*13,17+Math.floor(i/6)*19];
 const path=(a:number,b:number,col:string,w:number)=>{const [x,y]=point(a),[u,v]=point(b);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x+.5,y+.5);ctx.lineTo(u+.5,v+.5);ctx.stroke();};
 fill(0,0,128,64,c.bg);
 const panel=(title:string,sub:string)=>{fill(3,9,122,47,c.panel);fill(4,10,120,2,c.dark);txt(64,15,title,10,c.dark,'center');txt(64,30,sub,7,c.dark,'center');};
 if(scene==='title'){panel(W(lang,'三連札の配置競技','THREE-LINE COURT','さんれんふだ'),W(lang,'A で対局一覧','A: CHALLENGES','A で たいきょく'));txt(64,44,'BEST '+best,7,c.dark,'center');return;}
 if(scene==='levels'){panel(W(lang,'対局を選択','CHOOSE COURT','たいきょくを えらぶ'),W(lang,'十字・A 開始','D-PAD / A','じゅうじ・A'));for(let i=0;i<8;i++){const x=12+i*13;fill(x,37,11,11,i===stage?c.dark:i<open?c.path:c.bg);txt(x+5.5,38,''+(i+1),8,i===stage?c.focus:c.dark,'center');}txt(64,50,resume?W(lang,'A で続きから','A: RESUME','A で つづき'):W(lang,'記録','RECORD','きろく')+' '+record,6,c.dark,'center');return;}
 if(scene==='complete'){panel(W(lang,'全対局達成！','ALL COURTS CLEAR','ぜんぶ クリア！'),W(lang,'A で一覧','A: COURTS','A で えらぶ'));return;}
 if(!s)return;
 fill(0,0,128,9,c.dark);txt(3,1,W(lang,'三連札','MARKER COURT','さんれんふだ'),7,c.focus);txt(125,1,s.short?W(lang,'試合','TRIAL','しあい'):' '+(stage+1)+'/8',7,c.focus,'right');
 // Distinct two courts; graph edges and the marked paths are geometry, not a copied board.
 fill(1,10,32,52,c.panel);fill(40,10,32,52,c.panel);fill(77,10,50,52,c.panel);
 for(let i=0;i<18;i++)for(let j=i+1;j<18;j++)if(e.court_edge(i,j))path(i,j,c.path,1);
 for(let i=0;i<12;i++){const t=s['line'+i];if(t){path(e.court_line(i,0),e.court_line(i,2),t===1?c.own:c.opp,2);}}
 for(let i=0;i<18;i++){
  const [x,y]=point(i),p=s['p'+i],protect=s['protected'+i],legal=s['legal'+i];
  fill(x-2,y-2,5,5,c.bg);fill(x-1,y-1,3,3,legal?c.accent:c.path);
  if(p===1){fill(x-4,y-4,9,9,c.dark);fill(x-3,y-3,7,7,c.own);fill(x-1,y-1,3,3,c.focus);}
  else if(p===2){ctx.fillStyle=c.dark;ctx.beginPath();ctx.arc(x+.5,y+.5,4.5,0,2*Math.PI);ctx.fill();ctx.fillStyle=c.opp;ctx.beginPath();ctx.arc(x+.5,y+.5,3.1,0,2*Math.PI);ctx.fill();fill(x-1,y-1,3,3,c.dark);}
  if(protect){fill(x-4,y+5,9,1,c.dark);}
  if(s.selected===i){fill(x-5,y-6,11,1,c.own);fill(x-5,y+6,11,1,c.own);}
  if(s.cursor===i){ctx.strokeStyle=c.dark;ctx.lineWidth=1;ctx.strokeRect(x-6.5,y-6.5,14,14);ctx.strokeStyle=c.focus;ctx.strokeRect(x-5.5,y-5.5,12,12);}
 }
 txt(80,11,W(lang,'あなた','YOU','あなた'),7);txt(124,11,''+s.count0,8,c.dark,'right');
 fill(80,20,5,5,c.own);for(let i=0;i<s.reserve0;i++)fill(88+i*5,21,4,3,c.own);
 txt(80,28,W(lang,'相手','CPU','あいて'),7);txt(124,28,''+s.count1,8,c.dark,'right');
 fill(80,37,5,5,c.opp);for(let i=0;i<s.reserve1;i++)fill(88+i*5,38,4,3,c.opp);
 fill(78,45,48,16,c.dark);
 const mode=s.pending?W(lang,'札を回収','RETIRE','ふだを とる'):s.reserve0?W(lang,'札を置く','PLACE','ふだを おく'):s.mode===2?W(lang,'飛べる！','FLY','とべる！'):W(lang,'札を移動','SLIDE','ふだを うごかす');
 txt(102,46,mode,7,c.focus,'center');
 txt(102,54,s.pending?W(lang,'A 決定','A SELECT','A けってい'):s.selected>=0?W(lang,'A 移動 B 戻','A MOVE / B','A うごく B'):W(lang,'A 選ぶ','A SELECT','A えらぶ'),7,c.focus,'center');
 if(s.phase||pause||cut){
  fill(15,20,98,24,c.bg);ctx.strokeStyle=c.dark;ctx.strokeRect(15.5,20.5,97,23);
  const title=cut||s.reason===5?W(lang,'時間切れ','TIME OVER','じかんぎれ'):pause?W(lang,'一時停止','PAUSED','おやすみ'):s.phase===1?W(lang,'対局勝利！','COURT WON','かった！'):s.phase===3?W(lang,'引き分け','DRAW','ひきわけ'):W(lang,'対局終了','COURT LOST','まけた');
  txt(64,24,title,10,c.dark,'center');txt(64,36,s.short?'':s.phase===1?W(lang,'A 次の対局','A: NEXT','A つぎ'):W(lang,'A 再開 B 戻る','A: PLAY B: LIST','A つづける B'),7,c.dark,'center');
 }
}
