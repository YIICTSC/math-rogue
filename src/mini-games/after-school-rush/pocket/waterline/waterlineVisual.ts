import {WATER_W,WATER_H,type WaterlineScreen,type WaterlinePalette} from './waterlineCore';
import {waterLCD,waterKanaAdvance,waterKanaWidth,paintWaterKana} from './waterlineKana';

const ink={
  original:{void:'#111111',board:'#212121',grid:'#474747',dry:'#b5b5b5',wet:'#eeeeee',spring:'#ffffff',edge:'#a3a3a3',copy:'#f7f7f7',muted:'#b9b9b9',line:'#313131'},
  pocket:{void:'#12191b',board:'#202c2e',grid:'#425151',dry:'#b0b4a3',wet:'#a4e3df',spring:'#ffe3a3',edge:'#8ba2a1',copy:'#f7e7bc',muted:'#b6c3a8',line:'#334142'},
} as const;
type Plot=(x:number,y:number,w:number,h:number,c:string)=>void;
const marks:Record<string,readonly number[]>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '/':[1,1,2,4,4],'?':[7,1,3,0,2],'-':[0,0,7,0,0],'<':[1,2,4,2,1],'>':[4,2,1,2,4],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],
 F:[7,4,6,4,4],G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],
 K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],
 P:[7,5,7,4,4],Q:[7,5,5,7,1],R:[6,5,6,5,5],S:[7,4,7,1,7],T:[7,2,2,2,2],
 U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};
