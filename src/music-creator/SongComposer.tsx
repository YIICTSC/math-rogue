import React,{useState} from 'react';
import {COMPOSE_GENRES,COMPOSE_THEMES,COMPOSE_ROLES,MIN_COMPOSE_BARS,composeGenre,composeTheme,composePalette,composeForm,composeSong,
 type ComposeGenre,type ComposeTheme,type ComposeRole} from './composeSong';
import {INSTRUMENTS,MAX_BARS,type Instrument,type MusicProject} from './project';
import {instrumentName,isDrumInstrument} from './instrumentVoices';
import './songComposer.css';

type Language=0|1|2;
type Choices=Partial<Record<ComposeRole,Instrument|''>>;
const roles={melody:['主旋律','Melody','メロディ'],harmony:['和音','Harmony','わおん'],bass:['ベース','Bass','ベース'],rhythm:['リズム','Rhythm','リズム']} as const;
const formLabels={intro:['イントロ','Intro','はじまり'],theme:['主題','Theme','メロディ'],development:['展開','Development','へんか'],ending:['終わり','Ending','おわり']} as const;
const instruments=INSTRUMENTS.filter(i=>i!=='recording');
export default function SongComposer({language,working,onCreate}:{language:Language;working:boolean;onCreate:(project:MusicProject)=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][language];
 const [genre,setGenre]=useState<ComposeGenre>('pop');
 const [theme,setTheme]=useState<ComposeTheme>('bright');
 const [bars,setBars]=useState(12);
 const [voices,chooseVoices]=useState<Choices>({});
 const palette=composePalette(genre);
 const description=composeGenre(genre);
 const meter=description.meter??{numerator:4,denominator:4};
 const create=()=>{
   if(working)return;
   const seed=globalThis.crypto?.getRandomValues(new Uint32Array(1))[0]??Date.now();
   const roleNames=Object.fromEntries(COMPOSE_ROLES.map(role=>[role,roles[role][language]])) as Record<ComposeRole,string>;
   const song=composeTheme(theme).label[language]+' · '+description.label[language];
   onCreate(composeSong({genre,theme,bars,voices,seed},{song,roles:roleNames}));
 };
 return <div className="ms-form ms-song-composer" data-music-composer>
   <header><h3>{L('ジャンルから一曲作る','Compose a whole song','ジャンルから 1きょく つくる')}</h3>
   <p>{L('メロディーがなくても大丈夫。選んだジャンルとテーマで、主旋律から伴奏まで新しく作ります。','Start without a melody. Your genre and theme guide a new melody and accompaniment.','メロディが なくても だいじょうぶ。えらんだ ジャンルで、メロディと ばんそうを つくるよ。')}</p></header>
   <div className="ms-compose-fields">
     <label>{L('ジャンル','Genre','ジャンル')}<select data-compose-genre disabled={working} value={genre} onChange={e=>{setGenre(e.currentTarget.value as ComposeGenre);chooseVoices({});}}>
       {COMPOSE_GENRES.map(id=><option key={id} value={id}>{composeGenre(id).label[language]}</option>)}
     </select></label>
     <label>{L('テーマ','Theme','テーマ')}<select data-compose-theme disabled={working} value={theme} onChange={e=>setTheme(e.currentTarget.value as ComposeTheme)}>
       {COMPOSE_THEMES.map(id=><option key={id} value={id}>{composeTheme(id).label[language]}</option>)}
     </select></label>
     <label>{L('長さ（小節）','Length in bars','ながさ（しょうせつ）')}<select data-compose-bars disabled={working} value={bars} onChange={e=>setBars(+e.currentTarget.value)}>
       {Array.from({length:MAX_BARS-MIN_COMPOSE_BARS+1},(_,i)=><option key={i}>{i+MIN_COMPOSE_BARS}</option>)}
     </select></label>
   </div>
   <p className="ms-compose-info">{meter.numerator}/{meter.denominator} · {L('ジャンルに合わせてテンポとリズムを設定','Tempo and rhythm follow the genre','ジャンルに あわせて はやさと リズムが きまるよ')}</p>
   <ol className="ms-arrange-form" aria-label={L('曲の構成','Song form','きょくの ならび')}>
     {composeForm(bars).map(({part,bars:count})=><li key={part}><strong>{formLabels[part][language]}</strong><small>{count}{L('小節',' bars','しょうせつ')}</small></li>)}
   </ol>
   <details className="ms-compose-voices">
     <summary>{L('使う楽器を変更','Choose instruments','がっきを えらぶ')}</summary>
     <div className="ms-compose-fields">
       {COMPOSE_ROLES.map(role=><label key={role}>{roles[role][language]}<select data-compose-voice={role} disabled={working} value={voices[role]??'auto'}
         onChange={e=>{const value=e.currentTarget.value;chooseVoices(old=>({...old,[role]:value==='auto'?undefined:value as Instrument|''}));}}>
         <option value="auto">{palette[role]?L('おまかせ','Auto','おまかせ')+' · '+instrumentName(palette[role]!,language):L('おまかせ（なし）','Auto (none)','おまかせ（なし）')}</option>
         {role!=='melody'&&<option value="">{L('なし','None','なし')}</option>}
         {instruments.filter(i=>isDrumInstrument(i)===(role==='rhythm')).map(i=><option key={i} value={i}>{instrumentName(i,language)}</option>)}
       </select></label>)}
     </div>
   </details>
   <div className="ms-compose-submit"><p>{L('作るたびに別の案になります。元の曲は残ります。','Each creation is a new variation. Your current song is kept.','つくるたびに ちがう きょくに なるよ。もとの きょくも のこるよ。')}</p>
   <button type="button" data-compose-create disabled={working} onClick={create}>{L('新しい曲を作る','Create a new song','あたらしい きょくを つくる')}</button></div>
 </div>;
}
