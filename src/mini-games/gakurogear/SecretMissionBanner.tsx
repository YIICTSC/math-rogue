import React from 'react';
import {ArrowRight,ScanLine} from 'lucide-react';
import {assetUrl} from '../../utils/assetPaths';
import {TITLE} from '../secret-mission/rules';
import type {LanguageMode} from '../../types';
import './secretMissionBanner.css';

export default function SecretMissionBanner({language,buttonRef,onOpen}:{
  language:LanguageMode; buttonRef:React.Ref<HTMLButtonElement>; onOpen:()=>void;
}) {
  const L=(ja:string,en:string,hi:string)=>language==='ENGLISH'?en:language==='HIRAGANA'?hi:ja;
  const title=L(TITLE,'Learning Rogue SECRET MISSION','がくしゅうローグ SECRET MISSION');
  return <button type="button" ref={buttonRef} className="vr-secret-banner" aria-label={title}
    onClick={onOpen}>
    <img className="vr-secret-banner-art" src={assetUrl('sprites/backgrounds/mini-games/secret-mission/vr-classified.webp')} alt="" aria-hidden="true" width="1200" height="400" fetchPriority="high"/>
    <span className="vr-secret-banner-copy">
      <span className="vr-secret-banner-kicker"><ScanLine size={15} aria-hidden="true"/>{L('VR特別モード','VR SPECIAL MODE','VR とくべつモード')}</span>
      <span className="vr-secret-banner-title" translate="no">SECRET MISSION</span>
      <span className="vr-secret-banner-note">{L('任務を進め、裏切り者を見つけよう','Complete missions. Find the infiltrators.','にんむを すすめて、うらぎりものを みつけよう')}</span>
    </span>
    <span className="vr-secret-banner-enter" aria-hidden="true"><ArrowRight size={21}/></span>
  </button>;
}
