import { RESCUE_FOCUS, rescueHp, rescueStatus, type RescueStatus } from './companionRescue';
import type { Text } from './content';
import type { Adventure } from './state';
import type { Local, Send } from './ui';

const STATUS: Record<RescueStatus,Text> = {
  ready: ['救助できる', 'Ready to rescue', 'きゅうじょできる'],
  used: ['この戦闘では救助済み', 'Rescue already used', 'このせんとうは きゅうじょずみ'],
  focus: ['集中が不足', 'Not enough focus', 'しゅうちゅうが たりない'],
  position: ['空いている床の2マス以内まで近づく', 'Approach within 2 clear tiles', 'あいている ゆかの 2マスいないに ちかづく'],
  unavailable: ['現在は救助できない', 'Rescue unavailable', 'いまは きゅうじょできない'],
};

export function CompanionRescuePanel({s,send,t,busy}:{s:Adventure;send:Send;t:Local;busy:boolean}) {
  const battle=s.delve?.encounter;
  const down=battle?.allies?.filter(ally=>ally.hp<=0)??[];
  if(!down.length&&!battle?.rescueUsed)return null;
  return <section className="sa-stack sa-party-rescue" data-rescue-used={!!battle?.rescueUsed}>
    <strong>{t(['仲間の救助', 'Companion rescue', 'なかまの きゅうじょ'])}</strong>
    <small>{t(['1戦に1回、集中3・1行動で倒れた仲間を立て直す。そのターンは救助された仲間は攻撃しない。',
      'Once per battle, spend 3 focus and one action to rescue a fallen ally. They cannot attack this turn.',
      '1せんに1かい。しゅうちゅう3と 1こうどうで なかまを たすける。このターンは たすけた なかまは こうげきしない。'])}</small>
    {battle?.rescueUsed&&!down.length&&<small>{t(STATUS.used)}</small>}
    {down.map(ally=>{
      const status=rescueStatus(s,ally.id),name=t(s.friends[ally.id].resident.name);
      return <div key={ally.id} className="sa-inline" data-rescue-status={status}>
        <span>{name} · +{rescueHp(ally)} HP <small> · {t(STATUS[status])}</small></span>
        <button type="button" disabled={busy||status!=='ready'} data-rescue-id={ally.id}
          onClick={()=>send({type:'rescue-companion',id:ally.id,revision:s.revision})}>
          {t(['救助する', 'Rescue', 'きゅうじょする'])} {name} · {RESCUE_FOCUS}
        </button>
      </div>;
    })}
  </section>;
}