const width=(t:string,k:number)=>(t.length*4-1)*k;
function word(p:Plot,text:string,x:number,y:number,k:number,color:string){
  [...text].forEach((l,i)=>marks[l]?.forEach((r,j)=>{
    for(let c=0;c<3;c++)if(r&(4>>c))p(x+(i*4+c)*k,y+j*k,k,k,color);
  }));
}
function tile(p:Plot,value:number,x:number,y:number,side:number,c:typeof ink[WaterlinePalette]){
  const wet=value>=16,n=wet?2:1,mid=side>>1,off=mid-(wet?1:0),color=wet?c.wet:c.dry;
  const span=side-off;
  if(!(value&1))p(x+off,y,n,mid+1,color);
  if(!(value&2))p(x+off,y+off,span,n,color);
  if(!(value&4))p(x+off,y+off,n,span,color);
  if(!(value&8))p(x,y+off,mid+1,n,color);
  p(x+off,y+off,n,n,color);
  if(value>=32){
    p(x+mid,y+1,1,side-2,c.spring);p(x+1,y+mid-1,side-2,2,c.spring);
    p(x+1,y+mid-1,1,2,c.void);p(x+side-2,y+mid-1,1,2,c.void);
  }
}
const modeNames=['ROTATE','SLIDE','ROSLID'];
const difficultyNames=['V EASY','EASY','NORMAL','HARD','V HARD','RANDOM'];
const dims=[[5,5],[6,6],[7,7],[8,8],[10,8]];
const districts=['SEEDBEDS','ORCHARD','TERRACES','SNOWMELT','RESERVOIR'];
function stageName(s:WaterlineScreen){
  return s.difficulty===5?'NEW SPRING':s.mode===0&&s.difficulty===2&&s.stage<=3
    ?['SEEDBEDS','TERRACES','WINDING'][s.stage-1]:districts[Math.floor((s.stage-1)/5)];
}
export function drawWaterline(ctx:CanvasRenderingContext2D,screen:WaterlineScreen,palette:WaterlinePalette='original',trial=false,language:'en'|'kana'='en'){
  const c=ink[palette],p:Plot=(x,y,w,h,shade)=>{ctx.fillStyle=shade;ctx.fillRect(x,y,w,h);};
  const label=(s:string,x:number,y:number,k=1,i:string=c.copy)=>word(p,s,x,y,k,i);
  const center=(s:string,y:number,k=1)=>label(s,(WATER_W-width(s,k))>>1,y,k);
  const kana=(s:string,x:number,y:number,k=1,color:string=c.copy)=>{
    let left=x;
    for(const ch of s){
      if(waterKanaAdvance(ch)===4)label(ch==='×'?'X':ch,left,y+(k===2?1:0),k,color);
      else paintWaterKana(ctx,ch,left,y,k,color);
      left+=waterKanaAdvance(ch)*k;
    }
  };
  const centerKana=(s:string,y:number,hero=false)=>{
    const k=hero&&waterKanaWidth(s,2)<=94?2:1;
    kana(s,(WATER_W-waterKanaWidth(s,k))>>1,y,k);
  };
  p(0,0,WATER_W,WATER_H,c.void);
  if(screen.phase<4||screen.phase===7){
    for(let x=0;x<WATER_W;x+=4){p(x,3,2,1,c.grid);p(x+1,60,2,1,c.grid);}
    if(language==='kana'){
      const l=waterLCD,random=screen.difficulty===5;
      const stageTitle=random?l.random:l.level+screen.stage;
      const district=random?l.fresh:screen.mode===0&&screen.difficulty===2&&screen.stage<=3
        ?[l.districts[0],l.districts[2],l.winding][screen.stage-1]
        :l.districts[Math.floor((screen.stage-1)/5)];
      const shape=random?l.fresh:dims[screen.difficulty].map(d=>d-(screen.mode?2:0)).join(' × ');
      const lines=screen.phase===7?[l.clear,l.all,l.titleBack]
        :screen.phase===3?[stageTitle,district,screen.complete?l.clear:l.start]
        :screen.phase===2?[l.difficulties[screen.difficulty],shape,l.choose]
        :screen.phase===1?[l.modes[screen.mode],l.modeGuide[screen.mode],l.choose]
        :[l.title,l.puzzle,l.start];
      centerKana(lines[0],13,true);centerKana(lines[1],34);centerKana(lines[2],48);
      if([1,2].includes(screen.phase)||(screen.phase===3&&(screen.unlocked>1||random))){
        if(screen.phase!==3||screen.stage>1||random)label('<',6,18,2);
        if(screen.phase!==3||screen.stage<screen.unlocked||random)label('>',116,18,2);
      }
      return;
    }
    const widthName=screen.difficulty===5?'NEW EVERY TIME':dims[screen.difficulty].map(d=>d-(screen.mode?2:0)).join(' X ');
    const stageText=screen.difficulty===5?'NEW BOARD':'LEVEL '+screen.stage;
    const lines=screen.phase===7?['FLOW SET','ALL 25 LEVELS','A MENU']
      :screen.phase===3?[stageText,stageName(screen),screen.complete?'ALL 25 CLEAR':'A START']
      :screen.phase===2?[difficultyNames[screen.difficulty],widthName,'D-PAD SELECT A OK']
      :screen.phase===1?[modeNames[screen.mode],['TURN A PIPE','SHIFT A ROW','TURN AND SHIFT'][screen.mode],'D-PAD SELECT A OK']
      :['WATERLINE','AFTER SCHOOL','A START'];
    center(lines[0],14,2);center(lines[1],34);center(lines[2],48);
    if([1,2].includes(screen.phase)||(screen.phase===3&&(screen.unlocked>1||screen.difficulty===5))){
      if(screen.phase!==3||screen.stage>1||screen.difficulty===5)label('<',6,18,2);
      if(screen.phase!==3||screen.stage<screen.unlocked||screen.difficulty===5)label('>',116,18,2);
    }
    return;
  }
  const margin=screen.mode?1:0,side=Math.min(12,Math.floor(60/(screen.height+2*margin)),Math.floor(76/(screen.width+2*margin)));
  const bw=screen.width*side,bh=screen.height*side;
  const bx=(80-bw)>>1,by=Math.max(2,(64-bh)>>1), divider=80, hud=84;
  p(bx-1,by-1,bw+2,bh+2,c.grid);p(bx,by,bw,bh,c.board);
  for(let i=0;i<screen.cells.length;i++){
    const x=bx+(i%screen.width)*side,y=by+Math.floor(i/screen.width)*side;
    p(x,y,1,1,c.grid);p(x+2,y+2,1,1,c.line);tile(p,screen.cells[i],x,y,side,c);
  }
  const arrow=(x:number,y:number,dx:number,dy:number)=>{
    const j=side>>1,px=x+j,py=y+j;
    p(px-1,py-1,3,3,c.line);
    for(let i=-1;i<=1;i++)p(px-dx+i*dy,py-dy+i*dx,1,1,c.dry);
    p(px,py,1,1,c.dry);p(px+dx,py+dy,1,1,c.dry);
  };
  if(margin){
    for(let x=0;x<screen.width;x++){
      arrow(bx+x*side,by-side,0,1);arrow(bx+x*side,by+bh,0,-1);
    }
    for(let y=0;y<screen.height;y++){
      arrow(bx-side,by+y*side,1,0);arrow(bx+bw,by+y*side,-1,0);
    }
  }
  if(screen.phase===4){
    const x=bx+screen.x*side,y=by+screen.y*side,o=side-1;
    for(const [dx,dy] of [[0,0],[o-1,0],[0,o],[o-1,o]])p(x+dx,y+dy,2,1,c.spring);
    for(const [dx,dy] of [[0,1],[o,1],[0,o-1],[o,o-1]])p(x+dx,y+dy,1,1,c.spring);
  }
  p(divider,3,1,58,c.grid);
  if(language==='kana'){
    const l=waterLCD;
    kana(screen.difficulty===5?l.difficulties[5]:l.level+screen.stage,hud,3);
    kana(l.modes[screen.mode],hud,12,1,c.muted);
    kana(l.moves,hud,22);label(String(screen.moves).slice(-5),hud,30,2);
    kana(l.linked,hud,44);label(screen.connected+'/'+screen.width*screen.height,hud,52,2);
    if(screen.phase===5||screen.phase===6){
      p(divider+1,20,47,43,c.void);p(hud-2,20,44,1,c.edge);p(hud-2,61,44,1,c.edge);
      if(screen.phase===5){
        kana(l.quit,hud,25);kana(l.resume,hud,40);kana(l.leave,hud,51);
      }else{
        kana(l.clear,hud,25);kana(trial?l.trialClear:l.next,hud,40);
        kana(l.moves+' '+String(screen.moves).slice(-4),hud,51,1,c.muted);
      }
    }
    return;
  }
  label(screen.difficulty===5?'RANDOM':'LEVEL '+screen.stage,hud,4);
  label(modeNames[screen.mode],hud,12,1,c.muted);
  label('MOVES',hud,22);label(String(screen.moves).slice(-5),hud,29,2);
  label('LINKED',hud,44);label(screen.connected+'/'+screen.width*screen.height,hud,52,2);
  if(screen.phase===5||screen.phase===6){
    p(divider+1,18,47,45,c.void);p(hud-2,18,44,1,c.edge);p(hud-2,61,44,1,c.edge);
    if(screen.phase===5){
      label('QUIT?',hud,24,2);label('A RESUME',hud,42);label('B LEAVE',hud,52);
    }else{
      label('CLEAR',hud,23,2);label(trial?'ALL LINKED':'A NEXT',hud,41);
      label('MOVES '+String(screen.moves).slice(-4),hud,52,1,c.muted);
    }
  }
}
