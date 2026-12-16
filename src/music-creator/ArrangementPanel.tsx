import React,{useMemo,useState} from 'react';
import {arrangeSong,arrangementSourceBars,ARRANGEMENT_ROLES,canArrangeInstrument,DEMO_SOURCE,inferArrangementScale,MAX_SOURCE_BARS,
 melodyForArrangement,melodyTracks,type ArrangementInstruments,type ArrangementRole,type ArrangementScale,type ArrangementPlan} from './arrangement';
import {INSTRUMENTS, type Instrument, type MusicProject} from './project';
import {instrumentName} from './instrumentVoices';
import {buildMeterTimeline,locateMeterStep} from './meter';
import './arrangement.css';

type Language=0|1|2;
const roleLabels:Record<ArrangementRole,readonly [string,string,string]>={
 harmony:['和音','Harmony','わおん'],bass:['ベース','Bass','ベース'],rhythm:['リズム','Rhythm','リズム'],counter:['対旋律','Countermelody','かさねる メロディ'],
};
const pitches=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const initial:ArrangementInstruments={harmony:'grand-piano',bass:'upright-bass',rhythm:'drums'};
interface Props {
 project:MusicProject;language:Language;trackId:string;scale?:ArrangementScale|null;working:boolean;
 onCreate:(plan:ArrangementPlan,fromDemo:boolean)=>void;
}
export default function ArrangementPanel({project,language,trackId,scale,working,onCreate}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][language];
 const melody=useMemo(()=>melodyTracks(project),[project]);
 const [id,setId]=useState(()=>melody.find(t=>t.id===trackId)?.id??melody[0]?.id??DEMO_SOURCE);
 const selected=id===DEMO_SOURCE||melody.some(t=>t.id===id)?id:melody[0]?.id??DEMO_SOURCE;
 const demo=selected===DEMO_SOURCE;
 const firstBar=(entry:string)=>{
  const first=melody.find(t=>t.id===entry)?.notes.reduce((step,n)=>Math.min(step,n.step),Infinity);
  return first!==undefined?locateMeterStep(buildMeterTimeline(project),first)?.bar??0:0;
 };
 const [sourceStart,setSourceStart]=useState(()=>firstBar(selected));
 const start=demo?0:Math.min(project.bars-1,Number.isFinite(sourceStart)?Math.max(0,sourceStart):0);
 const limit=Math.min(MAX_SOURCE_BARS,project.bars-start);
 const [sourceLength,setSourceLength]=useState(MAX_SOURCE_BARS);
 const span=demo?4:Math.min(sourceLength,limit);
 const [instruments,setInstruments]=useState<ArrangementInstruments>(initial);
 const notes=useMemo(()=>melodyForArrangement(project,selected,start,span),[project,selected,start,span]);
 const sourceMeters=arrangementSourceBars(project,selected,start,span).map(({meter})=>meter.numerator+'/'+meter.denominator);
 const effective=scale??(notes.length?inferArrangementScale(notes):null);
 const chosen=ARRANGEMENT_ROLES.filter(role=>canArrangeInstrument(role,instruments[role]));
 const choose=(next:string)=>{
  setId(next);
  setSourceStart(firstBar(next));
 };
 const create=()=>{
  const subject=demo?L('ひかりの小道','Path of Light','ひかりの こみち'):project.name.trim()||L('名前のない曲','Untitled song','なまえの ない きょく');
  const suffix=L('（編曲）',' (Arrangement)','（へんきょく）');
  const labels=Object.fromEntries(ARRANGEMENT_ROLES.map(role=>[role,roleLabels[role][language]])) as Record<ArrangementRole,string>;
  const plan=arrangeSong(project,{melodyTrackId:selected,startBar:start,sourceBars:span,instruments,scale},
   {song:subject.slice(0,Math.max(1,40-suffix.length))+suffix,melody:L('主旋律','Melody','メロディ'),roles:labels});
  if(plan)onCreate(plan,demo);
 };
 return <div className="ms-form ms-auto-arrange" data-music-arrangement>
  <header><p className="ms-arrange-kicker">ARRANGEMENT STUDIO</p><h3>{L('メロディから自動編曲','Arrange a melody','メロディから きょくを つくる')}</h3>
   <p>{L('選んだメロディをもとに、伴奏と曲の流れを作ります。元の曲とは別に開くので、あとから自由に直せます。','Build an accompaniment and a song structure from a melody. The arrangement opens as a separate, editable song.','メロディに ばんそうを つけて、べつの きょくを つくるよ。あとから じゆうに なおせるよ。')}</p>
  </header>
  <div className="ms-arrange-source">
   <label>{L('メロディのもと','Melody source','もとの メロディ')}<select data-arrange-source disabled={working} value={selected} onChange={e=>choose(e.currentTarget.value)}>
    {melody.map(t=><option key={t.id} value={t.id}>{t.name||instrumentName(t.instrument,language)} · {instrumentName(t.instrument,language)}</option>)}
    <option value={DEMO_SOURCE}>{L('見本：ひかりの小道','Demo: Path of Light','みほん：ひかりの こみち')}</option>
   </select></label>
   {!demo&&<><label>{L('開始小節','First bar','はじめの しょうせつ')}<select data-arrange-start disabled={working} value={start} onChange={e=>setSourceStart(Number(e.currentTarget.value))}>
    {Array.from({length:project.bars},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>
    <label>{L('使う小節数','Bars to use','つかう しょうせつの かず')}<select data-arrange-length disabled={working} value={span} onChange={e=>setSourceLength(Number(e.currentTarget.value))}>
     {Array.from({length:limit},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label></>}
  </div>
  {!demo&&<p>{L('長いメロディは一度に10小節まで。選んだ範囲の末尾で長音を切り、元曲のノートには手を加えません。','Use up to 10 bars per arrangement. Notes crossing the selected end are trimmed in the copy only.','いちどに 10しょうせつまで。おわりを はみだす おとは コピーだけ みじかくするよ。もとの きょくは そのまま。')}</p>}
  <div className="ms-arrange-roles">{ARRANGEMENT_ROLES.map(role=><label key={role}>{roleLabels[role][language]}
   <select data-arrange-role={role} disabled={working} value={instruments[role]??''} onChange={e=>{
    const value=e.currentTarget.value;setInstruments(choices=>({...choices,[role]:value?value as Instrument:undefined}));
   }}>
    <option value="">{L('なし','None','なし')}</option>
    {INSTRUMENTS.filter(t=>canArrangeInstrument(role,t)).map(t=><option key={t} value={t}>{instrumentName(t,language)}</option>)}
   </select></label>)}</div>
  {!demo&&sourceMeters.some(m=>m!=='4/4')&&<p data-arrange-meters>{L('選んだ小節の拍子：','Selected meters: ','えらんだ しょうせつの はくし：')}{sourceMeters.join(' → ')} · {L('主題・展開でこの順に使います。','The theme and development keep this order.','メロディと へんかで この じゅんばんを つかうよ。')}</p>}
  <ol className="ms-arrange-form" aria-label={L('曲の構成','Song form','きょくの ならび')}>
   {[
    [L('イントロ','Intro','はじまり'),2],
    [L('主題','Theme','メロディ'),span],
    [L('展開','Development','へんか'),span],
    [L('終わり','Ending','おわり'),2],
   ].map(([name,bars])=><li key={name}><strong>{name}</strong><small>{bars}{L('小節',' bars','しょうせつ')}</small></li>)}
  </ol>
  <p aria-live="polite" className="ms-arrange-meta">{effective?<>
   {scale?L('選択中の調：','Selected key: ','えらんだ ちょう：'):L('調の推定：','Estimated key: ','ちょうの よそう：')}{pitches[effective.tonic]} {effective.mode==='major'?L('長調','major','ちょうちょう'):L('短調','minor','たんちょう')} · {span*2+4}{L('小節',' bars','しょうせつ')}
  </>:L('この範囲にはメロディがありません。','This range has no melody notes.','ここに メロディが ないよ。')}</p>
  <div className="ms-arrange-bottom">
   <p>{L('元曲は必要に応じて端末に保存します。新しい曲を聴いたあと、曲を保存できます。','The source is saved to this device if needed. Play and edit the new song, then save it when ready.','もとの きょくを のこすよ。あたらしい きょくは きいてから ほぞん できるよ。')}</p>
   <button type="button" className="ms-arrange-create" data-arrange-create disabled={working||notes.length===0||chosen.length===0} onClick={create}>{L('別の曲として作成','Create as a new song','べつの きょくを つくる')}</button>
  </div>
 </div>;
}
