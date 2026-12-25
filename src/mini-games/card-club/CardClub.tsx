import { useRecentMiniGameGameplay } from '../../components/recentMiniGameLaunch';
import {ScoreFeedback} from './ScoreFeedback';
import {useStackedCards} from './useStackedCards';
import {bullLabel,BULL_CLAIMS} from './newRequestedGames';
import ResponsiveTitleArt from '../shared/ResponsiveTitleArt';
import {RummyHand} from './RummyHand';
import {ginHand} from './gin';
import {orderHand,type HandOrder} from './handOrdering';
import { useCardVoices } from './useCardVoices';
import React,{useEffect,useRef,useState} from 'react';
import type { MiniGameComponentProps } from '../../components/MiniGameRouter';
import { audioService } from '../../services/audioService';
import { recordCardClubWin } from '../../services/miniGameRankingRecords';
import { assetUrl } from '../../utils/assetPaths';
import { CARD_CLUB_HIRAGANA } from './hiragana';
import { trans } from '../../utils/textUtils';
import { CARD_CLUB_HEROES, type ClubPacket } from './session';
import { definition, referenceGame, type GameId } from './catalog';
import {ClubHeroes,ClubLobbyPanel,ClubOnlineEntry,Face,heroName} from './ClubSetup';
import {cardClubInviteCode} from './invite';
import {OFFLINE_DISTRIBUTABLE} from '../../config/runtime';
import { cardLabel, rank, SUITS } from './cards';
import { actionKey, type Action, type ClubEvent, type ClubView } from './model';
import { CardClubRoom } from './network';
import {clearPractice,readPractice,writePractice,type PracticeRecord} from './practiceSave';
import './cardClub.css';
import './seatedTable.css';
import './heroPicker.css';
import { GameChooser } from './GameChooser';
import {RecommendedTable,recommendedText} from './RecommendedTable';
import {recommendedExtensionFor} from './recommendedRegistry';
import {isRecommendedClubGame} from './recommendedModel';
import {CardClubTutorial} from './CardClubTutorial';
import {primeTutorialVoice} from './useTutorialVoice';
import { CardFace } from './CardFace';
import { GameTableExtras } from './GameTableExtras';
import { ClassicTable } from './ClassicTable';
import { casinoCaptureValid,casinoBuildValid,casinoValues } from './cassino';
import { TableStock } from './TableStock';
import { useCardPresentation } from './useCardPresentation';
import { ClubSeats, SeatedTable } from './SeatedTable.tsx';
import { usesSeatedTable } from './seatedTable';
import { duelResult, type LocalTableMatch } from '../shared/localTableMatch';

const DEFAULT_HERO='high-school-warrior';

