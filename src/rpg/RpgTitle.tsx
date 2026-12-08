import type {LocalEarthDraft} from './earthWorld/localWorld';
import React, { lazy, Suspense, useEffect, useState } from 'react';
import GameTitleScreen from '../mini-games/shared/GameTitleScreen';
import type { LanguageMode } from '../types';
import { assetUrl } from '../utils/assetPaths';
import { trans } from '../utils/textUtils';
import MenuSelection from './MenuSelection';
import MiniGameLab from './MiniGameLab';
import LocalWorldDeleteDialog from './LocalWorldDeleteDialog';
import RpgSettings from './RpgSettings';
import type { RpgStartIntent } from './creative';
import { useRpgMusic } from './music';
import { copy } from './town/catalog';
import { readWorldSave, type RpgWorldSave } from './worldSave';
import {pendingEarthTravel} from './earthWorld/regionTravel';
import type {EarthDraft} from './earthWorld/atlas';

const EarthWorldMenu=lazy(()=>import('./earthWorld/EarthWorldMenu'));

type Props = {
  languageMode: LanguageMode;
  onNew: (mode: RpgStartIntent, earth?: EarthDraft) => void;
  onContinue: (save: RpgWorldSave) => void;
  onNewLocal?: (draft: LocalEarthDraft) => void;
  onClose: () => void;
  debugEnabled?: boolean;
};

