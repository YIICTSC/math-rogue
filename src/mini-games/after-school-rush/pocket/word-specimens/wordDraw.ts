import type {WordView} from './wordCore';
export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field';
type Render={english:boolean;palette:Palette;scene:Scene;stage:number;open:number;best:number;pause:boolean;feedback:number;deckTitle:string;view?:WordView};
export function paintWordRoom(g:CanvasRenderingContext2D,v:Render){
  g.imageSmoothingEnabled=false;
  const pocket=v.palette==='pocket', en=v.english;
  const [bg,ink,border,table,tile,shadow,accent,yes,bad]=pocket?
    ['#201c33','#fff4c9','#7b5c7f','#49354b','#eac690','#795767','#86def2','#c1e879','#ffa197']:
    ['#122819','#effdd6','#789250','#2a4125','#c3d69a','#3c5635','#e9ffd9','#efffd5','#fffbc6'];
  const r=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const t=(s:string,x:number,y:number,px=7,c=ink)=>{
    g.fillStyle=c;g.font='bold '+px+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';g.textBaseline='alphabetic';g.fillText(s,x,y);
  };
  const dot=(x:number,y:number,c:string)=>{r(x+1,y,2,1,c);r(x,y+1,4,2,c);r(x+1,y+3,2,1,c);};
  r(0,0,128,64,bg);
  if(v.scene!=='field'||!v.view){
    r(7,7,34,46,border);r(9,9,30,42,table);r(12,15,23,26,tile);
    r(15,19,17,1,shadow);r(15,24,17,1,shadow);r(15,29,12,1,shadow);r(15,34,16,1,shadow);
    dot(23,37,border);r(15,45,20,3,accent);r(5,52,39,2,shadow);
    if(v.scene==='levels'){
      t(en?'SELECT TRAY':'ふだを えらぶ',47,18,8);
      t((v.stage+1)+' / '+v.open+'   '+(en?'A: OPEN':'Aで ひらく'),47,32,7,accent);
      t((en?'BEST ':'ベスト ')+v.best,47,45,7);
    }else{
      t(en?'WORD SPECIMENS':'ことば ひょうほん',47,19,8);
      t(en?'LETTER TRAYS':'ならべふだ',47,31,7,accent);
      t(en?'A: START':'Aで はじめる',47,45,7);
    }
    return;
  }
  const {state,rack,used,ordered,goals}=v.view;
  r(2,2,124,58,border);r(3,3,122,56,table);r(5,13,118,32,bg);r(5,46,118,11,bg);
  t(v.deckTitle,7,11,7);
  for(let i=0;i<3;i++){
    const x=103+i*6;
    r(x,5,4,5,ink);r(x+1,6,2,3,i<state.strikes?bg:bad);
    if(i<state.strikes)r(x+1,9,2,1,shadow);
  }
  for(let i=0;i<6;i++){
    const x=8+i*19,c=(i===state.cursor),solid=used[i];
    r(x,16,17,12,c?accent:table);r(x+1,17,15,10,solid?shadow:tile);
    if(solid)r(x+5,21,7,2,border);else t(rack[i],x+(en?6:4),25,8,bg);
    if(c)r(x+3,28,11,1,accent);
    r(x,32,17,10,ordered[i]?accent:table);
    r(x+1,33,15,8,ordered[i]?tile:bg);
    if(ordered[i])t(ordered[i],x+(en?6:4),40,8,bg);
    else r(x+5,38,7,1,shadow);
  }
  for(let i=0;i<goals.length;i++){
    const x=8+i*16,done=!!(state.done&(1<<i));
    r(x,48,13,7,ink);r(x+1,49,11,5,done?yes:bg);
    t(String(goals[i]),x+5,54,6,done?bg:ink);
    if(done)r(x+2,51,2,1,bg);
  }
  const event=v.feedback===7?(en?'MORE LETTERS':'もう ひともじ'):
    v.feedback===5?(en?'ALREADY FOUND':'もう みつけた'):
    v.feedback===4?(en?'NOT ON THIS TRAY':'この ふだにない'):
    v.feedback===3?(en?'NEW WORD!':'みつけた！'):(en?'A: SUBMIT':'Aで おくる');
  t(event,goals.length===3?57:46,54,6,v.feedback===4?bad:accent);
  if(v.pause||state.phase){
    r(11,15,106,34,ink);r(13,17,102,30,bg);r(15,19,98,26,table);
    const label=v.pause?(en?'PAUSED':'いちじていし'):
      state.phase===1?(en?'TRAY COMPLETE':'ひょうほん かんせい'):
      state.phase===2?(en?'OUT OF INK':'インクが なくなった'):(en?'TIME OVER':'じかんぎれ');
    t(label,21,30,8,state.phase===1?yes:ink);
    if(state.phase===1)t((en?'SCORE ':'スコア ')+state.score,21,40,7,accent);
    else if(state.phase===2)t(en?'A: AGAIN / B: LIST':'Aでもういちど',21,40,6);
  }
}
