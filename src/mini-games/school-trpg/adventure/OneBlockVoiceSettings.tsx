import React,{useEffect,useState} from 'react';
import {HeroVoiceEditor} from './HeroVoiceEditor';
import {heroVoiceFor,sameFrontierHeroVoice} from './heroVoiceSettings';
import type {IslandAction,IslandSave,OneBlock} from './oneBlockState';
import type {Local} from './ui';
import ScreenDialog from './ScreenDialog';
import './oneBlockVoice.css';

/** The exact W94 editor is shared; One Block has its own save/turn reducer. */
export function OneBlockVoiceSettings({s,t,send,result,close}:{s:OneBlock;t:Local;send:(action:IslandAction)=>boolean;result:IslandSave;close:()=>void}){
 const saved=heroVoiceFor(s.character);
 const [draft,setDraft]=useState(saved),[applied,setApplied]=useState(false);
 useEffect(()=>{setDraft(heroVoiceFor(s.character));},[s.id,s.character.voice,s.character.portrait]);
 const changed=!sameFrontierHeroVoice(saved,draft);
 return <ScreenDialog title={t(['主人公の声設定','Hero voice settings','しゅじんこうの こえせってい'])} t={t} close={close}>
  <HeroVoiceEditor value={draft} portrait={s.character.portrait} t={t} onChange={value=>{setDraft(value);setApplied(false);}}/>
  <button className="sa-primary sa-hero-voice-save" type="button" disabled={!changed} onClick={()=>{if(send({type:'hero-voice',voice:draft,revision:s.revision}))setApplied(true);}}>
   {t(['声設定を保存','Save voice settings','こえの せっていを ほぞん'])}
  </button>
  {applied&&<p aria-live="polite" role="status" className="sa-hint">{result==='saved'?t(['声設定を保存しました。','Voice settings saved.','こえの せっていを ほぞんしたよ。']):t(['声を変更しましたが、保存は未完了です。','Voice applied, but the save is not complete.','こえは かわったけど、ほぞん できていないよ。'])}</p>}
 </ScreenDialog>;
}