export default function CardClub({onBack,languageMode='JAPANESE',localMatch,isUiPreview,debugPreview}:Pick<MiniGameComponentProps,'onBack'|'languageMode'|'isUiPreview'|'debugPreview'>&{localMatch?:LocalTableMatch<GameId>}){
  const [bullType,setBullType]=useState(-1),[actionPage,setActionPage]=useState(0);
  const l=(jp:string,en:string)=>languageMode==='ENGLISH'?en:(languageMode==='HIRAGANA'&&CARD_CLUB_HIRAGANA[jp])||trans(jp,languageMode);
  const [inviteCode]=useState(()=>localMatch||OFFLINE_DISTRIBUTABLE?'':cardClubInviteCode(location.href));
  const [page,setPage]=useState<'title'|'hero'|'games'|'connect'|'host'|'join'>(()=>localMatch?'connect':inviteCode?'join':'title');
  const [hero,setHero]=useState(()=>{try{const h=localStorage.getItem('card-club-hero');return CARD_CLUB_HEROES.some(x=>x.id===h)?h!:DEFAULT_HERO;}catch{return DEFAULT_HERO;}});
  const [name,setName]=useState(()=>{try{return localStorage.getItem('card-club-name')||'';}catch{return '';}});
  const [game,setGame]=useState<GameId>(localMatch?.game??'whist'),[count,setCount]=useState(localMatch?2:4),[packet,setPacket]=useState<ClubPacket|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[rules,setRules]=useState(false),[selected,setSelected]=useState<number[]>([]);
  const [tutorial,setTutorial]=useState(false);
  const preMatchTutorial=!packet&&!localMatch&&page==='connect'&&isRecommendedClubGame(game);
  const openTutorial=()=>{if(!preMatchTutorial)return;primeTutorialVoice();setTutorial(true);};
  const tutorialLabel=languageMode==='ENGLISH'?'Learn through conversation':languageMode==='HIRAGANA'?'かいわで おぼえる':'会話で覚える';
  const [handOrder,setHandOrder]=useState<HandOrder>('dealt');
  const [code,setCode]=useState(inviteCode);
  const canPersist=!localMatch&&!isUiPreview&&!debugPreview;
  const [savedPractice,setSavedPractice]=useState<PracticeRecord>(()=>canPersist?readPractice():{status:'missing'});
  const [practiceDialog,setPracticeDialog]=useState<'new'|'overwrite'|null>(null);
  const room=useRef<CardClubRoom|null>(null);
  const current=packet?.phase==='game'?packet.view:null;
  const recommended=current?.extra.recommendedView;
  useRecentMiniGameGameplay(Boolean(current));
  const displayedHand=current?orderHand(current,handOrder):[];
  const usesHandCards=!!current&&!['war','beggar','speculation'].includes(current.game);
  const isRummy=!!current&&['rummy','ginrummy'].includes(current.game);
  const handToolbar=current?<div className="cc-hand-toolbar"><h2>{l('手札','Hand')} · {current.players[current.self].handCount}</h2><div className="cc-hand-sort" role="group" aria-label={l('手札の整理','Sort hand')}><button disabled={!displayedHand.length} aria-pressed={handOrder==='suit'} onClick={()=>setHandOrder('suit')}>{l('スート順','Suit order')}</button><button disabled={!displayedHand.length} title={l('ゲームの強さ順（弱→強）','Game strength: weak to strong')} aria-pressed={handOrder==='rank'} onClick={()=>setHandOrder('rank')}>{l('ランク順','Rank order')}</button></div></div>:null;
  const tableRoot=useRef<HTMLElement|null>(null);
  useStackedCards(tableRoot);
  const capturePresentation=useCardPresentation(tableRoot,current);
  useCardVoices(localMatch?null:current);
  const host=!!packet&&packet.selfId===packet.hostId;
  const title=(id:string)=>{const r=referenceGame(id);return languageMode==='ENGLISH'?r?.english||id:l(r?.name||id,r?.english||id);};
  const msg=(key:string)=>({RECONNECTING:l('通信を再接続しています。同じ席への復帰を待っています。','Reconnecting to your seat…'),NETWORK_ERROR:l('通信に失敗しました。接続を確認してもう一度お試しください。','Connection failed. Check your network and try again.'),TIMEOUT:l('接続がタイムアウトしました。ホストの画面とコードを確認してください。','Connection timed out. Check the host screen and room code.'),INVALID_CODE:l('6桁のコードを入力してください。','Enter a six-digit room code.'),ROOM_FULL_OR_STARTED:l('部屋が満員か、すでに対戦が始まっています。','The room is full or the match has already started.'),HOST_DISCONNECTED:l('ホストとの接続が切れました。表示中の対戦は中断されています。','The host connection closed. This match is paused.'),CLOSED:l('接続を終了しました。','Connection closed.')}[key]||l('接続できませんでした。もう一度お試しください。','Could not connect. Please try again.'));
  useEffect(()=>{
    if(localMatch){
      let settled=false;
      const client=new CardClubRoom(next=>{
        if(room.current!==client)return;
        setPacket(next);
        if(settled||next.phase!=='game'||next.view.phase!=='result'||next.view.resultReason==='hostEnded')return;
        settled=true;
        const {resultReason,winners,self}=next.view;
        localMatch.onResult(resultReason==='draw'||resultReason==='repetition'?'draw':duelResult(winners,self));
      },setError);
      room.current=client;
      client.practice(localMatch.player);
      client.configure(localMatch.game,2);
      client.start(localMatch.opponent);
      return ()=>{room.current=null;client.close();};
    }
    void audioService.playBGM('poker_shop');
    return ()=>{const active=room.current;room.current=null;active?.finish();active?.close();};
  },[localMatch]);
  useEffect(()=>{if(!localMatch)void audioService.playBGM(current?'poker_play':'poker_shop');},[!!current,localMatch]);
  useEffect(()=>{setSelected([]);setActionPage(0);},[current?.revision]);
  useEffect(()=>{setActionPage(0);},[selected]);
  useEffect(()=>{
    if (!localMatch && !isUiPreview && !debugPreview && current?.phase === 'result' && current.winners.includes(current.self)
      && !['hostEnded', 'draw', 'repetition'].includes(current.resultReason)) recordCardClubWin(current.game);
  },[current,localMatch,isUiPreview,debugPreview]);
  useEffect(()=>{
    const id=room.current?.practiceCheckpointId;
    if(canPersist&&current?.phase==='result'&&id&&clearPractice(id))setSavedPractice(readPractice());
  },[current?.phase,canPersist]);
  const profile=()=>({name:name.trim().slice(0,32)||l('プレイヤー','Player'),hero});
  const remember=()=>{try{localStorage.setItem('card-club-hero',hero);localStorage.setItem('card-club-name',profile().name);}catch{}};
  const open=async(mode:'practice'|'create'|'join')=>{
    if(busy)return;
    void audioService.unlockAudio();
    setBusy(true);setError('');room.current?.close();remember();
    const client=new CardClubRoom(
      next=>{if(room.current===client)setPacket(next);},
      message=>{if(room.current===client)setError(message?msg(message):'');},
    );
    room.current=client;
    try{
      if(mode==='practice'){client.practice(profile());client.configure(game,count);}
      else if(mode==='create')await client.create(profile());
      else await client.join(profile(),code);
    }catch(e){
      client.close();
      if(room.current===client){
        room.current=null;
        setPacket(null);setBusy(false);
        setError(msg(String(e instanceof Error?e.message:e)));
      }
    }finally{if(room.current===client)setBusy(false);}
  };
  const requestNewPractice=()=>{
    if(canPersist){const record=readPractice();setSavedPractice(record);if(record.status!=='missing'){setPracticeDialog('new');return;}}
    void open('practice');
  };
  const resumePractice=()=>{
    if(!canPersist||busy||packet)return;
    const saved=readPractice();setSavedPractice(saved);if(saved.status!=='ready')return;
    void audioService.unlockAudio();setError('');room.current?.close();
    const client=new CardClubRoom(next=>{if(room.current===client)setPacket(next);},message=>{if(room.current===client)setError(message?msg(message):'');});
    room.current=client;
    try{
      if(!client.resumePractice(saved.snapshot))throw Error('invalid');
      setGame(saved.snapshot.state.game);setCount(saved.snapshot.state.players.length);
      setName(saved.snapshot.state.players[0].name);setHero(saved.snapshot.state.players[0].hero);
    }catch{
      room.current=null;client.close();setPacket(null);setError(l('保存したCPU戦を再開できません。新しい対戦は開始できます。','This saved CPU match cannot be resumed. You can start a new match.'));
    }
  };
  const saveAndLeave=(overwrite=false)=>{
    const active=room.current;
    if(!canPersist||!active||active.code||!current||current.phase==='result')return;
    const existing=readPractice();
    if(!overwrite&&(existing.status==='invalid'||existing.status==='ready'&&existing.snapshot.id!==active.practiceCheckpointId)){setSavedPractice(existing);setPracticeDialog('overwrite');return;}
    const snapshot=active.snapshotPractice();
    if(!snapshot||!writePractice(snapshot)){setError(l('保存できませんでした。空き容量を確認してください。対戦は続けられます。','Unable to save this match. Check device storage. You can continue playing.'));return;}
    room.current=null;active.close();setSavedPractice(readPractice());setPacket(null);setError('');setBusy(false);setRules(false);setSelected([]);setPage('title');
  };
  const leave=()=>{
    if(localMatch){onBack();return;}
    const active=room.current;
    room.current=null;active?.finish();active?.close();
    setPacket(null);setError('');setBusy(false);setRules(false);
    setPage(active?.code?'title':'games');
  };
  const back=()=>{
    if(tutorial){setTutorial(false);return;}
    if(localMatch){onBack();return;}
    if(packet){leave();return;}
    if(page==='title'||(page==='join'&&inviteCode)){onBack();return;}
    if(busy){const active=room.current;room.current=null;active?.close();setBusy(false);}
    setError('');
    setPage(page==='connect'?'games':page==='games'?'hero':'title');
  };
  const send=(a:Action)=>{capturePresentation();setSelected([]);room.current?.command(a);};
  const choose=(id:GameId,seats?:number)=>{setTutorial(false);setGame(id);setCount(seats??definition(id).defaultPlayers);setPage('connect');};
  const selectCard=(input:number|number[])=>setSelected(old=>{
    const cards=Array.isArray(input)?input:[input];
    if(cards.every(c=>old.includes(c)))return old.filter(c=>!cards.includes(c));
    const next=[...old.filter(c=>!cards.includes(c)),...cards];
    if(recommended?.multiSelect)return next;
    if((['cassino','royalcassino'].includes(current?.game||'')))return next;
    if(current?.extra.step==='palaceSetup')return cards;
    if(current?.extra.step==='worldPass')return next.slice(-current.extra.classic!.contract);
    if(['ecarteDiscard','sergentDiscard'].includes(current?.extra.step||''))return next.slice(-(current?.extra.step==='sergentDiscard'?4:5));
    if(current?.extra.step==='cribDiscard')return next.slice(-2);
    if(current?.game==='doubt')return next.slice(-4);
    if(current?.extra.step==='exchange')return next.slice(-3);
    return ['rummy','ginrummy','daihinmin','shithead2'].includes(current?.game||'')?next:cards;
  });
  const actionLabel=(a:Action,v:ClubView)=>{
    const special=v.extra.recommendedView?.actionLabels?.find(x=>x.key===actionKey(a));if(special)return recommendedText(special.label,l,languageMode==='HIRAGANA');
    const cards=(a.cards||[]).map(cardLabel).join(' + ');
    if(v.game==='pokerbull'&&a.type==='bid')return bullLabel(a.value!,languageMode==='ENGLISH');
    if(v.game==='yaniv'&&a.type==='knock')return l('ヤニブ！','Yaniv!');
    if(v.game==='yaniv'&&a.type==='pick')return `${l('直前の捨札から取る','Take previous discard')}: ${cardLabel(a.index!)}`;
    if(v.game==='trumpcrew'&&a.type==='name')return [l('弱い','Weak'),l('中位','Medium'),l('強い','Strong')][a.value!];
    if(v.game==='trumpcrew'&&a.type==='play'&&a.cards?.[0]===52)return `${l('ジョーカー','Joker')} → ${a.suit===-1?l('指定なし','No suit'):SUITS[a.suit!]}`;

    if(v.game==='guessit')return `${a.type==='ask'?l('相手に質問','Ask opponent'):l('中央札を推理','Guess central card')}: ${a.value===1?'A':a.value===11?'J':a.value===12?'Q':a.value===13?'K':a.value}`;
    if(v.game==='reddog'&&a.type==='bid')return `${l('宣言して公開','Stake and reveal')}: ${a.value}`;
    if(v.game==='speculation'){
      if(a.type==='bid')return `${v.extra.step==='specAuction'?l('購入額','Purchase bid'):v.extra.step==='specOffer'?l('公開札の最低価格','Exposed card minimum'):l('裏札の最低価格','Blind card minimum')}: ${a.value}`;
      if(a.type==='stand')return l('この札を保持','Keep this card');
      if(a.type==='pass')return l('競りから降りる','Leave auction');
      if(a.type==='reveal')return l('伏せ札を1枚めくる','Reveal one blind card');
      if(a.type==='continue')return l('手番を終える','End turn');
    }
    if(v.game==='petrangola'){
      if(a.type==='pass')return v.extra.step==='petrDealer'?l('元の手札を保持','Keep original hand'):l('交換せずノック','Knock without swapping');
      if(a.type==='swap')return !a.cards?l('場の3枚と交換してノック','Swap all three and knock'):`${l('交換','Swap')}: ${cards} ↔ ${v.table.filter((_,i)=>a.index!&(1<<i)).map(cardLabel).join(' + ')}`;
    }
    if(v.game==='suitmatch'){
      if(a.type==='accept')return l('同じ合計を返す','Return equal total');
      if(a.type==='draw')return l('山札から5枚まで引く','Draw up to five');
      if(a.type==='discard')return `${l('山の底に戻す','Put under stock')}: ${cards}`;
      if(a.type==='exchange')return `${l('返す','Return')}: ${cards}`;
      if(a.type==='continue')return v.extra.step==='suitBottom'?l('返却を終えて次へ','Finish returning and continue'):l('手番を終えて勝利判定','End turn and check victory');
    }

    if(a.type==='stand'&&v.game==='allfour')return v.extra.step==='allFourReply'?l('採用して1点ギフト','Keep trump and gift one'):l('この切札でスタンド','Stand with this trump');
    if(a.type==='pass'&&v.game==='allfour')return v.extra.step==='allFourReply'?l('追加配札して候補変更','Deal more and change candidate'):l('ベッグして親へ','Beg: ask dealer');
    if(a.type==='swap'&&v.game==='rantergo')return v.self===v.dealer?l('手札公開して山札と交換','Reveal and swap with stock'):l('左隣と交換','Swap left');
    if(a.type==='stand'&&v.game==='rantergo')return l('この札をキープ','Keep this card');
    if(a.type==='accept'&&v.extra.step==='sevenRetry')return l('追撃せず場を渡す','Concede contested pile');
    if(a.type==='take'&&v.game==='rollingstone')return l('場を取ってリード','Pick up and lead');
    if(a.type==='bid'&&v.game==='put')return l('プットを宣言','Declare put');
    if(a.type==='bid'&&v.game==='truc')return a.value===-1?v.extra.step==='bluffReply'?l('ゲーム全体の勝負にする','Play for the entire match'):l('残り全部を提案','Propose all remaining'): `${l('点数引上げ','Raise stake')} → ${a.value}`;
    if(a.type==='pass'&&['put','truc'].includes(v.game))return v.extra.step==='trucRedealReply'?l('配り直しを拒否','Refuse redeal'):l('降伏','Concede');
    if(a.type==='accept'&&['put','truc'].includes(v.game))return v.extra.step==='trucRedealReply'?l('配り直しに同意','Accept redeal'):l('提案を承諾','Accept proposal');
    if(a.type==='draw'&&v.extra.step==='trucRedealOffer')return l('配り直しを提案','Request redeal');
    if(a.type==='continue'&&v.extra.step==='trucRedealOffer')return l('この手札で開始','Keep hand and begin');
    if(a.type==='play'&&a.double&&['66','schnapsen'].includes(v.game))return `${l('マリッジを宣言してリード','Declare marriage and lead')}: ${cards}`;
    if(a.type==='swap'&&['66','schnapsen'].includes(v.game))return `${l('切札表示札と交換','Exchange trump indicator')}: ${cards}`;
    if(a.type==='swap'&&v.game==='shithead2')return `${l('公開札と交換','Swap with exposed card')}: ${cards} → #${a.index!+1}`;
    if(a.type==='continue'&&v.game==='shithead2')return l('準備完了','Ready');
    if(a.type==='close'&&['66','schnapsen'].includes(v.game))return l('山札をクローズ','Close the stock');
    if(a.type==='close'&&v.game==='empatsatu')return l('ストップして採点','Stop and score');
    if(a.type==='accept'&&v.game==='ecarte')return v.extra.step==='ecarteOffer'?l('交換を提案','Propose exchange'):l('交換を承諾','Accept exchange');
    if(a.type==='stand'&&v.game==='ecarte')return l('交換せずプレイ','Play without exchange');
    if(a.type==='stand'&&v.game==='empatsatu')return l('山切れ：採点する','Stock empty: score now');
    if(a.type==='reveal'&&v.game==='ecarte')return `${l('切札Kを宣言','Declare trump king')}: ${cards}`;
    if(a.type==='exchange'&&['blacklady','blackmaria'].includes(v.game))return `${l('右隣へ渡す','Pass right')}: ${cards}`;
    if(a.type==='exchange'&&v.game==='sergent')return `${l('強制交換','Forced exchange')}: ${cards} → ${v.players[a.target!].name}`;
    if(a.type==='exchange'&&v.game==='ecarte')return `${l('交換','Exchange')}: ${cards}`;
    if(a.type==='take'&&v.game==='shithead2')return `${l('場を引き取る','Pick up pile')}${cards?` + ${cards}`:''}`;
    if(a.type==='bid'&&v.game==='minnesotawhist')return `${cards} · ${a.cards&&[0,3].includes(Math.floor(a.cards[0]/13))?l('ハイ','High'):l('ロー','Low')}`;
    if(a.type==='bid'&&v.game==='nap')return [l('パス','Pass'),l('2勝','Two'),l('3勝','Three'),l('ミゼール（0勝）','Misere (zero)'),l('4勝','Four'),l('ナップ（全勝）','Nap (all)'),l('ウェリントン','Wellington')][a.value!];
    if(a.type==='bid'&&v.game==='pontoon')return `${l('賭点','Stake')} ${a.value}`;
    if(a.type==='bid'&&v.game==='napoleon')return `${SUITS[a.suit!]} · ${l('絵札','Counting cards')} ${a.value}`;
    if(a.type==='order')return `${l('切札を宣言','Order trump')} ${SUITS[a.suit!]}${a.alone?` · ${l('単独','Alone')}`:''}`;
    if(a.type==='name')return `${l('副官の指名札','Name partner card')}: ${cards}`;
    if(a.type==='knock')return `${l('ノックして捨てる','Knock and discard')}: ${cards} · ${l('未組合せ点','Deadwood')}: ${ginHand(v.players[v.self].hand.filter(card=>!a.cards!.includes(card))).points}`;
    if(a.type==='defend')return `${l('防御','Defend')}: ${cards}`;
    if(a.type==='transfer')return `${l('次の人に転送','Transfer attack')}: ${cards}`;
    if(a.type==='take')return l('場札を取る','Take the attacks');
    if(a.type==='swap')return v.extra.step==='swimDealer'?l('伏せ札3枚と手札全部を交換','Exchange for the unseen central hand'):`${l('交換','Swap')} ${cards} → ${l('位置','Position')} ${a.index!+1}`;
    if(a.type==='build')return `${l('ビルド','Build')} ${cards} + #${a.index!+1} → ${a.value} · ${a.form==='set'?l('複合','Compound'):l('合計','Sum')}`;
    if(a.type==='close')return l('クローズ（他の人はあと1手）','Close (others get one final turn)');
    if(a.type==='buy')return `${l('裏札を購入','Buy a hidden card')} (+${a.value})`;
    if(a.type==='hit'&&v.game==='pontoon')return l('ツイスト（表札を引く）','Twist (draw face up)');
    if(a.type==='continue'&&v.game==='cribbage')return `${l('手役を数える','Count hand')} · ${v.extra.classic?.countIndex===2?l('クリブ','Crib'):v.players[v.turn].name}`;
    if(a.type==='continue')return v.game==='schwimmen'?l('クローズせずに次へ','Continue without closing'):l('確認したので裏返して次の人へ','Turn back over and continue');
    if(a.type==='play'&&['cassino','royalcassino'].includes(v.game))return (a.cards?.length??0)>1?`${l('獲得','Capture')}: ${cards}`:`${l('場に置く','Place on table')}: ${cards}`;
    if(a.type==='play')return (a.cards||[]).map(cardLabel).join(' + ')+(a.suit!==undefined?` → ${SUITS[a.suit]}`:'')+(a.value!==undefined&&!a.form?` → ${a.value}`:'')+(a.form==='run'?` · ${l('階段','Run')}`:'')+(a.revolution?` · ${l('革命','Revolution')}`:'')+(a.index!==undefined?` → #${a.index+1}`:'')+(a.double?` · ${l('倍増宣言','Double')}`:'');
    if(['exchange','discard','meld','layoff'].includes(a.type))return ({exchange:l('3枚渡す','Pass three'),discard:l('捨てる','Discard'),meld:l('組を公開','Meld'),layoff:`${l('付け札','Lay off')} #${(a.index??0)+1}`}[a.type]||'')+': '+(a.cards||[]).map(cardLabel).join(' + ');
    if(a.type==='trump')return `${l('切札','Trump')}: ${SUITS[a.suit!]}`;
    if(a.type==='move')return `${l('列を移動','Move pile')} #${a.index!+1} → #${a.target!+1}`;
    if(a.type==='pass'&&v.game==='kingsinthe')return l('手番を終える','End turn');
    if(a.type==='draw'&&a.target===1)return l('捨て札から引く','Draw top discard');
    if(a.type==='ask')return `${v.players[a.target!].name}: ${a.suit===undefined?'':SUITS[a.suit]}${a.value===1?'A':a.value===11?'J':a.value===12?'Q':a.value===13?'K':a.value} ${l('ください','please')}`;
    if(a.type==='pick')return `${l('裏向きのカード','Face-down card')} ${a.index!+1}`;
    const labels:Record<string,string>={draw:l('山札から引く','Draw'),pass:l('パス','Pass'),bid:l('宣言','Bid'),challenge:l('ダウト！','Challenge!'),accept:l('見送る','Accept'),reveal:l('カードをめくる','Reveal'),bust:l('出せない（ライフ−1）','No play (lose a life)'),hit:l('もう1枚引く','Hit'),stand:l('止める','Stand'),double:l('ダブルで1枚','Double'),next:l('次の配札へ','Next deal')};return labels[a.type]+(a.type==='bid'?` ${a.value}`:'');
  };
  const eventLabel=(e:ClubEvent,v:ClubView)=>{
    const n=e.player===undefined?'':v.players[e.player]?.name||'';
    const names:Record<string,string>={scoreAce:l('Aの獲得','Aces'),scoreBig:l('ビッグカシノ','Big casino'),scoreLittle:l('リトルカシノ','Little casino'),scoreCards:l('獲得枚数最多','Most cards'),scoreSpades:l('スペード最多','Most spades'),scoreDiamonds:l('ダイヤ最多','Most diamonds'),scorePrime:l('プリミエラ','Primiera'),scoreSeven:l('ダイヤの7','Seven of diamonds'),answerYes:l('持っています','Yes, held'),answerNo:l('持っていません','No, not held'),gin:l('ジン','Gin'),knock:l('ノック','Knock'),raise:l('点数引上げ','Stake raised'),partnerHands:l('味方手札を確認','Partner hands shown'),pendingMarriage:l('マリッジ宣言（未加算）','Marriage declared (not credited)'),marriage:l('マリッジ宣言','Marriage declared'),king:l('切札K宣言','Trump king declared'),exchange:l('交換枚数','Cards exchanged'),burn:l('場を焼く','Pile burned'),contract:l('契約','Contract'),name:l('副官の指名札','Named partner card'),faceDiscard:l('捨てた絵札','Discarded counting card'),crib:l('クリブへ','To crib'),go:l('ゴー','Go'),close:l('クローズ','Closed'),buy:l('裏札を購入','Bought a hidden card'),defend:l('防御','Defended'),transfer:l('転送','Transferred'),take:l('場札を引き取る','Took attacks'),build:l('ビルド','Built'),swap:l('交換','Swapped'),stand:l('ストップ','Stood'),points:l('得点','Points'),double:l('倍増宣言','Doubled'),meld:l('組を公開','Melded'),layoff:l('付け札','Laid off'),discard:l('捨て札','Discarded'),goingOut:l('上がり得点','Going-out score'),blocked:l('配札は引き分け','Blocked deal: draw'),flip:l('めくった位置','Flipped position'),pair:l('ペア獲得','Pair captured'),snipped:l('プールへの支払い','Paid to pool'),move:l('列を移動','Moved a pile'),reveal:l('カード公開','Revealed'),deal:l('配札','Deal'),bid:l('宣言','Bid'),book:l('ブック完成','Book completed'),play:l('プレイ','Played'),trick:l('獲得','Won'),tie:l('同点・もう1枚','Tie: reveal again'),capture:l('場札獲得','Captured'),sweep:l('スコパ！','Sweep!'),pick:l('カードを引きました','Drew a card'),pass:l('パス','Passed'),draw:l('山札から引きました','Drew from stock'),ask:l('要求','Asked'),claim:l('宣言した枚数','Claimed cards'),bluff:l('嘘が見抜かれました','Bluff caught'),honest:l('正しい宣言でした','Truthful play'),life:l('残りライフ','Lives remaining'),total:l('累計','Total'),roundEnd:l('この配札の結果','Deal results'),finish:l('対戦終了','Match finished')};
    if(v.game==='eleusis'){names.answerYes=l('規則に合う','Matches the rule');names.answerNo=l('規則に合わない','Does not match the rule');names.bid=l('予言者に就任','Became Prophet');names.challenge=l('予言の誤り','Incorrect prophecy');}
    const internalContract=!!v.extra.recommendedView&&definition(v.game).family==='TRICK'&&['bid','contract','name'].includes(e.key);
    return `${n} ${names[e.key]||e.key}${e.value!==undefined&&!internalContract?` ${e.value}`:''}${e.card!==undefined?` ${cardLabel(e.card)}`:''}`;
  };
  const visibleActions=[...new Map((current?.actions.filter(a=>(current.game!=='memory'||a.type!=='pick')&&(current.game!=='golf'||a.type!=='pick'&&a.type!=='swap')&&(!selected.length||current.game==='pokerbull'||current.game==='trumpcrew'||!['play','ask','exchange','discard','meld','layoff','knock','defend','transfer','swap','build','bid','take'].includes(a.type)||a.type==='take'&&!a.cards||a.type==='ask'&&selected.every(c=>rank(c)===a.value)||a.cards&&((['cassino','royalcassino'].includes(current.game))?selected.filter(c=>current.players[current.self].hand.includes(c)):selected).every(c=>a.cards!.includes(c))))||[]).map(a=>[actionKey(a),a])).values()];

  const shownActions=visibleActions.filter(a=>current?.game!=='pokerbull'||a.type!=='bid'||bullType<0||BULL_CLAIMS[a.value!].type===bullType);
  const pageSize=36, actionPages=recommended?Math.max(1,Math.ceil(shownActions.length/pageSize)):1, currentActionPage=Math.min(actionPage,actionPages-1);
  const actionList=recommended?shownActions.slice(currentActionPage*pageSize,(currentActionPage+1)*pageSize):shownActions.slice(0,current?.game==='pokerbull'?400:180);
  const captureSelection:Action={type:'play',cards:current?[...selected.filter(c=>current.players[current.self].hand.includes(c)),...selected.filter(c=>!current.players[current.self].hand.includes(c))]:[]};
  const captureValid=!!current&&(['cassino','royalcassino'].includes(current.game))&&current.turn===current.self&&casinoCaptureValid(current,captureSelection);

  const rulesGame=current?.game??(packet?.phase==='lobby'?packet.game:game);
  const seated = !!current && usesSeatedTable(current.game);
  const countUnit = languageMode === 'ENGLISH' ? '' : languageMode === 'HIRAGANA' ? 'まい' : '枚';
  const turnLabel = current && <p className="cc-turn-label">
    {current.phase==='result'?l('対戦終了','Match finished'):current.phase==='round'?l('配札の結果','Deal results'):`${current.players[current.turn]?.name} · ${current.turn===current.self?l('あなたの番','Your turn'):l('の番です','to act')}`}
  </p>;
  const playLog = current && (
    <details className="cc-log">
      <summary>{l('プレイ記録', 'Play log')}</summary>
      <div className="cc-log-entries">{current.log.map((event, index) => <p key={index}>{eventLabel(event, current)}</p>)}</div>
    </details>
  );
  const boardInfo = current && (recommended
    ? <RecommendedTable view={recommended} l={l} hiragana={languageMode==='HIRAGANA'} select={selectCard} selected={selected} differentiateJoker={current.game==='doudizhu'} active={current.turn===current.self&&(current.phase==='play'||current.phase==='bid'||current.phase==='reaction')}/>
    : <>
    <GameTableExtras view={current} l={l} send={send}/>
    <ClassicTable view={current} l={l} send={send} selected={selected} select={selectCard}/>
  </>);
  return <main ref={tableRoot} className={`card-club cc-page-${current?'table':packet?'lobby':page}`} style={{'--cc-title':`url("${assetUrl('sprites/card-club/title.webp')}")`,'--cc-table':`url("${assetUrl('sprites/card-club/table.webp')}")`} as React.CSSProperties} data-gamepad-navigation-root data-mini-game-scope="card-club" data-club-game={current?.game}>
    <ScoreFeedback view={current} l={l}/>
    {!packet&&page==='title'&&<ResponsiveTitleArt game="card-club" className="cc-title-art" style={{objectPosition:'var(--cc-title-focus, center)'}}/>}
    <header className="cc-header">
      <button onClick={back} data-gamepad-back={localMatch?true:undefined}>{localMatch?l('民家へ戻る','Return to the house'):packet?.code?l('部屋を出る','Leave room'):l('戻る','Back')}</button>
      <span className="cc-brand">{l('トランプゲーム集','Card Club')}</span>
      {current&&<div className="cc-compact-title"><h1>{title(current.game)}</h1><small>{l('配札','Deal')} {current.round+1}{current.trump>=0?` · ${l('切札','Trump')} ${current.trump===4?l('ジャック4枚','Four jacks'):SUITS[current.trump]}`:''}</small></div>}
      {(packet||page==='connect')&&<button onClick={preMatchTutorial?openTutorial:()=>setRules(true)}>{l('遊び方','Rules')}</button>}
      {canPersist&&current&&!packet?.code&&current.phase!=='result'&&<button className="cc-save-practice" aria-label={l('中断して保存','Save and pause')} onClick={()=>saveAndLeave()}>{l('中断保存','Save')}</button>}
    </header>
    {error&&<div className="cc-notice" role="alert">{error}<button aria-label={l('閉じる','Close')} onClick={()=>setError('')}>×</button></div>}
    {!packet&&page==='title'&&<section className="cc-title-copy">
      <h1><em>{l('トランプゲーム集','Card Club')}</em></h1>
      <nav className="cc-title-modes" aria-label={l('遊び方を選ぶ','Choose how to play')}>
        <button className="cc-primary" onClick={()=>setPage('hero')}>{l('CPUと遊ぶ','Play with CPU')}</button>
        {savedPractice.status==='ready'&&<button className="cc-resume-practice" onClick={resumePractice}><b>{l('保存したCPU戦を再開','Resume saved CPU match')}</b><small>{title(savedPractice.snapshot.state.game)} · {l('配札','Deal')} {savedPractice.snapshot.state.round+1}</small></button>}
        {savedPractice.status==='invalid'&&<p className="cc-practice-warning" role="status">{l('以前の保存は読み込めません。新しい対戦は遊べます。','The earlier save is unreadable. You can start a new match.')}</p>}
        {!OFFLINE_DISTRIBUTABLE&&<>
          <button onClick={()=>setPage('host')}>{l('部屋を作る','Create room')}</button>
          <button onClick={()=>setPage('join')}>{l('招待に参加する','Join invitation')}</button>
        </>}
      </nav>
    </section>}
    {!packet&&(page==='host'||page==='join')&&<ClubOnlineEntry key={page} mode={page} name={name} onName={setName} hero={hero} onHero={setHero}
      code={code} onCode={setCode} busy={busy} l={l} onSubmit={()=>void open(page==='host'?'create':'join')}/>}
    {!packet&&page==='hero'&&<section className="cc-panel cc-hero-picker">
      <div className="cc-picker-heading"><h1>{l('キャラクター選択','Choose your character')}</h1>
        <small aria-live="polite">{heroName(CARD_CLUB_HEROES.find(h=>h.id===hero)!,l)}</small></div>
      <div className="cc-picker-fields"><label>{l('参加名','Player name')}<input autoComplete="nickname" maxLength={32} value={name} onChange={e=>setName(e.target.value)} placeholder={l('プレイヤー','Player')}/></label></div>
      <ClubHeroes hero={hero} onHero={setHero} l={l} compact/>
      <div className="cc-picker-actions"><button type="button" className="cc-primary" onClick={()=>{remember();setPage('games');}}>{l('このキャラクターでゲーム選択','Choose a game with this character')} →</button></div>
    </section>}
    {!packet&&page==='games'&&<section className="cc-panel">
      <div className="cc-heading"><h1>{l('ゲーム選択','Choose a game')}</h1><Face hero={hero}/></div>
      <GameChooser english={languageMode==='ENGLISH'} l={l} onChoose={choose}/>
    </section>}
    {!packet&&page==='connect'&&<section className="cc-panel cc-connection">
      <div className="cc-heading"><h1>{title(game)}</h1><Face hero={hero}/></div>
      <p>{l(definition(game).rule,definition(game).englishRule)}</p>
      <label>{l('プレイ人数（空席はCPU）','Seats (empty seats use CPU)')}<select value={count} onChange={e=>setCount(Number(e.target.value))}>{definition(game).players.map(n=><option key={n}>{n}</option>)}</select></label>
      {preMatchTutorial&&<button type="button" className="cc-tutorial-open" onClick={openTutorial} aria-label={tutorialLabel}>♧ {tutorialLabel}</button>}
      <button className="cc-primary" disabled={busy} onClick={requestNewPractice}>{l('CPUと遊ぶ','Play with CPU')}</button>
    </section>}
    {packet?.phase==='lobby'&&<ClubLobbyPanel packet={packet} host={host} english={languageMode==='ENGLISH'} l={l} title={title}
      onConfigure={(id,seats,options)=>room.current?.configure(id,seats,options)}
      onStart={()=>{void audioService.unlockAudio();room.current?.start();}}/>}
    {current&&<section className={`cc-match${seated ? ' cc-seated-match' : ''}`}>
      {!seated && <ClubSeats view={current} l={l} unit={countUnit} />}
      <div className="cc-playfield">
        {seated ? <div className="cc-table-hud">{turnLabel}{playLog}</div> : turnLabel}
        <div className={`cc-board-content${seated ? ' cc-seated-board' : ''}`}>
          {seated ? <>
            <SeatedTable view={current} l={l} unit={countUnit} />
            <aside className="cc-seat-notes">
              {current.game==='daihinmin'&&
                <p className="cc-ladder-state">
                  {l('ラウンド','Round')} {current.round+1}/{current.ladderOptions?.rounds??1}
                  {current.ladder?.reversed&&` · ${l('革命','Revolution')}`}
                  {current.ladder?.jackBack&&` · ${l('11バック','Jack back')}`}
                  {current.ladder?.lock&&` · ${l('しばり','Suit lock')}`}
                </p>}
              {boardInfo}
            </aside>
          </> : <>
            <div className="cc-table-area">
              {current.phase==='reaction'&&current.pending&&<div className="cc-claim">{current.players[current.pending.player].name}: {current.pending.rank} × {current.pending.count}<p>{l('ダウトするか、見送るかを選んでください。','Challenge the claim or accept it.')}</p></div>}
              <div className="cc-table-cards">
                {current.table.map((card,index)=><CardFace key={`${card}:${index}`} card={card} selected={(['cassino','royalcassino'].includes(current.game))&&selected.includes(card)} onClick={(['cassino','royalcassino'].includes(current.game))&&current.turn===current.self&&current.phase==='play'?()=>selectCard(card):undefined}/>)}
                {!current.table.length&&current.lastTrick.map(({player,card})=><figure key={player}><CardFace card={card}/><figcaption>{current.players[player].name}</figcaption></figure>)}
              </div>
              {current.game!=='memory'&&<TableStock aces={current.game==='mitch'?current.extra.classic?.passes:undefined} count={current.stock} discard={current.discard} pile={current.game==='doubt'?current.table.length:undefined} l={l}/>}
            </div>
            {boardInfo}
            {playLog}
          </>}
        </div>
      </div>
      {current.game!=='memory'&&current.phase!=='result'&&current.phase!=='round'&&
        <div className={`cc-hand-area${usesHandCards ? '' : ' cc-actions-only'}`}>
          {usesHandCards&&(isRummy?
            <RummyHand key={`${current.game}:${current.round}`} sorting={handToolbar} hand={displayedHand} selected={selected} select={selectCard} clearSelection={()=>setSelected([])} l={l}/>:
            <>
              {handToolbar}
              <div className="cc-hand">{displayedHand.map(c=><CardFace key={c} card={c} differentiateJoker={current.game==='doudizhu'} selected={selected.includes(c)} onClick={()=>selectCard(c)}/>)}</div>
            </>)}
          {current.turn===current.self&&<p className="cc-hand-hint">{l('カードを選ぶと、そのカードでできる操作を表示します。','Select a card to filter the actions you can take with it.')}</p>}
          {current.game==='pokerbull'&&<label>{l('宣言する役','Claim category')}<select value={bullType} onChange={e=>setBullType(Number(e.target.value))}><option value={-1}>{l('すべて','All')}</option>{[0,1,2,3,4,5,6].map(type=><option key={type} value={type}>{bullLabel(BULL_CLAIMS.findIndex(c=>c.type===type),languageMode==='ENGLISH').split(' ')[0]}</option>)}</select></label>}
          <div className="cc-actions">
            {recommended&&current.turn===current.self&&actionPages>1&&<>
              <button type="button" className="cc-recommended-page-control" aria-label={l('前の操作候補','Previous actions')} disabled={currentActionPage===0} onClick={()=>setActionPage(p=>Math.max(0,p-1))}>‹ {currentActionPage+1}/{actionPages}</button>
              <button type="button" className="cc-recommended-page-control" aria-label={l('次の操作候補','Next actions')} disabled={currentActionPage+1>=actionPages} onClick={()=>setActionPage(p=>Math.min(actionPages-1,p+1))}>{currentActionPage+1}/{actionPages} ›</button>
            </>}
            {recommended&&current.turn===current.self&&recommended.selectionCommands?.map((cmd,i)=><button type="button" key={'selected-command-'+i} className="cc-primary" disabled={selected.length<cmd.min||selected.length>cmd.max||recommendedExtensionFor(current.game)?.selectionValid?.(current,{...cmd.action,cards:[...selected]})===false} onClick={()=>send({...cmd.action,cards:[...selected]} as Action)}>{recommendedText(cmd.label,l,languageMode==='HIRAGANA')} · {selected.length}</button>)}
            {(['cassino','royalcassino'].includes(current.game))&&current.turn===current.self&&captureValid&&(captureSelection.cards?.length??0)>1&&<button className="cc-primary" disabled={!captureValid} onClick={()=>send(captureSelection)}>{l('選んだ場札を獲得','Capture selection')}</button>}
            {(['cassino','royalcassino'].includes(current.game))&&current.turn===current.self&&[...new Set(current.players[current.self].hand.flatMap(card=>casinoValues(current,card)))].map(value=>({type:'build' as const,cards:captureSelection.cards,value})).filter(a=>casinoBuildValid(current,a)).map(a=><button key={`custom-build-${a.value}`} onClick={()=>send(a)}>{l('選択札でビルド','Build selection')} → {a.value}</button>)}
            {current.game==='doubt'&&current.phase==='play'&&current.turn===current.self&&selected.length>0?
              <button className="cc-primary" onClick={()=>send({type:'play',cards:selected})}>{l('このカードで宣言','Play these cards')} {current.claim} × {selected.length}</button>:
              actionList.map(a=><button key={actionKey(a)} onClick={()=>send(a)}>{actionLabel(a,current)}</button>)}
          </div>
        </div>}
      {(current.phase==='result'||current.phase==='round')&&<section className="cc-result"><h2>{current.resultReason==='draw'?l('引き分け','Draw'):current.resultReason==='repetition'?l('同じ状態が繰り返されたため引き分け','Repeated position: draw'):current.resultReason==='hostEnded'?l('ホストが対戦を終了しました','The host ended the match'):current.phase==='result'?current.winners.includes(current.self)?l('おめでとう！','Congratulations!'):l('対戦結果','Results'):l('今回の結果','Deal complete')}</h2><div className="cc-result-standings">{[...current.players].sort((a,b)=>b.score-a.score).map(p=><div key={p.id}><Face hero={p.hero}/><span>{p.name}</span><strong>{current.game==='golf'?-p.score:p.score}</strong></div>)}</div><div className="cc-result-actions">{host&&<button className="cc-primary" onClick={()=>current.phase==='round'?send({type:'next'}):room.current?.rematch()}>{current.phase==='round'?l('次の配札へ','Next deal'):l('別のゲームを選ぶ','Choose another game')}</button>}<button onClick={leave}>{packet?.code?l('部屋を出る','Leave room'):l('クラブに戻る','Return to club')}</button></div>{!host&&current.phase==='result'&&<p role="status">{l('ホストが次のゲームを選ぶとルームに戻ります。','When the host chooses another game, you will return to the room.')}</p>}</section>}
    </section>}
    {practiceDialog&&<div className="cc-modal" role="dialog" aria-modal="true" aria-label={practiceDialog==='new'?l('新しいCPU戦','New CPU match'):l('保存の上書き','Replace saved match')} onKeyDown={e=>{if(e.key==='Escape')setPracticeDialog(null);}}><section className="cc-panel cc-practice-dialog"><h1>{practiceDialog==='new'?l('新しいCPU戦を始めますか？','Start a new CPU match?'):l('保存したCPU戦を上書きしますか？','Replace the saved CPU match?')}</h1><p>{practiceDialog==='new'?l('以前の保存は残ります。新しい対戦を保存する時に上書きを選べます。','The existing save is kept. You can choose whether to replace it when saving the new match.'):l('以前の保存を置き換え、今の対戦を中断します。','Replace the earlier save and pause the current match.')}</p><div><button autoFocus onClick={()=>setPracticeDialog(null)}>{l('キャンセル','Cancel')}</button><button className="cc-primary" onClick={()=>{const dialog=practiceDialog;setPracticeDialog(null);if(dialog==='new')void open('practice');else saveAndLeave(true);}}>{practiceDialog==='new'?l('新しく開始','Start new'):l('上書きして保存','Save and replace')}</button></div></section></div>}
    {preMatchTutorial&&tutorial&&<CardClubTutorial key={game} game={game} title={title(game)} languageMode={languageMode} onClose={()=>setTutorial(false)}/>}
    {rules&&<div className="cc-modal" role="dialog" aria-modal="true" aria-label={l('遊び方','Rules')}><section className="cc-panel"><button onClick={()=>setRules(false)}>{l('閉じる','Close')} ×</button><h1>{title(rulesGame)}</h1><p>{l(definition(rulesGame).rule,definition(rulesGame).englishRule)}</p>{!localMatch&&<p>{l('CPUの空席補充と、オンラインでの友達との対戦に対応。接続が切れた参加者の席はCPUが引き継ぎます。','Empty seats use CPU players. Play online with friends; disconnected guests are replaced by CPU players.')}</p>}<a href={referenceGame(rulesGame)?.source} target="_blank" rel="noreferrer">{l('参考ルール（ゲームファーム）','Reference rules (Gamefarm)')} ↗</a></section></div>}
  </main>;
}
