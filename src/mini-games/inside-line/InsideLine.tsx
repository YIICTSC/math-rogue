import React,{useEffect,useRef,useState} from 'react';
import {connectInside,cleanRoomCode} from './insideNetwork';
import {INSIDE_MAX_MINUTES,type View} from './insideMatch';
import './insideLine.css';
import titleIllustration from './inside-title.webp';
import {InsideSecretCheck} from './InsideSecretCheck';
import {INSIDE_EXTRA_ROLES,INSIDE_EXTRA_ROLE_IDS,INSIDE_TURN_SECONDS,type InsideTurnKey} from './insideAdvanced';
import {useInsideMusic,useInsideTurnSound} from './useInsideMusic';
import {InsideAvatar,InsideProfilePicker} from './InsideProfilePicker';
import {buildInsideInvite,INSIDE_ICONS,type InsideProfile} from './insideProfile';
const phases={lobby:['待合室','Lobby'],topic:['お題を確認','Check topic'],insider:['役割の確認','Check roles'],question:['質問タイム','Question time'],answer:['回答を待つ','Waiting for a reply'],judge:['第1投票','First vote'],suspect:['第2投票','Second vote'],result:['推理結果','Round results']} as const;
const questionExamples=[[["なかま","Category"],[["食べ物ですか？","Is it food?"],["生き物ですか？","Is it a living thing?"],["道具ですか？","Is it a tool?"],["場所ですか？","Is it a place?"]]],[["見た目・特徴","Appearance"],[["片手で持てますか？","Can you hold it in one hand?"],["人より大きいですか？","Is it larger than a person?"],["自分で動きますか？","Does it move on its own?"],["音が出ますか？","Does it make a sound?"]]],[["見つかる場所・使い方","Where and how"],[["外で見つかりますか？","Can you find it outdoors?"],["学校で見かけますか？","Do you see it at school?"],["家の中で使いますか？","Is it used at home?"],["人が作ったものですか？","Is it made by people?"]]]] as const;
const roleEn={'回答者':'Answerer','インサイダー':'Insider','参加者':'Investigator','観戦':'Spectator'} as const;
export default function InsideLine({onBack,languageMode,inviteCode,direct=false,onPlayingChange}:{onBack?:()=>void;languageMode?:string;inviteCode?:string;direct?:boolean;onPlayingChange?:(playing:boolean)=>void}){
  const t=(ja:string,en:string)=>languageMode==='ENGLISH'?en:ja;
  const [state,setState]=useState<View>(),[code,setCode]=useState(inviteCode??''),[room,setRoom]=useState('');
  const [profile,setProfile]=useState<InsideProfile>({name:'',icon:INSIDE_ICONS[0]});
  const [hostSpectates,setHostSpectates]=useState(false);
  const [profileOpen,setProfileOpen]=useState(false),[linkFallback,setLinkFallback]=useState(false);
  const [draft,setDraft]=useState(''),[copy,setCopy]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  useInsideMusic(direct||!!inviteCode,state?.phase??'entry',state?.found===true);
  const [time,setTime]=useState(Date.now()),[exit,setExit]=useState(false),[recovering,setRecovering]=useState(false);
  const offset=useRef(0),wire=useRef<ReturnType<typeof connectInside>|null>(null);
  const transcript=useRef<HTMLDivElement>(null);
  const timeSettings=useRef<HTMLDialogElement>(null);
  const [timePlayer,setTimePlayer]=useState(''),[seerTarget,setSeerTarget]=useState('');
  const examples=useRef<HTMLDialogElement>(null);
  const verdict=useRef<HTMLDialogElement>(null),rules=useRef<HTMLDialogElement>(null);
  useEffect(()=>()=>wire.current?.dispose(),[]);
  useEffect(()=>{if(!state?.end)return;setTime(Date.now());const n=setInterval(()=>setTime(Date.now()),250);return()=>clearInterval(n);},[state?.end]);
  const last=state?.chat.at(-1);
  useEffect(()=>{if(transcript.current)transcript.current.scrollTop=transcript.current.scrollHeight;},[last?.text,last?.by,state?.chat.length,state?.phase]);
  useEffect(()=>setDraft(''),[state?.round,state?.turn]);
  const connect=(mode:'host'|'join')=>{
    if(busy||inviteCode&&mode==='host'||mode==='join'&&code.length!==10)return;
    wire.current?.dispose();setError('');setRecovering(false);setBusy(true);
    try{
      wire.current=connectInside(mode,code,(view,key,shift)=>{setState(view);setRoom(key);offset.current=shift;setBusy(false);},message=>{wire.current=null;setError(message);setRecovering(false);setBusy(false);setState(undefined);setRoom('');},profile,hostSpectates,setRecovering);
    }catch{setError(t('接続を開始できませんでした。','Could not start the connection.'));setBusy(false);}
  };
  const playing=!!state&&state.phase!=='lobby'&&state.phase!=='result';
  useEffect(()=>{onPlayingChange?.(playing);},[onPlayingChange,playing]);
  const back=()=>{
    if(wire.current?.leave)wire.current.leave();else wire.current?.dispose();wire.current=null;
    if(!direct){onBack?.();return;}
    setState(undefined);setRoom('');setBusy(false);setExit(false);setRecovering(false);setError('');
    setDraft('');setCopy(false);setLinkFallback(false);setProfileOpen(false);
  };
  const a=(type:string,extra?:Record<string,unknown>)=>!recovering&&wire.current?.act({type,...extra});
  const send=(type:'ask'|'guess')=>{if(draft.trim()&&a(type,{text:draft.trim()}))setDraft('');};
  const label=(id?:string)=>{
    const player=state?.players.find(p=>p.id===id);
    if(!player)return t('退出した調査員','Disconnected investigator');
    return state?.players.some(other=>other.id!==player.id&&other.name===player.name)?player.name+' #'+player.seat:player.name;
  };
  const me=state?.me, host=!!state&&me===state.host, canAsk=state?.phase==='question'&&state.turn===me;
  const myRole=state?.extra?INSIDE_EXTRA_ROLES[state.extra.id]:undefined;
  const canAnswer=state?.phase==='answer'&&(state.role==='回答者'||!!me&&state.respondent===me);
  const pendingInput=canAnswer?state.chat.at(-1):undefined;
  const hint=state?.extra?.hintLength;
  const reading=state?.extra?.reading;
  const seerChoices=state?.players.filter(p=>p.id!==me&&p.id!==state.respondent)??[];
  const privateDetail=reading?(reading.isInsider?t(label(reading.target)+'はインサイダーです。',label(reading.target)+' is the Insider.'):t(label(reading.target)+'はインサイダーではありません。',label(reading.target)+' is not the Insider.')):hint!==undefined?t('お題の文字数：'+hint,hint+' characters in the answer'):undefined;
  const openTimeSettings=()=>{setTimePlayer('');timeSettings.current?.showModal();};
  const timeKinds=['question','answer'] as const;
  const timeLabel=(kind:InsideTurnKey)=>kind==='question'?t('質問する時間','Time to ask'):t('回答する時間','Time to reply');
  useInsideTurnSound(canAsk?'question':canAnswer?'answer':undefined);
  useEffect(()=>{if(state?.phase!=='lobby'){rules.current?.close();timeSettings.current?.close();}},[state?.phase]);
  const seconds=state?.end?Math.max(0,Math.ceil((state.end-time-offset.current)/1000)):null;
  const turnSeconds=state?.turnEnd?Math.max(0,Math.ceil((state.turnEnd-time-offset.current)/1000)):state?.turnEnd===0?null:seconds;
  const roundSeconds=state?.roundEnd?Math.max(0,Math.ceil((state.roundEnd-time-offset.current)/1000)):null;
  const roundClock=roundSeconds===null?t('無制限','Unlimited'):Math.floor(roundSeconds/60)+':'+String(roundSeconds%60).padStart(2,'0');
  const urgency=roundSeconds!==null&&roundSeconds>0&&roundSeconds<=20?(roundSeconds<=10?'critical':'warning'):undefined;
  const deciding=state?.phase==='judge';
  const solved=state?.chat.slice().reverse().find(line=>line.kind==='solved');
  const examplesAvailable=canAsk&&seconds!==0&&!exit&&!recovering;
  useEffect(()=>{if(!examplesAvailable)examples.current?.close();},[examplesAvailable,state?.round]);
  useEffect(()=>{
    const dialog=verdict.current;
    if(deciding&&!exit&&dialog&&!dialog.open)dialog.showModal();
    else if((!deciding||exit)&&dialog?.open)dialog.close();
  },[deciding,exit]);
  const inviteUrl=room&&typeof location!=='undefined'?buildInsideInvite(location.href,room):'';
  const copyInvite=async()=>{
    try{await navigator.clipboard.writeText(inviteUrl);setCopy(true);setLinkFallback(false);}
    catch{setLinkFallback(true);}
  };
  const canReadTopic=state?.role==='インサイダー'||state?.role==='回答者'&&state?.phase!=='insider';
  const outcome=state?.timedOut?'timeout':state?.cancelled||!state?.guesser?'cancelled':state.found?'success':'failure';
  const history=(view:View)=>view.chat.length===0?<div className="inl-chat-empty">{t('質問と、回答者の返事がここに表示されます。','Questions and replies will appear here.')}</div>
    :view.chat.map((l,i)=><div key={i+'-'+l.kind+'-'+l.text} className={'inl-line '+(l.by===me?'mine ':'')+l.kind}>{l.by&&<div className="inl-sender"><InsideAvatar profile={view.players.find(p=>p.id===l.by)}/><small>{label(l.by)}</small></div>}<span>{l.kind==='guess'?<strong>{t('不正解：','Incorrect: ')}</strong>:l.kind==='solved'?t('正解！ ','Solved! '):''}{l.text}</span></div>);
  const headline=canAnswer?t('あなたの回答の番','Your turn to reply'):state?t(phases[state.phase][0],phases[state.phase][1]):t('招待制のオンライン推理','Private online deduction');
  return <div className="inl" data-testid="inside-line" data-phase={state?.phase??'entry'} data-urgency={urgency}>
    <header>{direct&&!state&&!busy?<span/>:<button className="inl-back" type="button" onClick={()=>state||busy?setExit(true):back()}>{t('戻る','Back')}</button>}<div className="inl-brand"><b>INSIDE LINE</b><small>{t('インサイドライン','DEDUCTION ROOM')}</small></div>
      <span className="inl-count">{state?state.players.length+'/40':inviteCode?'INVITE':direct?'ONLINE':'DEBUG'}</span></header>
    {recovering&&state&&<div role="status" className="inl-recovery">{t('通信を再接続しています。つながると現在の場面に戻ります。','Reconnecting. You’ll return to the current game screen.')}</div>}
    {!state?<main className="inl-home">
      <section className="inl-ticket inl-title-card">
        <img className="inl-title-art" src={titleIllustration} alt={t('青空の下、仲間とヒントを見つける探偵たち','Young investigators sharing clues under a blue sky')} width="1200" height="672" decoding="async"/>
        <div className="inl-title-copy"><small>CASE FILE / 01</small><h1>{t('インサイドライン','INSIDE LINE')}</h1>
          <p>{t('質問をつないでお題を当てよう。答えを知っていたインサイダーも、トークの中に隠れている。','Take turns asking questions. Find the answer, then spot the Insider hiding in the chat.')}</p>
          <strong>{t('3〜40人 · 招待コードで参加','3–40 players · invite code required')}</strong>
        </div>
      </section>
      <section className="inl-entry"><InsideProfilePicker value={profile} onChange={setProfile} t={t}/>{!inviteCode&&<fieldset className="inl-host-mode"><legend>{t('部屋を作るときのホスト','Host role')}</legend>
        <label><input type="radio" name="inl-host-mode" checked={!hostSpectates} onChange={()=>setHostSpectates(false)}/>{t('参加する','Play')}</label>
        <label><input type="radio" name="inl-host-mode" checked={hostSpectates} onChange={()=>setHostSpectates(true)}/>{t('観戦する','Spectate')}</label>
        <button type="button" onClick={()=>connect('host')} disabled={busy}>{t('部屋をつくる','Create a room')}</button></fieldset>}
        <form onSubmit={e=>{e.preventDefault();connect('join');}}><label htmlFor="inside-code">{t('招待コード','Invite code')}</label><div><input id="inside-code" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={code} readOnly={!!inviteCode} onChange={e=>setCode(cleanRoomCode(e.target.value))} maxLength={14} placeholder="XXXXXXXXXX"/><button type="submit" disabled={busy||code.length!==10}>{t('参加する','Join')}</button></div></form>
        <p>{t('本名・学校名・連絡先は書き込まないでね。','Do not share real names, schools, or contact details.')}</p>
        {busy&&<p role="status">{t('接続しています…','Connecting…')}</p>}{error&&<p role="alert">{error}</p>}</section>
    </main>:<main className="inl-room" data-lobby-full={state.phase==='lobby'&&state.players.length>=24?'':undefined}>
      <div className="inl-roomtop"><div><span>CASE {String(state.round||1).padStart(2,'0')}</span><h1>{headline}</h1></div>{(seconds!==null||state.roundEnd!==undefined)&&<div className="inl-timers">{state.roundEnd!==undefined&&<time data-testid="inside-round-clock">{urgency?t('のこり','Left'):t('全体','Round')} {roundClock}</time>}<time data-testid="inside-turn-clock">{state.roundEnd!==undefined?t('順番 ','Turn '):''}{turnSeconds===null?t('無制限','Unlimited'):turnSeconds+t('秒','s')}</time></div>}</div>
      <span className="inl-sr" role="status">{urgency?t('まもなく時間切れです','The round is about to end'):''}</span>
      {state.phase==='lobby'?<div className="inl-scroll inl-lobby">
        <p className="inl-lobby-hint">{t('このコードを一緒に遊ぶ人にだけ知らせてください。開始するには3人以上必要です。','Share the code only with your players. At least three are needed.')}</p>
        <div className="inl-lobby-topline"><div className="inl-invite"><code data-testid="inside-invite">{room}</code><button type="button" onClick={copyInvite}>{copy?t('リンクをコピーしました','Link copied'):t('招待リンクをコピー','Copy invite link')}</button></div>
        {state.roundMinutes!==undefined&&<div className="inl-round-setting">
          {host?<label>{t('1問の制限時間','Time per round')}<select value={state.roundMinutes} onChange={e=>a('roundTime',{minutes:Number(e.target.value)})}>
            <option value={0}>{t('無制限','Unlimited')}</option>
            {Array.from({length:INSIDE_MAX_MINUTES},(_,i)=>i+1).map(n=><option key={n} value={n}>{n}{t('分',' min')}</option>)}
          </select></label>:<strong>{t('1問の制限時間：','Time per round: ')}{state.roundMinutes===0?t('無制限','Unlimited'):state.roundMinutes+t('分',' min')}</strong>}
          <small>{t('質問タイムから計測。時間内に正解が出なければ、全員の負けです。','The clock starts with questions. If nobody finds the answer before time runs out, everyone loses.')}</small>
          {state.advanced&&<button type="button" className="inl-rules-opener" onClick={()=>rules.current?.showModal()}>
           {state.advanced.enabled?t('役職ガイド：ON','Role guide: ON'):t('役職ガイド','Role guide')}
          </button>}
        </div>}
        </div>
        {linkFallback&&<input aria-label={t('招待リンク','Invite link')} readOnly value={inviteUrl} onFocus={e=>e.currentTarget.select()}/>}
        <ul className="inl-lobby-roster" aria-label={t('参加者一覧','Player roster')}>{state.players.map(p=>{
          const own=p.id===me, name=label(p.id), suffix=own?t('（自分）',' (you)'):'';
          return <li key={p.id} title={name+suffix} data-own={own?'':undefined}><InsideAvatar profile={p}/><span className="inl-lobby-name">{name}</span>{own&&<span className="inl-lobby-self">{t('自分','You')}</span>}</li>;
        })}</ul>
        {state.role==='観戦'?<p className="inl-observer-note">{t('あなたは観戦ホストです。参加者が3人そろうと開始できます。','You are hosting as a spectator. Start once three players join.')}{state.turnTimes&&<button type="button" onClick={openTimeSettings}>{t('手番時間の設定','Turn time settings')}</button>}</p>:<div className="inl-edit-profile"><div className="inl-lobby-tools"><button type="button" onClick={()=>setProfileOpen(v=>!v)} aria-expanded={profileOpen}>{profileOpen?t('変更を閉じる','Close editor'):t('参加名・アイコンを変更','Edit nickname and icon')}</button>{host&&state.turnTimes&&<button type="button" className="inl-time-opener" onClick={openTimeSettings}>{t('手番時間の設定','Turn time settings')}</button>}</div>
        {profileOpen&&<><InsideProfilePicker t={t} value={profile} onChange={setProfile}/><button type="button" onClick={()=>{if(a('profile',{profile}))setProfileOpen(false);}}>{t('変更を反映','Apply profile')}</button></>}</div>}
      </div>:<>
        <div className="inl-scroll inl-chat" ref={transcript} role="log" aria-label={t('トーク履歴','Chat history')} aria-live="polite">
          {history(state)}
        </div>
      </>}
      <div className="inl-controls" inert={recovering||undefined}>
        {canAnswer&&<section className="inl-answer-panel" aria-label={t('回答する','Reply now')}>
          <div className="inl-answer-prompt" aria-live="polite"><strong>{t('質問に答える','Reply to the question')}</strong>{pendingInput&&<span>{pendingInput.text}</span>}</div>
          <div className="inl-answer-buttons">{(['はい','いいえ','わからない'] as const).map((value,i)=><button key={value} type="button" onClick={()=>a('answer',{text:value})}>{t(value,['YES','NO','Not sure'][i])}</button>)}</div>
        </section>}
        {state.phase!=='lobby'&&state.phase!=='result'&&
          <InsideSecretCheck key={room+':'+state.round+':'+state.phase} t={t} pinned={state.phase==='topic'||state.phase==='insider'}
            topic={canReadTopic?state.topic:undefined}
            role={state.role==='インサイダー'?undefined:myRole?t(myRole.label[0],myRole.label[1]):t(state.role,roleEn[state.role])}
            detail={privateDetail}/> }
        {state.phase==='lobby'&&(host?<button type="button" disabled={state.players.length<3} onClick={()=>a('start')}>{t('ゲーム開始','Start round')}</button>:<p>{t('ホストが開始するまでお待ちください。','Waiting for the host to start.')}</p>)}
        {state.phase==='topic'&&(state.role==='回答者'?<><p>{t('このお題の意味は分かりますか？','Do you know what the topic means?')}</p><div><button type="button" onClick={()=>a('ready')}>{t('分かる','I know it')}</button><button type="button" onClick={()=>a('replace')}>{t('お題を変える','Change topic')}</button></div></>:<p>{t('回答者がお題を確認中です。','The Answerer is checking the topic.')}</p>)}
        {state.phase==='insider'&&<><p>{t('準備ができたら「確認した」を押してください。','Press Confirm when you’re ready.')}</p>
          {state.role==='観戦'?<p>{t('みんながメモを確認中です。','Players are reading their notes.')}</p>:<button type="button" disabled={state.confirmedMemo} onClick={()=>a('ready')}>{state.confirmedMemo?t('確認済み','Confirmed'):t('確認した','Confirm')}</button>}
        </>}
        {state.phase==='question'&&(canAsk?<form onSubmit={e=>{e.preventDefault();send('ask');}}><label htmlFor="inside-input">{t('あなたの順番です','Your turn')}</label><input id="inside-input" value={draft} onChange={e=>setDraft(e.target.value)} maxLength={160} placeholder={t('例：食べ物ですか？','Example: Is it food?')}/><div><button type="submit" disabled={!draft.trim()}>{t('質問する','Ask')}</button><button type="button" disabled={!draft.trim()} onClick={()=>send('guess')}>{t('答えを送る','Guess')}</button><button className="inl-examples-trigger" type="button" disabled={!examplesAvailable} onClick={()=>examples.current?.showModal()}>{t('質問例','Question ideas')}</button><button type="button" onClick={()=>a('skip')}>{t('パス','Pass')}</button></div>
          {myRole&&state.extra?.id!=='ally'&&<div className="inl-extra-action">
          {state.extra?.id==='seer'&&!state.extra.used&&<select aria-label={t('占う相手','Player to read')} value={seerChoices.some(p=>p.id===seerTarget)?seerTarget:''} onChange={e=>setSeerTarget(e.target.value)}>
            <option value="">{t('占う相手を選ぶ','Choose who to read')}</option>{seerChoices.map(p=><option key={p.id} value={p.id}>{label(p.id)}</option>)}
          </select>}
          <button type="button" aria-label={t('役職アクション','Role action')} disabled={state.extra?.used||seconds===0||state.extra?.id==='timekeeper'&&state.turnEnd===0||state.extra?.id==='seer'&&!seerChoices.some(p=>p.id===seerTarget)} onClick={()=>a('roleAction',state.extra?.id==='seer'?{target:seerTarget}:undefined)}>{state.extra?.used?t('アクション使用済み','Action used'):t(myRole.action[0],myRole.action[1])}</button>
          <small>{privateDetail?t('下部の「確認」に結果が表示されます。','Read your result in Confirmation.'):t(myRole.detail[0],myRole.detail[1])}</small></div>}
        </form>:<p>{label(state.turn)}{t('の質問を待っています。',' is asking next.')}</p>)}
        {state.phase==='answer'&&!canAnswer&&<p>{t('回答者の返事を待っています。','Waiting for the Answerer.')}</p>}
        {state.phase==='suspect'&&<><p>{t('インサイダーは誰？','Who was the Insider?')}</p>{state.role!=='観戦'&&!state.voted&&<div className="inl-suspects">{state.players.filter(p=>p.id!==state.respondent).map(p=><button key={p.id} type="button" aria-label={label(p.id)} onClick={()=>a('vote',{value:p.id})}><InsideAvatar profile={p}/> {label(p.id)}</button>)}</div>}<small>{state.voteCount}/{state.eligible}{t('人が投票',' voted')}</small></>}
        {state.phase==='result'&&<section className="inl-result inl-outcome" data-outcome={outcome} aria-label={t('勝敗','Outcome')}>
          <header className="inl-outcome-title">
            <span className="inl-result-kicker" aria-hidden="true">{{timeout:'TIME UP',success:'CASE CLOSED',failure:'INSIDER WINS',cancelled:'CASE INCOMPLETE'}[outcome]}</span>
            <h2>{{timeout:t('時間切れ：全員の負け','Time’s up: everyone loses'),success:t('調査員チームの勝利！','Investigators win!'),failure:state.ally?t('インサイダー陣営の勝利！','Insider team wins!'):t('インサイダーの勝利！','Insider wins!'),cancelled:t('ラウンド終了：勝敗なし','Round ended: no winner')}[outcome]}</h2>
            {outcome==='success'&&<p>{t('インサイダーを見破った！','Insider found!')}</p>}
            {outcome==='failure'&&<p>{t('インサイダーを特定できませんでした','Insider not found')}</p>}
          </header>
          <div className="inl-outcome-detail">{state.topic&&<span>{t('お題：','Topic: ')}{state.topic}</span>}{state.insider&&<span>{t('インサイダー：','Insider: ')}{label(state.insider)}</span>}{state.ally&&<span>{t('共犯者：','Accomplice: ')}{label(state.ally)}</span>}</div>
          {state.note&&<small>{state.note}</small>}
          {host&&<button type="button" onClick={()=>a('again')}>{t('次のラウンドへ','Next round')}</button>}
        </section>}

      </div>
    </main>}
    <dialog ref={timeSettings} className="inl-advanced-guide inl-time-guide" aria-label={t('手番時間の設定','Turn time settings')}>
      {state?.phase==='lobby'&&host&&state.turnTimes&&<section>
        <header><h2>{t('手番時間の設定','Turn time settings')}</h2><button type="button" onClick={()=>timeSettings.current?.close()}>{t('閉じる','Close')}</button></header>
        <p>{t('質問を送る時間と、回答ボタンを押す時間を別々に設定できます。ラウンド全体の制限時間は変わりません。','Set separate time limits for asking and replying. The round timer does not change.')}</p>
        <fieldset><legend>{t('全員の共通設定','Room defaults')}</legend>
          {timeKinds.map(kind=><label key={kind}>{timeLabel(kind)}
            <select aria-label={timeLabel(kind)} value={state.turnTimes![kind]} onChange={e=>a('turnTime',{kind,seconds:Number(e.target.value)})}>{INSIDE_TURN_SECONDS.map(n=><option key={n} value={n}>{n===0?t('無制限','Unlimited'):n+t('秒','s')}</option>)}</select>
          </label>)}
        </fieldset>
        <fieldset><legend>{t('参加者ごとの設定','Individual settings')}</legend>
          <label>{t('参加者を選ぶ','Select a player')}<select aria-label={t('参加者を選ぶ','Select a player')} value={state.players.some(p=>p.id===timePlayer)?timePlayer:''} onChange={e=>setTimePlayer(e.target.value)}>
            <option value="">{t('選択してください','Choose a player')}</option>{state.players.map(p=><option value={p.id} key={p.id}>{label(p.id)}</option>)}
          </select></label>
          {state.players.some(p=>p.id===timePlayer)&&timeKinds.map(kind=><label key={kind}>{t('個別：','Individual: ')}{timeLabel(kind)}
            <select aria-label={t('個別：','Individual: ')+timeLabel(kind)} value={state.personalTimes?.find(p=>p.id===timePlayer)?.times[kind]??''} onChange={e=>a('turnTime',{kind,player:timePlayer,seconds:e.target.value?Number(e.target.value):null})}>
              <option value="">{t('共通設定を使う','Use room default')}</option>{INSIDE_TURN_SECONDS.map(n=><option key={n} value={n}>{n===0?t('無制限','Unlimited'):n+t('秒','s')}</option>)}
            </select></label>)}
        </fieldset>
      </section>}
    </dialog>
    <dialog ref={rules} className="inl-advanced-guide" aria-label={t('アドバンスモードの役職ガイド','Advanced role guide')}>
      {state?.advanced&&state.phase==='lobby'&&<section>
        <header><div><small>ADVANCED MODE</small><h2>{t('追加役職ガイド','Extra role guide')}</h2></div><button type="button" onClick={()=>rules.current?.close()}>{t('閉じる','Close')}</button></header>
        {host?<label className="inl-advance-toggle"><input type="checkbox" checked={state.advanced.enabled} onChange={e=>a('advance',{enabled:e.target.checked,roles:state.advanced!.roles})}/>{t('アドバンスモードを使う','Enable advanced mode')}</label>
          :<p>{state.advanced.enabled?t('この部屋はアドバンスモードです。','This room uses advanced mode.'):t('この部屋は通常モードです。','This room uses standard mode.')}</p>}
        <p>{t('有効な役職を調査員から抽選します。共犯者だけインサイダー陣営で、ほかの追加役職は調査員側。専用アクションは1ラウンドに1回です。人数が少ないと全役職は登場しません。','Enabled roles are dealt to Investigators. Only the Accomplice joins the Insider team. Special actions are once per round. Small rooms may use fewer roles.')}</p>
        <ul>{INSIDE_EXTRA_ROLE_IDS.map(key=>{const role=INSIDE_EXTRA_ROLES[key],selected=state.advanced!.roles.includes(key);return <li key={key}>
          <h3>{t(role.label[0],role.label[1])}</h3><p>{t(role.focus[0],role.focus[1])}</p><p><b>{t(role.action[0],role.action[1])}</b>：{t(role.detail[0],role.detail[1])}</p>
          {host?<label><input type="checkbox" checked={selected} onChange={e=>a('advance',{enabled:state.advanced!.enabled,roles:e.target.checked?[...state.advanced!.roles,key]:state.advanced!.roles.filter(id=>id!==key)})}/> {t(role.label[0]+'を追加','Include '+role.label[1])}</label>:<small>{selected&&state.advanced!.enabled?t('この部屋で有効','Enabled for this room'):t('無効','Disabled')}</small>}
        </li>;})}</ul>
      </section>}
    </dialog>
    <dialog ref={verdict} className="inl-verdict" aria-labelledby="inside-verdict-title" onCancel={e=>e.preventDefault()}>
      {deciding&&state&&<div className="inl-verdict-content">
        <span className="inl-verdict-kicker">{t('正解！','CORRECT!')}</span>
        {solved&&<p className="inl-verdict-word">{solved.text}</p>}
        <h2 id="inside-verdict-title">{t('正解者はインサイダー？','Was the correct guesser the Insider?')}</h2>
        <p className="inl-verdict-name"><InsideAvatar profile={state.players.find(p=>p.id===state.guesser)}/>{label(state.guesser)}</p>
        {recovering?<p role="status">{t('通信を再接続しています。','Reconnecting…')}</p>:state.role!=='観戦'&&!state.voted?<div className="inl-verdict-actions">
          <button type="button" autoFocus onClick={()=>a('vote',{value:'yes'})}>YES</button>
          <button type="button" onClick={()=>a('vote',{value:'no'})}>NO</button>
        </div>:<p role="status">{state.role==='観戦'?t('観戦中：投票を待っています','Spectating: waiting for votes'):t('投票しました','Vote submitted')}</p>}
        <p className="inl-verdict-progress">{state.voteCount}/{state.eligible}{t('人が投票',' voted')}{seconds!==null&&<time>{seconds}{t('秒','s')}</time>}</p>
        <details className="inl-verdict-history">
          <summary>{t('トーク履歴を見る','Review chat history')}</summary>
          <div className="inl-chat inl-verdict-thread" role="region" aria-label={t('投票中のトーク履歴','Voting chat history')} tabIndex={0}>{history(state)}</div>
        </details>
        <button className="inl-verdict-leave" type="button" onClick={()=>setExit(true)}>{t('退出確認を開く','Leave room…')}</button>
      </div>}
    </dialog>
    <dialog ref={examples} className="inl-examples" aria-labelledby="inside-example-title" aria-describedby="inside-example-help">
      <div className="inl-examples-head"><h2 id="inside-example-title">{t('質問例','Question ideas')}</h2><button type="button" onClick={()=>examples.current?.close()}>{t('閉じる','Close')}</button></div>
      <p id="inside-example-help">{t('選んだ質問が入力欄に入ります。編集してから送ることもできます。','Choose a question to fill the box. You can edit it before sending.')}</p>
      <div className="inl-examples-list">{questionExamples.map(([group,items])=><section key={group[0]}><h3>{t(group[0],group[1])}</h3><div>{items.map(question=><button type="button" key={question[0]} onClick={()=>{if(examplesAvailable){setDraft(t(question[0],question[1]));examples.current?.close();}}}>{t(question[0],question[1])}</button>)}</div></section>)}</div>
    </dialog>
    {exit&&<div className="inl-overlay"><section role="dialog" aria-modal="true" aria-label={t('退出確認','Leave room')}><p>{host?t('ホストが退出すると部屋が閉じます。','Leaving as host closes the room.'):t('部屋から退出しますか？','Leave this room?')}</p><div><button type="button" onClick={()=>setExit(false)}>{t('キャンセル','Cancel')}</button><button type="button" onClick={back}>{t('退出する','Leave')}</button></div></section></div>}
  </div>;
}

