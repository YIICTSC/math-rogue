import {homeFinish,homeFinishesFor,type HomeFinishTarget} from './islandHomeFinishCatalog';
import {memo,useEffect,useRef,useState} from 'react';
import {pathInlayCanvas} from './islandPathInlayCanvas';
import {isBlankDesign,loadIslandDesign,type DesignIdentity} from './islandDesignCanvasData';
import {HOME_DESIGN_TARGETS,type HomeDesignAction,type HomeDesignRecord,type HomeDesignResult} from './islandHomeDesignData';

const names={wall:['壁のパネル','Wall panels','かべの パネル'],floor:['床のタイル','Floor tiles','ゆかの タイル'],fabric:['ベッド・ベンチの布地','Bed and bench fabric','ベッド・ベンチの ぬの']} as const;
export const HomeDesignStamp=memo(function HomeDesignStamp({pixels,label}:{pixels:string;label?:string}){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const el=canvas.current,src=pathInlayCanvas(pixels);
  if(!el||!src)return;
  el.width=src.width;el.height=src.height;
  el.getContext('2d')?.drawImage(src,0,0);
 },[pixels]);
 return <canvas ref={canvas} className="island-home-design-stamp" aria-hidden={label===undefined} role={label?'img':undefined} aria-label={label}/>;
});
export function HomeDesignPanel({identity,record,notice,lang,onAction}:{identity:DesignIdentity;record:HomeDesignRecord;notice?:HomeDesignResult['code'];lang:0|1|2;onAction:(a:HomeDesignAction)=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 let source:null|ReturnType<typeof loadIslandDesign>=null;
 try{source=loadIslandDesign(window.localStorage,identity);}catch{}
 const usable=source?.code==='loaded'&&!isBlankDesign(source.pixels);
 const blocked=record.code==='damaged'||record.code==='unavailable';
 const notices={
  applied:L('保存済みの絵を使いました。','Applied the saved design.','ほぞんした えを つかったよ。'),
  'preset-applied':L('カタログの内装を保存しました。','Saved the catalog finish.','カタログの ないそうを ほぞんしたよ。'),
  removed:L('模様を外しました。','Removed the design.','もようを はずしたよ。'),
  stale:L('別の画面で更新されました。入り直してからお試しください。','Another tab changed the design. Reopen the room to try again.','べつの がめんで かわったよ。へやに はいりなおしてね。'),
  'save-failed':L('保存できませんでした。前の模様はそのままです。','Save failed. The previous design remains.','ほぞん できなかったよ。まえの もようは そのままだよ。'),
  'no-design':L('先にマイデザインで絵を保存してください。','Save a drawing in My Design first.','さきに マイデザインで えを ほぞんしてね。'),
  damaged:L('保存記録を読み込めません。元の記録は変更していません。','The record could not be read. Nothing was overwritten.','きろくを よめなかったよ。もとの きろくは かわっていないよ。'),
  unavailable:L('この端末では保存できません。','Saving is unavailable on this device.','この たんまつでは ほぞん できないよ。'),
 };
 return <section className="island-home-design-controls" data-home-design-controls aria-label={L('マイデザインの内装','My Design decor','マイデザインの ないそう')}>
  <h3>{L('マイデザインの内装','My Design decor','マイデザインの ないそう')}</h3>
  <p>{L('最後に保存した絵をコピーします。元の絵を描き直しても、貼った模様は変わりません。','Each surface keeps a copy of the last saved drawing; later edits won’t change it.','さいごに ほぞんした えを コピーするよ。もとの えを なおしても もようは かわらないよ。')}</p>
  {!usable&&<p>{notices['no-design']}</p>}
  <div className="island-home-design-options">{HOME_DESIGN_TARGETS.map(target=><div key={target} data-home-design-target={target}>
   <strong>{names[target][lang]}</strong>
   <div>{record.designs[target]&&<HomeDesignStamp pixels={record.designs[target]} label={names[target][lang]}/>}
   <button type="button" data-home-design-apply={target} disabled={blocked||!usable} onClick={()=>onAction({kind:'apply',target,expectedDesign:source?.raw??null})}>{L('この模様を使う','Apply saved design','この もようを つかう')}</button>
   <button type="button" data-home-design-remove={target} disabled={blocked||!record.designs[target]} onClick={()=>onAction({kind:'remove',target})}>{L('外す','Remove','はずす')}</button></div>
  </div>)}</div>
  <FinishCatalog lang={lang} blocked={blocked} designs={record.designs} onAction={onAction}/>
  <p role="status" data-home-design-status={notice??record.code}>{notice?notices[notice]:blocked?notices[record.code==='damaged'?'damaged':'unavailable']:''}</p>
 </section>;
}

const finishes={wall:homeFinishesFor('wall'),floor:homeFinishesFor('floor')};
function FinishCatalog({lang,blocked,designs,onAction}:{lang:0|1|2;blocked:boolean;designs:HomeDesignRecord['designs'];onAction:(a:HomeDesignAction)=>void}){
 const [target,setTarget]=useState<HomeFinishTarget>('wall'),[selection,setSelection]=useState({wall:finishes.wall[0].id,floor:finishes.floor[0].id});
 const choice=homeFinish(selection[target])!;
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 return <details data-home-finish-catalog className="island-home-finish-catalog">
  <summary>{L('壁紙・床材カタログ','Wallpaper & flooring catalog','かべがみ・ゆかの カタログ')}</summary>
  <div className="island-home-actions" role="group" aria-label={L('内装の種類','Finish type','ないそうの しゅるい')}>
   <button type="button" data-home-finish-target="wall" aria-pressed={target==='wall'} onClick={()=>setTarget('wall')}>{L('壁紙','Wallpaper','かべがみ')}</button>
   <button type="button" data-home-finish-target="floor" aria-pressed={target==='floor'} onClick={()=>setTarget('floor')}>{L('床材','Flooring','ゆかの ざいりょう')}</button>
  </div>
  <div className="island-home-finish-editor">
   <HomeDesignStamp pixels={choice.pixels()} label={choice.name[lang]}/>
   <label>{L('シリーズと模様','Collection and pattern','シリーズと もよう')}
    <select data-home-finish-picker value={choice.id} onChange={e=>setSelection({...selection,[target]:e.currentTarget.value})}>
     {finishes[target].map(p=><option key={p.id} value={p.id}>{p.theme[lang]} · {p.name[lang]}</option>)}
    </select>
   </label>
   <button type="button" data-home-finish-apply={choice.id} disabled={blocked||designs[target]===choice.pixels()} onClick={()=>onAction({kind:'preset',target,id:choice.id})}>
    {L('部屋に使う','Use in this room','へやに つかう')}
   </button>
  </div>
 </details>;
}
