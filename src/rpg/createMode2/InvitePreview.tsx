import React, { useId } from 'react';
import { ArrowLeft, ArrowRight, Blocks, Flag, Shield, Swords, Users, Mountain, Compass } from 'lucide-react';
import type { LanguageMode } from '../../types';
import { parseInvitePreview } from './invitePreviewData';
import './invitePreview.css';

type Copy = readonly [ja: string, en: string, hi: string];
const text = {
  invite:['クリエイトモードの招待','Create Mode invite','クリエイトモードの しょうたい'],
  kind:{
    build:['建築・探索','Build and explore','けんちく・たんさく'],
    race:['ゴール競争','Race to the goal','ゴールきょうそう'],
    pvp:['プレイヤー対戦','Player battles','プレイヤーたいせん'],
    'last-standing':['勝ち抜き戦','Last player standing','かちぬきせん'],
    survival:['サバイバル','Survival','サバイバル'],
    arena:['アリーナ','Arena','アリーナ'],
    team:['チーム戦','Team match','チームせん'],
    cooperative:['協力','Co-op','きょうりょく'],
    custom:['カスタム','Custom','カスタム'],
  },
  status:{
    open:['参加受付中','Open to join','さんか うけつけちゅう'],
    full:['満室','Room full','まんしつ'],
    closed:['受付終了','Room closed','うけつけ しゅうりょう'],
  },
  detail:{
    open:['ルールを確認してから参加できます。','Review the rules before joining.','ルールを みてから さんかできます。'],
    full:['空きができたら、招待を開き直してください。','Open the invite again when a seat becomes available.','あきが できたら、しょうたいを ひらきなおしてください。'],
    closed:['この部屋にはもう参加できません。','This room is no longer accepting players.','この へやには もう さんかできません。'],
  },
  material:{
    infinite:['無限','Unlimited','むげん'],
    gather:['現地調達','Gather in the world','げんち ちょうたつ'],
    starter:['開始時に配布','Starter supplies','はじめに もらう'],
  },
  race:{
    off:['なし','None','なし'],
    first:['最初に着いた人が勝ち','First to finish wins','さいしょに ついた ひとが かち'],
    all:['全員の到着順を記録','Record each finish','みんなの とうちゃくじゅんを きろく'],
  },
  combat:{
    off:['なし','Off','なし'],
    pvp:['あり','Allowed','あり'],
    'last-standing':['最後の一人が勝ち','Last player wins','さいごの ひとりが かち'],
  },
  invalid:['招待情報を確認できません','Could not verify this invite','しょうたいを かくにんできません'],
  retry:['招待を開き直すか、ホストに確認してください。','Open the invite again or check with the host.','しょうたいを ひらきなおすか、ホストに きいてください。'],
  rules:['ゲームのルール','Game rules','ゲームの ルール'],
  materials:['素材','Materials','そざい'],
  fly:['飛行','Flight','ひこう'],
  build:['建築','Building','けんちく'],
  break:['破壊','Breaking blocks','ブロックを こわす'],
  goal:['ゴール','Goal','ゴール'],
  pvp:['対戦','Combat','たいせん'],
  yes:['できる','Allowed','できる'],
  no:['できない','Not allowed','できない'],
  members:['参加人数','Players','さんか にんずう'],
  join:['この部屋に参加','Join this room','この へやに さんか'],
  back:['戻る','Back','もどる'],
} as const;

const icons = {build:Blocks,race:Flag,pvp:Swords,'last-standing':Shield,survival:Mountain,arena:Swords,team:Users,cooperative:Users,custom:Compass} as const;

export default function InvitePreview({ preview, languageMode, onJoin, onClose }: {
  preview: unknown;
  languageMode: LanguageMode;
  onJoin?: () => void;
  onClose?: () => void;
}) {
  const heading = useId();
  const lang = languageMode === 'ENGLISH' ? 1 : languageMode === 'HIRAGANA' ? 2 : 0;
  const t = (label: Copy) => label[lang];
  const data = parseInvitePreview(preview);
  if (!data) return <section className="cm2-invite-preview" data-invite-status="invalid" aria-labelledby={heading}>
    <div className="cm2-invite-identity">
      <span className="cm2-invite-eyebrow">{t(text.invite)}</span>
      <h2 id={heading}>{t(text.invalid)}</h2>
      <p role="status">{t(text.retry)}</p>
      {onClose && <button type="button" className="cm2-invite-back" onClick={onClose}><ArrowLeft aria-hidden="true" size={18}/>{t(text.back)}</button>}
    </div>
  </section>;

  const {name,kind,players,capacity,status,rules} = data;
  const Icon = icons[kind];
  const yesNo = (value: boolean) => t(value ? text.yes : text.no);
  const rows = [
    [text.materials,t(text.material[rules.materials])],
    [text.fly,yesNo(rules.allowFlight)],
    [text.build,yesNo(rules.allowBuild)],
    [text.break,yesNo(rules.allowBreak)],
    [text.goal,t(text.race[rules.goal])],
    [text.pvp,t(text.combat[rules.combat])],
  ] as const;
  return <section className="cm2-invite-preview" data-invite-status={status} aria-labelledby={heading}>
    <header className="cm2-invite-identity">
      <span className="cm2-invite-eyebrow">{t(text.invite)}</span>
      <div className="cm2-invite-crest" aria-hidden="true"><Icon size={24}/></div>
      <span className="cm2-invite-kind">{t(text.kind[kind])}</span>
      <h2 id={heading}><bdi>{name}</bdi></h2>
      <div className="cm2-invite-seats">
        <span><Users size={16} aria-hidden="true"/> {t(text.members)}</span>
        <strong>{players} <span>/</span> {capacity}</strong>
      </div>
    </header>
    <div className="cm2-invite-details">
      <h3>{t(text.rules)}</h3>
      <dl>{rows.map(([label,value])=><div key={label[0]}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl>
      <div className="cm2-invite-status" role="status"><strong>{t(text.status[status])}</strong><p>{t(text.detail[status])}</p></div>
      {(onJoin || onClose) && <footer className="cm2-invite-actions">
        {onClose && <button type="button" className="cm2-invite-back" onClick={onClose}><ArrowLeft aria-hidden="true" size={18}/>{t(text.back)}</button>}
        {onJoin && <button type="button" className="cm2-invite-join" disabled={status !== 'open'} onClick={onJoin}>{t(text.join)}<ArrowRight aria-hidden="true" size={18}/></button>}
      </footer>}
    </div>
  </section>;
}
