import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import Stage from './MonstersStage3D'

type Tr=(ja:string,en:string)=>string
type Subject='glint'|'lantern'
type Props={
 s:bio.Save;t:Tr;low:boolean;english:boolean
 update:(fn:(s:bio.Save)=>void)=>void
 guide:(id:Subject)=>void;close:()=>void
}

export function EchoNote({s,t,id}:{s:bio.Save;t:Tr;id:bio.Id}){
 if(s.echo!==6||(id!=='glint'&&id!=='lantern'))return null
 return <aside className="gm-echo-note">
  <strong>{t('森の光を追う · 夜霧の隠れ道','Forest signals · Misty path')}</strong>
  <p>{id==='glint'?
   t('トウロウガの大きな光に、小さな光を返した。明かりを消すと、木の根元から出てきた。','A small light answered Lantern. When our lamp went out, Glint came out from the roots.'):
   t('大きな光で呼び、小さな返事を待った。もう一度光ると、コモレッコといっしょに奥へ進んだ。','It called, waited for a small reply, then shone again and led Glint down the path.')}</p>
 </aside>
}

// Only committed choices advance the save. Playback is a local, untimed
// stepper, so the same evidence is available with no sound or motion.
export default function EchoTrail({s,t,low,english,update,guide,close}:Props){
 const [frame,show]=useState(0),[feedback,tell]=useState('')
 const step=s.echo??0
 const clue=(v:string)=>v==='big'?t('大','Big'):t('小','Small')
 const log=bio.echoCall.map(clue).join('・')
 const path=step>=3&&step<=5,complete=step===6
 const fork=bio.echoForks[step-3]
 const scenes=step===0?frame:2
 const trail=path?bio.echoForks.slice(0,step-3).map((sides,i)=>sides[0]===bio.echoCall[i]?'←':'→').join(' '):''
 const directions=path?t('左：','Left: ')+clue(fork[0])+t('の光　右：',' · Right: ')+clue(fork[1])+t('の光',''):''
 function choose(choice:string){
  if(!bio.echoAccepts(step,choice)){
   tell(step===0?t('１から３まで、光の大きさを読み直そう。','Read the light sizes from 1 to 3.'):
    step===1?t('ライトがまぶしくて木のかげに隠れた。','They hid from your lamp.'):
    step===2?t('足音で光が消えた。ここで待とう。','Footsteps silenced the lights. Wait here.'):
    t('行き止まり。','Dead end. ')+directions)
   return
  }
  tell('')
  update(d=>{bio.noteEcho(d,step,choice)})
 }
 const markers=path?fork:[step>0&&step<3?'':bio.echoCall[scenes]]
 return <div className="gm-echo" data-echo-step={step}>
  <div>
   <div className="gm-echo-box" data-lamp={step===1||undefined}>
    <img src={assetUrl('sprites/gakuro-monsters/echo.webp')} alt={t('霧の森の分かれ道','A fork in the misty woods')}/>
    {complete?<Stage mode="partner" forest monsterId="lantern" name={bio.name('lantern')}
      allyId="glint" allyName={bio.name('glint')} lowPower={low} english={english}/>:
     <>
      <div className="gm-echo-glows" aria-hidden="true">
       {markers.map((light,i)=>light?<span key={step+'-'+frame+'-'+i}
        data-size={light} style={{left:(path?i===0:light==='small')?'24%':'76%'}}>{clue(light)}</span>:null)}
      </div>
      <b>{step===0?t('記録 ','Frame ')+(frame+1)+'/3':path?t('隠れ道 ','Path ')+(step-2)+'/3 '+trail:
         step===1?t('ライト点灯中','Lamp on'):t('ライト消灯中','Lamp off')}</b>
     </>}
   </div>
   <div className="gm-echo-sequence" role="group" aria-live="polite" aria-atomic="true" aria-label={t('光のメモ','Light notes')}>
    {bio.echoCall.map((v,i)=><span key={i} aria-current={(path?step-3:step===0?frame:-1)===i?'step':undefined}>
     {i+1} · {i<=scenes?clue(v):'?'}</span>)}
   </div>
  </div>
  <div className="gm-echo-choices">
   {complete?<><strong>{t('隠れ道で出会った２つの光','Two lights on the hidden path')}</strong>
    <p>{t('大きな光はトウロウガ、小さな返事はコモレッコ。２つの図鑑に記録したよ。','Lantern called and Glint replied. Both guide entries now have a note.')}</p>
    <div>{(['glint','lantern'] as const).map(id=><button key={id} onClick={()=>guide(id)}>{bio.name(id)+t('の図鑑',' · Guide')}</button>)}</div>
    <button className="gm-cta" onClick={close}>{t('フィールドへ','Back to field')}</button></>:
   <>
    <strong>{step===0?t('霧の中で光った順を調べよう。','Which light appeared first?'):path?
     t('メモと同じ順に光を追おう。','Follow the lights in the order noted.'):t('２つの光が消えた。どうする？','The lights went out. What now?')}</strong>
    <p role="status">{feedback||(step===0?(frame===2?t('どの順に光った？','Which order did you see?'):
     t('光の大きさをメモしよう。','Record the light sizes.')):path?
     directions:
     step===1?t('手元のライトが木の根元を照らしている。','Your lamp shines on the roots.'):
     t('暗くなった。足元で葉が鳴りそうだ。','It’s dark. Leaves rustle underfoot.'))}</p>
    {step===0?<>{frame<2?<button className="gm-cta" onClick={()=>show(frame+1)}>{t('次の光','Next light')}</button>:
     <div><button onClick={()=>choose('small-big-small')}>{t('小・大・小','Small・Big・Small')}</button>
      <button onClick={()=>choose(bio.echoCall.join('-'))}>{log}</button></div>}
     {frame>0&&<button onClick={()=>{tell('');show(0)}}>{t('最初から見る','Watch again')}</button>}</>:
    step===1?<div><button onClick={()=>choose('off')}>{t('明かりを消す','Light off')}</button>
      <button onClick={()=>choose('on')}>{t('もう一度照らす','Shine again')}</button></div>:
    step===2?<div><button onClick={()=>choose('run')}>{t('走って追う','Run closer')}</button>
      <button onClick={()=>choose('wait')}>{t('じっと待つ','Wait quietly')}</button></div>:
    <div><button onClick={()=>choose('left')}>{t('左の道','Left path')}</button>
      <button onClick={()=>choose('right')}>{t('右の道','Right path')}</button></div>}
    {step>0&&<small>{t('森の夜霧で再開できるよ。','Resume here on a foggy night.')}</small>}
   </>}
  </div>
 </div>
}
