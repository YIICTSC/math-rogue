import React,{useEffect,useRef,useState} from 'react';
import {Check, CircleOff, Clock3, Flag, MessageSquare, Radio, Users, Vote} from 'lucide-react';
import type {LanguageMode} from '../../types';
import { AVATAR_COLORS } from '../gakuro-kart/avatar';
import type { MissionMap } from './maps';
import { QUICK_CHAT, ROLES, type Command, type View } from './rules';
import type { Copy } from './Settings';

export const person=(view:View,id:string|undefined,t:Copy)=>view.roster.find(p=>p.id===id)?.name??(id==='skip'?t('スキップ','Skip'):t('司会','Moderator'));
export const facility=(map:MissionMap,id:number|undefined,t:Copy)=>{
  const f=map.facilities[id??-1];return f?t(f.ja,f.en):t('端末','Terminal');
};
export const timeText=(ms:number)=>{const secs=Math.max(0,Math.ceil(ms/1000));return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');};
export function Groups({view,send,t}:{view:View;send:(c:Command)=>void;t:Copy}){
  if(!view.observer||view.groups.length<2)return null;
  return <div className="sm-inline" aria-label={t('班を切り替える','Switch group')}>
    {view.groups.map(g=><button key={g.id} aria-pressed={g.id===view.group} onClick={()=>send({type:'group',id:g.id})}>
      {t('班','Group')} {g.id+1} · {g.phase==='result'?t('終了','Finished'):`${g.done}/${g.total}`}
    </button>)}
  </div>;
}

type MeetingPage='roster'|'chat';

export default function Meeting({view,map,t,send,onExit,language='JAPANESE'}:{
  view:View;map:MissionMap;t:Copy;send:(c:Command)=>void;onExit:()=>void;language?:LanguageMode;
}){
  const [vote,setVote]=useState(''),[line,setLine]=useState(0),[station,setStation]=useState(''),
    [target,setTarget]=useState(''),[text,setText]=useState(''),[manage,setManage]=useState(false);
  const L=(ja:string,en:string,hi:string)=>language==='HIRAGANA'?hi:t(ja,en);
  const m=view.meeting;
  const eject=view.phase==='eject', voting=view.phase==='vote', alive=view.self?.presence==='active';
  const chat=!eject&&view.settings.chat!=='off';
  const [page,setPage]=useState<MeetingPage>(chat&&!voting?'chat':'roster');
  const chatLog=useRef<HTMLOListElement>(null);
  useEffect(()=>{setPage(chat&&!voting?'chat':'roster');},[chat,voting,eject]);
  useEffect(()=>{if(chatLog.current)chatLog.current.scrollTop=chatLog.current.scrollHeight;},[m?.messages.length,page]);
  if(!m)return null;
  const time=timeText(view.deadline-view.now);
  const title=eject?L('投票結果','Vote result','とうひょう けっか'):voting?L('投票','Vote','とうひょう'):L('緊急会議','Emergency meeting','きんきゅう かいぎ');
  const stage=eject?2:voting?1:0;
  const classroomHost=view.host&&view.settings.mode==='classroom';
  const seats=view.roster.filter(p=>p.presence==='active'&&p.connected);
  const submitted=seats.filter(p=>p.voted).length;
  const eligible=(id:string)=>seats.some(p=>p.id===id);
  const legal=vote==='skip'||eligible(vote);
  const votingControls=voting&&alive&&!m.voted;
  const rosterLabel=L('参加者','Players','さんかしゃ'), chatLabel=L('発言','Discussion','はつげん');

  return <div className="sm-overlay sm-meeting-layer">
    <section role="dialog" aria-modal="true" aria-label={title} className={'sm-dialog sm-meeting sm-meeting-console'+(eject?' sm-eject':'')}
      data-page={page} data-chat={chat}>
      <header className="sm-meeting-top">
        <div className="sm-meeting-heading"><span><Radio size={14} aria-hidden="true"/>{L('探索を一時中断','Exploration on hold','たんさくを ちゅうだん')}</span><h2>{title}</h2></div>
        <strong className="sm-timer"><Clock3 size={15} aria-hidden="true"/>{time}</strong>
      </header>
      <ol className="sm-meeting-stages" aria-label={L('会議の手順','Meeting stages','かいぎの ながれ')}>
        {[L('議論','Discuss','ぎろん'),L('投票','Vote','とうひょう'),L('結果','Results','けっか')].map((label,i)=>
          <li key={i} data-done={i<stage} aria-current={stage===i?'step':undefined}><b>{i+1}</b>{label}</li>)}
      </ol>
      <div className="sm-meeting-notice" data-report={!!m.victim&&!eject}>
        <Flag size={16} aria-hidden="true"/>
        <p>{eject?(m.ejected?person(view,m.ejected,t)+L(' が追放された。',' was ejected.',' が ついほう されたよ。'):
          L('今回は追放なし。','No one was ejected.','こんかいは ついほう なし。'))
          :m.victim?L('通報','Report','つうほう')+' · '+person(view,m.by,t)+' / '+person(view,m.victim,t):
          L('会議を招集','Meeting called','かいぎを ひらいたよ')+' · '+person(view,m.by,t)}</p>
        {eject&&m.revealed&&<span className="sm-role-pill">{t(ROLES[m.revealed][0],ROLES[m.revealed][1])}</span>}
      </div>
      {chat&&<nav className="sm-meeting-switch" aria-label={L('会議パネル','Meeting panels','かいぎ パネル')}>
        <button type="button" aria-controls="sm-meeting-roster" aria-pressed={page==='roster'} onClick={()=>setPage('roster')}><Users size={17} aria-hidden="true"/>{rosterLabel}</button>
        <button type="button" aria-controls="sm-meeting-chat" aria-pressed={page==='chat'} onClick={()=>setPage('chat')}><MessageSquare size={17} aria-hidden="true"/>{chatLabel}</button>
      </nav>}
      <div className="sm-meeting-body">
        <div className="sm-meeting-roster" id="sm-meeting-roster">
          <div className="sm-meeting-section-heading"><Users size={16} aria-hidden="true"/><h3>{rosterLabel}</h3>
            {voting&&<span aria-label={L('投票した人数','Votes submitted','とうひょうした にんずう')}>{submitted}/{seats.length}</span>}</div>
          <div className="sm-meeting-seat-scroll">
            <div className="sm-vote-grid">{view.roster.map(p=>{
              const status=eject?String(m.totals?.[p.id]??0):p.presence==='ghost'?L('ゴースト','Ghost','ゴースト'):
                !p.connected?L('離席','Away','りせき'):p.voted?L('投票済','Voted','とうひょうずみ'):'';
              const selectable=votingControls&&eligible(p.id);
              return <button type="button" key={p.id} className="sm-meeting-seat" style={{'--seat-color':AVATAR_COLORS[p.color]} as React.CSSProperties}
                aria-pressed={votingControls?vote===p.id:undefined} disabled={!selectable} onClick={()=>setVote(p.id)}
                data-presence={p.presence} data-away={!p.connected}>
                <i aria-hidden="true"/><span title={p.name}>{p.name}</span>{status&&<small>{status}</small>}
              </button>;
            })}</div>
            {eject&&<div className="sm-meeting-vote-summary">
              <p>{L('スキップ','Skip','スキップ')} · {m.totals?.skip??0}</p>
              {m.ballots&&<ul className="sm-ballots">{Object.entries(m.ballots).map(([id,to])=><li key={id}>{person(view,id,t)} → {person(view,to,t)}</li>)}</ul>}
            </div>}
            {!alive&&!view.observer&&!eject&&<p className="sm-muted sm-meeting-ghost">{L('ゴーストは会議を見守ります。','Ghosts can watch the meeting.','ゴーストは かいぎを みまもるよ。')}</p>}
          </div>
          {votingControls&&<div className="sm-meeting-ballot">
            <button type="button" aria-pressed={vote==='skip'} onClick={()=>setVote('skip')}><CircleOff size={15} aria-hidden="true"/>{L('投票をスキップ','Skip vote','とうひょうを スキップ')}</button>
            <button type="button" className="sm-primary" disabled={!legal} onClick={()=>send({type:'vote',id:vote})}><Vote size={16} aria-hidden="true"/>{L('投票する','Submit vote','とうひょうする')}</button>
          </div>}
          {voting&&m.voted&&<p role="status" className="sm-meeting-voted"><Check size={16} aria-hidden="true"/>
            {L('投票済み。他の投票を待っています。','Vote submitted. Waiting for the others.','とうひょうずみ。ほかの とうひょうを まっているよ。')}</p>}
        </div>
        {chat&&<div className="sm-meeting-chat" id="sm-meeting-chat">
          <div className="sm-meeting-section-heading"><MessageSquare size={16} aria-hidden="true"/><h3>{chatLabel}</h3></div>
          <ol ref={chatLog} className="sm-messages" role="list" aria-label={L('会議の発言','Meeting messages','かいぎの はつげん')} aria-live="polite">
            {m.messages.map(msg=><li key={msg.id}><strong>{person(view,msg.from,t)}</strong> {msg.station!==undefined&&<small>{facility(map,msg.station,t)} · </small>}
              {msg.target&&<small>{person(view,msg.target,t)} · </small>}{msg.line!==undefined?t(QUICK_CHAT[msg.line][0],QUICK_CHAT[msg.line][1]):msg.text}</li>)}
          </ol>
          {alive&&<div className="sm-meeting-form">
            <label>{L('発言','Message','はつげん')}<select value={line} onChange={e=>setLine(Number(e.target.value))}>{QUICK_CHAT.map((item,i)=><option value={i} key={i}>{t(item[0],item[1])}</option>)}</select></label>
            <label>{L('施設','Facility','しせつ')}<select value={station} onChange={e=>setStation(e.target.value)}><option value="">—</option>{map.facilities.map(f=><option key={f.id} value={f.id}>{t(f.ja,f.en)}</option>)}</select></label>
            <label>{L('相手','Player','あいて')}<select value={target} onChange={e=>setTarget(e.target.value)}><option value="">—</option>{view.roster.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <button type="button" onClick={()=>send({type:'say',line,station:station?Number(station):undefined,target:target||undefined})}>{L('定型文を送る','Send quick message','ていけいぶんを おくる')}</button>
            {view.settings.chat==='text'&&<form onSubmit={e=>{e.preventDefault();if(text.trim())send({type:'say',text});setText('');}}>
              <input aria-label={L('自由入力','Typed message','じゆうに にゅうりょく')} value={text} maxLength={100} onChange={e=>setText(e.target.value)}/><button disabled={!text.trim()}>{L('送信','Send','おくる')}</button>
            </form>}
          </div>}
        </div>}
      </div>
      <footer className="sm-meeting-footer">
        <Groups view={view} send={send} t={t}/>
        <div className="sm-inline">{classroomHost&&!eject&&(voting?<button type="button" onClick={()=>send({type:'finish-vote'})}>{L('投票を締め切る','Close voting','とうひょうを おわる')}</button>
          :<button type="button" onClick={()=>send({type:'extend-talk'})}>{L('議論を20秒延ばす','Add 20 seconds','ぎろんを 20びょう のばす')}</button>)}
          {classroomHost&&<button type="button" aria-pressed={manage} onClick={()=>setManage(!manage)}>{L('進行管理','Match management','しんこう かんり')}</button>}
          <button type="button" onClick={onExit}>{L('退出','Leave','たいしゅつ')}</button>
        </div>
        {manage&&<div className="sm-inline">
          <button type="button" onClick={()=>send({type:'pause'})}>{view.paused?L('再開','Resume','さいかい'):L('一時停止','Pause','いちじ ていし')}</button>
          <button type="button" onClick={()=>send({type:'extend'})}>{L('時間を1分延ばす','Add one minute','じかんを 1ぷん のばす')}</button>
          <button type="button" onClick={()=>window.confirm(L('対戦を終了しますか？','End this match?','たいせんを おわりますか？'))&&send({type:'end'})}>{L('対戦を終了','End match','たいせんを おわる')}</button>
        </div>}
      </footer>
    </section>
  </div>;
}
