import {useEffect,useRef,useState} from 'react';
import {DESIGN_PALETTE,designSize,loadIslandDesign,type DesignIdentity} from './islandDesignCanvasData';
import {loadIslandDesignFlag,updateIslandDesignFlag,type DesignFlagResult} from './islandDesignFlagData';

const display='notice-board';
const read=(identity:DesignIdentity)=>{
 try{return loadIslandDesignFlag(window.localStorage,identity,display);}
 catch{return {code:'unavailable',pixels:null,raw:null} as const;}
};

export function IslandBoardDesign({identity,lang}:{identity:DesignIdentity;lang:0|1|2}){
 const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [current,setCurrent]=useState(()=>read(identity));
 const [result,setResult]=useState<DesignFlagResult['code']|null>(null);
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  if(!current.pixels)return;
  const ctx=canvas.current?.getContext('2d');if(!ctx)return;
  const size=designSize(current.pixels);
  ctx.clearRect(0,0,size,size);
  for(let i=0;i<current.pixels.length;i++){
   const color=current.pixels[i];
   if(color!=='.'){ctx.fillStyle=DESIGN_PALETTE[Number(color)];ctx.fillRect(i%size,Math.floor(i/size),1,1);}
  }
 },[current.pixels]);
 const update=(apply:boolean)=>{
  try{
   const storage=window.localStorage;
   const design=apply?loadIslandDesign(storage,identity):null;
   const next=updateIslandDesignFlag(storage,identity,current.raw,
    apply?{kind:'apply',expectedDesign:design?.raw??null}:{kind:'remove'},display);
   if('flag' in next)setCurrent(next.flag);
   setResult(next.code);
  }catch{setResult('save-failed');}
 };
 const message=result==='posted'?L('保存済みの絵を掲示しました。','Your saved design is on the board.','ほぞんした えを かざったよ。'):
  result==='removed'?L('掲示を外しました。','The design was taken down.','えを はずしたよ。'):
  result==='no-design'?L('先に「マイデザイン」で絵を保存してください。','Save a picture in My Design first.','さきに マイデザインで えを ほぞんしてね。'):
  result==='stale'?L('別の画面で更新されました。上書きしていません。','Another screen updated the board. Nothing was overwritten.','べつの がめんで かわったよ。かきかえて いないよ。'):
  result==='damaged'||current.code==='damaged'?L('古い掲示を読み込めません。外すまでは上書きしません。','The old picture could not be read. Take it down before replacing it.','まえの えを よめないよ。はずすまで かえないよ。'):
  result==='save-failed'?L('保存できませんでした。掲示は変わっていません。','Could not save. The board did not change.','ほぞん できなかったよ。えは かわって いないよ。'):'';
 const size=current.pixels?designSize(current.pixels):0;
 const blocked=current.code==='unavailable';
 return <div className="island-board-design" data-island-board-design>
  {current.pixels&&<canvas ref={canvas} width={size} height={size} role="img"
   aria-label={L('掲示中のマイデザイン','My Design shown on the board','かざっている マイデザイン')} data-island-board-design-size={size}/>}
  <div>
   <p>{L('掲示板のマイデザイン','My Design display','けいじばんの マイデザイン')}</p>
   <div className="island-board-design-actions">
    <button type="button" disabled={blocked||current.code==='damaged'||result==='stale'} onClick={()=>update(true)} data-island-board-design-post>{L('保存した絵を飾る','Display saved design','ほぞんした えを かざる')}</button>
    {current.raw!==null&&<button type="button" disabled={result==='stale'} onClick={()=>update(false)} data-island-board-design-remove>{L('外す','Take down','はずす')}</button>}
    {result==='stale'&&<button type="button" onClick={()=>{setCurrent(read(identity));setResult(null);}}>{L('読み直す','Reload display','よみなおす')}</button>}
   </div>
   {message&&<p role="status" data-island-board-design-result={result??current.code}>{message}</p>}
  </div>
 </div>;
}
