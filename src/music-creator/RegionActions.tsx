import React,{useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Clipboard, Copy, Scissors, X} from 'lucide-react';
import {newId,type MusicProject,type Track} from './project';
import {copyRegion,getRegion,planRegionPaste,planRegionTrim,type RegionClipboard,type RegionPlan,type RegionTarget,type TrimRange} from './regionEdit';
import './regionActions.css';

type L=(ja:string,en:string,hi:string)=>string;
type Pending=Extract<RegionPlan,{status:'ready'}>;
interface Props{
  project:MusicProject;
  disabled:boolean;
  L:L;
  apply:(trackId:string,previous:Track,next:Track)=>boolean;
  children:ReactNode;
}
export default function RegionActions({project,disabled,L,apply,children}:Props){
  const [target,setTarget]=useState<RegionTarget|null>(null);
  const [clipboard,setClipboard]=useState<RegionClipboard|null>(null);
  const [range,setRange]=useState<TrimRange>({from:0,to:1});
  const [trimming,setTrimming]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const [notice,setNotice]=useState('');
  const pending=useRef<{project:MusicProject;plan:Pending}|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const opener=useRef<HTMLButtonElement|null>(null);
  const hold=useRef<{id:number;x:number;y:number;timer:number}|null>(null);
  const pointers=useRef(new Set<number>());
  const suppress=useRef<{button:HTMLButtonElement;until:number}|null>(null);
  const cancelHold=()=>{if(hold.current){window.clearTimeout(hold.current.timer);hold.current=null;}};
  useEffect(()=>{
    const down=(e:PointerEvent)=>{
      pointers.current.add(e.pointerId);
      if(pointers.current.size>1)cancelHold();
    };
    const move=(e:PointerEvent)=>{
      const h=hold.current;
      if(h?.id===e.pointerId&&Math.hypot(e.clientX-h.x,e.clientY-h.y)>9)cancelHold();
    };
    const release=(e:PointerEvent)=>{pointers.current.delete(e.pointerId);if(hold.current?.id===e.pointerId)cancelHold();};
    const reset=()=>{pointers.current.clear();cancelHold();};
    window.addEventListener('pointerdown',down,true);
    window.addEventListener('pointermove',move,true);
    window.addEventListener('pointerup',release,true);
    window.addEventListener('pointercancel',release,true);
    window.addEventListener('scroll',cancelHold,true);
    window.addEventListener('blur',reset);
    return ()=>{
      reset();
      window.removeEventListener('pointerdown',down,true);
      window.removeEventListener('pointermove',move,true);
      window.removeEventListener('pointerup',release,true);
      window.removeEventListener('pointercancel',release,true);
      window.removeEventListener('scroll',cancelHold,true);
      window.removeEventListener('blur',reset);
    };
  },[]);
  useEffect(()=>{setClipboard(null);setTarget(null);setNotice('');},[project.id]);
  useEffect(()=>{if(!disabled)return;cancelHold();setTarget(null);},[disabled]);
  const region=target?getRegion(project,target):null;
  useEffect(()=>{
    if(!target||!dialog.current)return;
    const element=dialog.current;
    element.showModal();
    return ()=>{if(element.open)element.close();opener.current?.focus({preventScroll:true});};
  },[target]);
  const button=(e:React.SyntheticEvent)=>e.target instanceof Element?
    e.target.closest<HTMLButtonElement>('button[data-region-track][data-region-bar]'):null;
  const open=(element:HTMLButtonElement)=>{
    const {regionTrack:trackId,regionBar:barText,regionClip:clipId}=element.dataset;
    if(disabled||!trackId||barText===undefined)return;
    const next={trackId,bar:Number(barText),clipId}, current=getRegion(project,next);
    if(!current)return;
    const clip=current.clip;
    setRange(clip?{from:clip.trimStart,to:clip.trimEnd}:{from:0,to:current.bar.endStep-current.bar.startStep});
    opener.current=element;
    pending.current=null;
    setTrimming(false);
    setConfirm(false);
    setTarget(next);
  };
  const close=()=>{pending.current=null;setConfirm(false);setTarget(null);};
  const copied=target?copyRegion(project,target):null;
  const pasteCheck=target&&clipboard?planRegionPaste(project,target,clipboard):null;
  const result=(plan:RegionPlan)=>{
    if(!target||!region||disabled)return;
    if(plan.status==='ready'){
      if(apply(target.trackId,region.track,plan.next)){
        setNotice(trimming?L('トリミングしました。元に戻せます。','Trimmed. You can undo this.','きりだしたよ。もとに もどせるよ。'):
          L('貼り付けました。元に戻せます。','Pasted. You can undo this.','はりつけたよ。もとに もどせるよ。'));
        close();
      }else{
        setNotice(L('トラックが変更されたため、操作を中止しました。','The track changed; edit cancelled.','トラックが かわったので、やめたよ。'));close();
      }
    }
  };
  const paste=()=>{
    if(!target||!clipboard||disabled)return;
    const plan=planRegionPaste(project,target,clipboard,clipboard.kind==='audio'?newId():undefined);
    if(plan.status!=='ready')return;
    if(plan.replaced){pending.current={project,plan};setConfirm(true);}
    else result(plan);
  };
  const trimPlan=target&&trimming?planRegionTrim(project,target,range):null;
  return <div className="ms-region-actions" onClickCapture={e=>{
    const element=button(e), block=suppress.current;
    if(element&&block?.button===element&&performance.now()<block.until&&e.detail>0){e.stopPropagation();e.preventDefault();suppress.current=null;}
  }} onPointerDown={e=>{
    const element=button(e);
    if(!element||e.button!==0||!e.isPrimary||disabled||pointers.current.size>1)return;
    suppress.current=null;
    cancelHold();
    hold.current={id:e.pointerId,x:e.clientX,y:e.clientY,timer:window.setTimeout(()=>{
      if(pointers.current.size!==1)return;
      suppress.current={button:element,until:performance.now()+3000};
      open(element);
      hold.current=null;
    },520)};
  }} onContextMenu={e=>{
    const element=button(e);
    if(element&&!disabled){
      e.preventDefault();
      if((e.nativeEvent as PointerEvent).pointerType==='touch')return;
      cancelHold();open(element);
    }
  }} onKeyDown={e=>{
    const element=button(e);
    if(element&&!disabled&&(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))){e.preventDefault();open(element);}
  }}>
    {children}
    <span className="ms-region-live" role="status" aria-atomic="true">{notice}</span>
    {target&&region&&createPortal(
      <dialog className="ms-region-dialog" aria-labelledby="ms-region-dialog-title" ref={dialog} onCancel={e=>{e.preventDefault();close();}}
        onClick={e=>{if(e.target===e.currentTarget)close();}}>
        <div className="ms-region-content">
          <header>
            <div><strong id="ms-region-dialog-title">{L('ブロック編集','Edit region','ブロックを へんしゅう')}</strong>
              <small>{region.track.name} · {region.clip?L('録音','Recording','ろくおん'):L(`小節 ${target.bar+1}`,`Bar ${target.bar+1}`,`しょうせつ ${target.bar+1}`)}</small></div>
            <button autoFocus type="button" onClick={close} aria-label={L('閉じる','Close','とじる')}><X size={18}/></button>
          </header>
          {confirm?<div className="ms-region-form">
            <p>{clipboard?.kind==='audio'?L(`重なる録音 ${pending.current?.plan.replaced} 件を置き換えます。この範囲の外に続く部分も置き換わります。元に戻す操作で復元できます。`,
              `Replace ${pending.current?.plan.replaced} overlapping take(s), including their portions outside this range? Undo can restore them.`,
              `かさなる ろくおん ${pending.current?.plan.replaced} けんを おきかえる？ もとに もどせるよ。`):
              L(`この小節の音符 ${pending.current?.plan.replaced} 個を置き換えますか？`,`Replace ${pending.current?.plan.replaced} notes in this bar?`,`おとを ${pending.current?.plan.replaced} こ おきかえる？`)}</p>
            <div><button type="button" onClick={()=>{pending.current=null;setConfirm(false);}}>{L('キャンセル','Cancel','やめる')}</button>
              <button type="button" onClick={()=>{const edit=pending.current;if(edit?.project===project)result(edit.plan);else close();}}>{L('置き換えて貼り付け','Replace and paste','おきかえて はりつけ')}</button></div>
          </div>:trimming?<div className="ms-region-form">
            <p>{region.clip?L('残す範囲を秒で指定します。元の録音データはそのままです。','Keep this time range in seconds. The original audio is kept.','のこす びょうを きめよう。もとの ろくおんは のこるよ。'):
              L('小節の先頭を0として、残す範囲を16分音符単位で指定します。前の小節から続く音はそのままです。','Set the range in sixteenth-note steps from the start of this bar. Ties from previous bars are unchanged.','しょうせつの はじめを 0 として、のこす ばしょを えらぼう。')}</p>
            {(['from','to'] as const).map(key=><label key={key}>{key==='from'?L('残す範囲の開始','Keep from','のこす はじめ'):L('残す範囲の終わり','Keep to','のこす おわり')}
              <input type="number" step={region.clip?'any':key==='from'?1:0.25} min={region.clip?.trimStart??0}
                max={region.clip?.trimEnd??(region.bar.endStep-region.bar.startStep)}
                value={Number.isFinite(range[key])?range[key]:''} onChange={e=>setRange({...range,[key]:e.target.valueAsNumber})}/></label>)}
            <div><button type="button" onClick={()=>setTrimming(false)}>{L('戻る','Back','もどる')}</button>
              <button type="button" disabled={trimPlan?.status!=='ready'} onClick={()=>trimPlan&&result(trimPlan)}>{L('トリミングを適用','Apply trim','きりだす')}</button></div>
          </div>:<div className="ms-region-form">
            <button type="button" disabled={!copied} onClick={()=>{setTrimming(true);}}><Scissors size={17}/>{L('トリミング','Trim','きりだす')}</button>
            <button type="button" disabled={!copied} onClick={()=>{setClipboard(copied);setNotice(L('コピーしました。貼り付け先の小節か録音を長押ししてください。','Copied. Press and hold the destination bar or take.','コピーしたよ。はりつける ばしょを ながおししてね。'));close();}}><Copy size={17}/>{L('コピー','Copy','コピー')}</button>
            <button type="button" disabled={pasteCheck?.status!=='ready'} onClick={paste}><Clipboard size={17}/>{L('貼り付け','Paste','はりつけ')}</button>
            {pasteCheck&&pasteCheck.status!=='ready'&&<small>{pasteCheck.status==='incompatible'?
              L('音符・ドラム・録音は対応するトラックに貼り付けてください。','Paste on a compatible melody, drum, or recording track.','おなじ しゅるいの トラックに はりつけてね。'):
              pasteCheck.status==='clip-limit'?L('録音は1トラック8件までです。','A recording track holds at most eight takes.','ろくおんは 8 こまで。'):
              L('この位置には収まりません。もっと前の小節などを選んでください。','It does not fit here. Try an earlier or longer bar.','ここには はいらないよ。べつの しょうせつを えらんでね。')}</small>}
          </div>}
        </div>
      </dialog>,document.body)}
  </div>;
}
