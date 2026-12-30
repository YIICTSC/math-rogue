import React from 'react';
import { Dice5 } from 'lucide-react';
import type { LanguageMode } from '../../../types';
import { assetUrl } from '../../../utils/assetPaths';
import {individualResidentArt,individualResidentUrl} from './residentIndividualArt';
import { FOES, RESIDENT_ROLE_IDS, STATS, creatureArt, text, type ResidentRole, type Text } from './content';
import { FORMATION_IDS, FORMATIONS } from './journeyState';
import type { Action, Adventure, Check } from './state';

export type Local = (copy: Text) => string;
export const copyFor =
  (language: LanguageMode): Local =>
  (copy) =>
    text(language, copy);
export type Send = (action: Action) => boolean;
export const art = (asset: string) => assetUrl('sprites/school-adventure/' + asset + '.webp');
export const atlasUrl = (asset: string) => assetUrl('sprites/school-adventure/' + asset + '-atlas.png');
export const atlasPosition = (index: number) => (index % 3) * 50 + '% ' + Math.floor(index / 3) * 100 + '%';

export function FormationChoice({ s, t, send }: { s: Adventure; t: Local; send: Send }) {
  return (
    <div className="sa-formation">
      <label className="sa-field"><span>{t(['戦闘の方針', 'Combat formation', 'せんとうの ほうしん'])}</span>
        <select value={s.journey.formation} onChange={(event) => send({ type: 'formation', id: event.target.value as typeof s.journey.formation })}>
          {FORMATION_IDS.map((id) => <option key={id} value={id}>{t(FORMATIONS[id].name)}</option>)}
        </select>
      </label>
      <small>{t(FORMATIONS[s.journey.formation].hint)}</small>
    </div>
  );
}
export function ResidentPortrait({ role, residentId }: { role: ResidentRole; residentId?: string }) {
  const individual=individualResidentArt(residentId,role);
  if(individual)return <span className="sa-portrait sa-resident-portrait" data-resident-portrait={individual.id} aria-hidden="true" style={{backgroundImage:'url("'+individualResidentUrl(individual.file)+'")',backgroundSize:'400% 400%',backgroundPosition:'16.6667% 0%'}}/>;
  return <span className="sa-portrait sa-resident-portrait" aria-hidden="true" style={{
    backgroundImage: 'url("' + atlasUrl('residents') + '")',
    backgroundPosition: atlasPosition(RESIDENT_ROLE_IDS.indexOf(role)),
  }} />;
}

export function CompanionPortrait({ s, id, role }: { s: Adventure; id: string; role?: ResidentRole }) {
  const friend = s.friends[id];
  const creature = friend?.creature === undefined ? undefined : FOES[friend.creature];
  return creature
    ? <img className="sa-portrait sa-creature-portrait" src={art(creatureArt(creature))} alt="" decoding="async" />
    : <ResidentPortrait role={role ?? friend?.resident.role ?? 'keeper'} residentId={id} />;
}

const OUTCOMES = {
  critical: ['大成功', 'Critical success', 'だいせいこう'],
  success: ['成功', 'Success', 'せいこう'],
  partial: ['惜しい', 'Partial', 'おしい'],
  fail: ['失敗', 'Setback', 'しっぱい'],
} satisfies Record<Check['outcome'], Text>;
export function DiceResult({ check, t }: { check: Check; t: Local }) {
  const sign = check.bonus < 0 ? '−' : '+';
  return (
    <span className="sa-roll" data-outcome={check.outcome}>
      <Dice5 size={16} aria-hidden="true" />
      <b>{t(OUTCOMES[check.outcome])}</b>
      <span>
        {check.faces.join(' / ')} {sign} {Math.abs(check.bonus)} = {check.total} / {check.target}
      </span>
      <small>
        {t(STATS[check.stat])}
        {check.inspiration ? ' · ' + t(['ひらめき', 'Inspiration']) : ''}
      </small>
    </span>
  );
}

export function Portrait({
  id,
  className = '',
  alt = '',
  lazy = false,
}: {
  id: string;
  className?: string;
  alt?: string;
  lazy?: boolean;
}) {
  return (
    <img
      className={'sa-portrait ' + className}
      src={art(id)}
      alt={alt}
      decoding="async"
      loading={lazy ? 'lazy' : 'eager'}
    />
  );
}