export default function RpgTitle({languageMode,onNew,onContinue,onNewLocal,onClose,debugEnabled=false}:Props) {
  const t=(s:string)=>trans(s,languageMode);
  const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
  const [settings,setSettings]=useState(false);
  const [lab,setLab]=useState(false);
  const [earth,setEarth]=useState(()=>!!pendingEarthTravel());
  const [workshop,setWorkshop]=useState(false);
  const [workshopDelete,setWorkshopDelete]=useState(false);
  const [workshopStatus,setWorkshopStatus]=useState('');
  const [save,setSave]=useState<RpgWorldSave|null>(null);
  const [creative,setCreative]=useState<RpgWorldSave|null>(null);
  const [loading,setLoading]=useState(true);
  const [creativeLoading,setCreativeLoading]=useState(true);
  const [error,setError]=useState(false);
  const [creativeError,setCreativeError]=useState(false);

  useEffect(()=>{
    let live=true;
    readWorldSave().then(value=>{if(live)setSave(value);})
      .catch(()=>{if(live)setError(true);}).finally(()=>{if(live)setLoading(false);});
    readWorldSave('creative').then(value=>{if(live)setCreative(value);})
      .catch(()=>{if(live)setCreativeError(true);}).finally(()=>{if(live)setCreativeLoading(false);});
    return()=>{live=false;};
  },[]);

  useRpgMusic(earth||lab&&debugEnabled?null:'title',10,'title');
  if(earth)return <Suspense fallback={<button onClick={()=>setEarth(false)}>{L('戻る','Back','もどる')}</button>}><EarthWorldMenu languageMode={languageMode} onClose={()=>setEarth(false)} onLaunch={onContinue} onNewLocal={onNewLocal} onJoin={()=>onNew('join')} onStart={(draft,online)=>onNew(online||draft.server?'online':'creative',draft)}/></Suspense>;
  if(lab&&debugEnabled)return <MiniGameLab languageMode={languageMode} onClose={()=>setLab(false)}/>;

  const finished=save?.world.ended&&save.world.endReason!=='clear';
  const title=t('異世界転生したら学力で無双した件');
  const subtitle=t('学習ローグRPG');
  const workshopTitle=L('クリエイトモード','Create Mode','クリエイトモード');
  if(workshop)return <>
    <MenuSelection/>
    <GameTitleScreen kind="rpg" title={workshopTitle} subtitle={subtitle}
      languageMode={languageMode} backLabel={L('RPGタイトルへ','RPG title','RPGタイトルへ')} onClose={()=>{setWorkshop(false);setWorkshopStatus('');}}
      backdrop={<img src={assetUrl('sprites/rpg/title/frontier.webp')} alt=""/>}
      actions={[...(creative?[
        {label:L('再開','Resume','さいかい'),disabled:creativeLoading,onClick:()=>{
          setCreativeLoading(true);
          void readWorldSave('creative').then(value=>{
            setCreative(value);
            if(value)onContinue(value);
            else setWorkshopStatus(L('保存データがありません。','No saved world found.','ほぞんデータがありません。'));
          }).catch(()=>setWorkshopStatus(L('保存データを開けませんでした。','Could not open the saved world.','ほぞんデータをひらけませんでした。')))
          .finally(()=>setCreativeLoading(false));
        }},
        {label:L('保存データを削除','Delete save','ほぞんデータをけす'),disabled:creativeLoading,onClick:()=>setWorkshopDelete(true)},
      ]:[{label:L('はじめから','Start new','はじめから'),disabled:creativeLoading||creativeError,onClick:()=>onNew('creative')}]),
        {label:L('オンラインの部屋を作る','Create an online room','オンラインのへやをつくる'),onClick:()=>onNew('creative-online')},
        {label:L('招待に参加する','Join with an invite','しょうたいにさんかする'),onClick:()=>onNew('join')},
      ]}>
      {creative&&<><strong>{creative.world.players[creative.selfId].name}</strong>
        <span>{new Date(creative.savedAt).toLocaleString(languageMode==='ENGLISH'?'en-US':'ja-JP')}</span></>}
      {creativeError&&<p role="status">{L('クリエイトモードの保存データを読み込めませんでした。','The Create Mode save could not be loaded.','クリエイトモードの ほぞんデータを よみこめませんでした。')}</p>}
      {workshopStatus&&<p role="status">{workshopStatus}</p>}
    </GameTitleScreen>
    {workshopDelete&&creative&&<LocalWorldDeleteDialog languageMode={languageMode} slot="creative" savedAt={creative.savedAt}
      name={workshopTitle+' · '+creative.world.players[creative.selfId].name}
      onClose={()=>setWorkshopDelete(false)} onDeleted={()=>{setWorkshopDelete(false);setCreative(null);setWorkshopStatus(L('クリエイトモードの保存データを削除しました。','Create Mode save deleted.','クリエイトモードの ほぞんデータを けしました。'));}}/>}
  </>;

  return <>
    <MenuSelection/>
    {settings&&<RpgSettings languageMode={languageMode} onClose={()=>setSettings(false)}/>}
    <GameTitleScreen kind="rpg" title={title} subtitle={subtitle}
      logo={<img src={assetUrl('sprites/rpg/title/logo.webp')} alt={title+' · '+subtitle}/>}
      languageMode={languageMode} onClose={onClose}
      backdrop={<img src={assetUrl('sprites/rpg/title/frontier.webp')} alt=""/>}
      actions={[
        {label:'ひとりで遊ぶ',onClick:()=>onNew('solo')},
        {label:'続きから',disabled:loading||!save||finished,onClick:()=>save&&onContinue(save)},
        {label:L('クリエイトモード','Create Mode','クリエイトモード'),onClick:()=>setWorkshop(true)},
        {label:'オンラインで遊ぶ',onClick:()=>onNew('online')},
        {label:'招待に参加する',onClick:()=>onNew('join')},
        {label:'RPG設定',onClick:()=>setSettings(true)},
        {label:L('地球ワールド 2.0 β','Earth World 2.0 Beta','ちきゅうワールド 2.0 ベータ'),onClick:()=>setEarth(true)},
        ...(debugEnabled?[{label:'ゲーム家具の練習室',onClick:()=>setLab(true)}]:[]),
      ]}>
      {error?t('保存データを読み込めませんでした。'):loading?t('保存データを確認中…'):save?<>
        <strong>{save.world.players[save.selfId].name}</strong>
        <span>{new Date(save.savedAt).toLocaleString(languageMode==='ENGLISH'?'en-US':'ja-JP')}</span>
        <span>{t('戦闘勝利')} {save.world.players[save.selfId].completedBattles} · {t('家')} {save.world.life.houses.length}</span>
      </>:t('この端末に保存した冒険はまだありません。')}
      {finished&&<p>{t('この冒険は終了しました。新しい冒険を始めましょう。')}</p>}
      {creativeError&&<p>{L('クリエイトモードの保存データを読み込めませんでした。','The Create Mode save could not be loaded.','クリエイトモードのほぞんデータをよみこめませんでした。')}</p>}
      <p>{t('ひとり用ワールドは自動保存。制限時間なしで遊べます。')}</p>
    </GameTitleScreen>
  </>;
}
