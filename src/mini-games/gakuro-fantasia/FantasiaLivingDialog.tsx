import {useEffect,useId,useRef,useState} from 'react';
import {residentsAt,type LivingWorld,type ResidentId} from './fantasiaLivingWorld';
import './fantasiaLivingDialog.css';

type Props={
 lang:string; id:ResidentId; living:LivingWorld; coins:number; minute:number;
 onAction:(action:'recruit'|'dismiss'|'pay'|'service')=>void;
 onClose:()=>void; canSettle?:boolean; feedback?:string|null;
};

export function FantasiaLivingDialog({lang,id,living,coins,minute,onAction,onClose,canSettle,feedback}:Props){
 const L=(ja:string,en:string,hi:string)=>lang==='ENGLISH'?en:lang==='HIRAGANA'?hi:ja;
 const dialog=useRef<HTMLDivElement>(null);
 const title=useId();
 const [turn,setTurn]=useState(0);
 const r=residentsAt(living,minute).find(resident=>resident.id===id)!;
 const name=lang==='ENGLISH'?{mina:'Mina',sora:'Sora',nagi:'Nagi'}[id]:r.name;
 const asleep=r.task==='sleep';
 const guard=canSettle??(id==='nagi'&&!asleep);
 const following=r.task==='follow';
 const settle=guard&&living.bounty>0;
 const activity={
   work:L('仕事中','Working','しごとちゅう'),rest:L('休憩中','Resting','きゅうけいちゅう'),
   patrol:L('見回り中','On patrol','みまわりちゅう'),follow:L('同行中','Companion','いっしょに たびを している'),
   sleep:L('就寝中','Asleep','ねている'),
 }[r.task];
 const greeting=asleep?L('すう、すう……。','Zzz…','すう、すう……。'):
   settle?L('罰金を払うか、村の手伝いをすればいいよ。','Pay your fine or help out in the village.','おかねを はらうか、むらを てつだってね。'):
   living.bounty?L('村の見回り役、ナギに相談してみて。','Speak to Nagi, the village watchkeeper.','みまわりの ナギに そうだんしてね。'):
   following?L('次はどの道を行こうか？','Which path shall we take next?','つぎは どのみちを いこうか？'):
   r.available?L('ちょうどひと休みしていたよ。一緒に歩く？','I have a moment. Shall we travel together?','いまは ひとやすみ。いっしょに あるく？'):
   r.task==='rest'?L('いい相棒がいるんだね。','You have a fine companion.','いい なかまが いるんだね。'):
   L('今は手が離せないんだ。休憩のときにまた来てね。','I’m busy now. Meet me on my break.','いまは いそがしいの。おやすみの ときに きてね。');
 const hint={
  mina:L('森で採れた薬草を持って工房へ。旅のお茶を作れるよ。','Take herbs to the workshop to brew tea for the road.','もりの くさを こうぼうへ。おちゃを つくれるよ。'),
  sora:L('道を外れてそっと近づくと、敵のすきを突けるよ。','Step off the road and approach slowly to ambush a foe.','みちを それて そっと ちかづくと、きしゅう できるよ。'),
  nagi:L('大技の前には防御を。相手が休むときが反撃の機会だ。','Guard against a heavy blow. Strike when your foe rests.','おおわざの まえには まもって。あいてが やすんだら チャンスだ。'),
 }[id];
 useEffect(()=>{
  const previous=document.activeElement;
  dialog.current?.focus({preventScroll:true});
  return ()=>{if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});};
 },[id]);
 useEffect(()=>{
  const node=dialog.current;
  if(node&&!node.contains(document.activeElement))node.focus({preventScroll:true});
 },[living,minute]);
 return <div className="gfl-shade">
  <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={title}
    data-living-dialog={id} className="gfl-sheet" onKeyDown={e=>{
     if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!e.repeat)onClose();return;}
     if(e.key!=='Tab')return;
     const buttons=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
     const first=buttons[0], last=buttons.at(-1);
     if(e.target===e.currentTarget||e.target===(e.shiftKey?first:last)){
      e.preventDefault();(e.shiftKey?last:first)?.focus();
     }
    }}>
   <header><h2 id={title}>{name}</h2><span>{activity}</span>
    <button type="button" data-living-action="close" onClick={onClose}>{L('戻る','Back','もどる')}</button>
   </header>
   <div role="status" aria-live="polite" aria-atomic="true">
    <p>{!asleep&&turn%2?hint:greeting}</p>
    {feedback&&<p className="gfl-note">{feedback}</p>}
   </div>
   {settle&&<p className="gfl-note">{L('罰金','Fine','ばっきん')} {living.bounty} · {L('所持金','Balance','もちがね')} {coins}</p>}
   {!asleep&&<div className="gfl-buttons">
    <button type="button" data-living-action="talk" onClick={()=>setTurn(t=>t+1)}>{turn%2?L('聞き直す','Ask again','ききなおす'):L('話す','Talk','はなす')}</button>
    {r.available&&<button type="button" data-living-action="recruit" onClick={()=>{setTurn(0);onAction('recruit');}}>{L('旅に誘う','Travel together','たびに さそう')}</button>}
    {following&&<button type="button" data-living-action="dismiss" onClick={()=>{setTurn(0);onAction('dismiss');}}>{L('ここで別れる','Part ways','ここで わかれる')}</button>}
    {settle&&<>
     <button type="button" data-living-action="pay" disabled={coins<living.bounty} onClick={()=>{setTurn(0);onAction('pay');}}>
      {coins<living.bounty?L('所持金不足','Not enough coins','おかねが たりない'):L('罰金を払う','Pay fine','ばっきんを はらう')}</button>
     <button type="button" data-living-action="service" onClick={()=>{setTurn(0);onAction('service');}}>
      {L('村を手伝う','Village duty','てつだう')} <small>{L('2時間','2 h','2じかん')} · −{Math.min(living.bounty,20)}</small></button>
    </>}
   </div>}
  </div>
 </div>;
}
