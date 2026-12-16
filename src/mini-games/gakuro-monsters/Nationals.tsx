import React from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Save,Battle} from './biology'
import {Affinities} from './DeckLab'
import Stage from './MonstersStage3D'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr}
function profiles(t:Tr){
 const elite=t('全国四強戦','Elite')
 return [
  [t('地方予選','Regional qualifier'),t('花園 ひなた','Hinata'),t('毒は守りをすり抜けるよ。ひらめきで消そう。','Poison ignores guard. Cleanse it with Insight.')],
  [t('全国大会予選','National qualifier'),t('根岸 透','Toru'),t('弱ったままだと青い爪が強くなる。ひらめきで消すか交代を！','Blue Claw hits harder against weakened targets. Cleanse or swap!')],
  [t('決勝トーナメント','Knockout'),t('灯野 つむぎ','Tsumugi'),t('光に光は効かないよ。基本技か、別の属性で。','Light resists Light completely. Use basic moves or change type.')],
  [elite+' 1/4',t('早川 駆','Kakeru'),t('電光の粒の次は連撃。岩の仲間は雷に強いよ。','Defend after a spark. Rock allies resist Lightning.')],
  [elite+' 2/4',t('水森 澪','Mio'),t('反撃の印が出たら、先に守ってから攻撃しよう。','Guard before attacking a counter stance.')],
  [elite+' 3/4',t('月島 宵','Yoi'),t('星よびのあとに幻惑が来るよ。幻影は軽い技で消そう。','Expect Confusion after a summon. Clear mirages with a small hit.')],
  [elite+' 4/4',t('石動 潤','Jun'),t('岩と水を使う相手。炎を休ませて、水か魔法で攻めよう。','Rock and Water! Rest Fire allies and try Magic or Water.')],
  [t('チャンピオン戦','Champion'),t('天城 ひかる','Hikaru'),t('３体連戦。残りHPを引き継ぎ、生き残った仲間は合間に12回復。負けても王者戦から。','Three foes. Survivors carry HP and recover 12 between bouts. Losing resets only this match.')]
 ]
}
export function CupLobby({s,t,start,edit,journal,low,english}:Props&{english:boolean;start:()=>void;edit:()=>void;journal:()=>void;low:boolean}){
 const round=bio.cupRound(s), opponents=bio.nationals[round]
 const [label,rival,hint]=profiles(t)[round],foe=opponents[0].id
 return <section className="gm-cup">
  <div className="gm-cup-glass">
   <img src={assetUrl('sprites/gakuro-monsters/nationals.webp')} alt={t('観客の待つガラスドームと金のトロフィー','The arena and its golden trophy')}/>
   <div role="group" aria-label={t('勝ち進んだ試合','Match progress')} className="gm-steps">{bio.nationals.map((_,i)=><span aria-current={i===round?'step':undefined} key={i}>{i<round?'✓':i+1}</span>)}</div>
   <h2>{label}</h2><p>{rival} · {opponents.map(({id})=>bio.name(id)).join(' → ')}</p>
   <p>{hint}</p>
  </div>
  <div className="gm-cup-prep">
   <div className="gm-view"><Stage english={english} tournament monsterId={foe} name={bio.name(foe)} mode="dex" lowPower={low}/></div>
   <button className="gm-cta" onClick={start}>{t('試合を始める','Start match')}</button>
   <div className="gm-actions">
    <Affinities t={t} attacker={s.roster[s.squad[0]].id} defender={foe}/>
    <button onClick={edit}>{t('先頭のデッキ編集','Edit lead deck')}</button>
    <button onClick={journal}>{t('編成','Team')}</button>
   </div>
   <small>{t('勝つたびに記録。次の試合は全員のHPが満タンだよ。','Wins save automatically. Each match starts at full health.')}</small>
  </div>
 </section>
}

export function CupResult({s,t,battle:b,go,leave,relay}:Props&{battle:Battle;go:()=>void;leave:()=>void;relay:(index:number)=>void}){
 const next=bio.nextOpponent(b),won=b.outcome==='victory',round=b.cup!.round
 const [label,rival,hint]=profiles(t)[round]
 if(next)return <section className="gm-review">
  <small>{label} · {b.cup!.leg+1}/3 ✓</small>
  <h2>{t('次は','Up next: ')+bio.name(next)+' · '+bio.species[next][1]}</h2>
  <p>{next==='berg'?t('凍結の次は最初の攻撃に⚡＋１。炎に交代する？','Frost costs an extra energy on the first attack. Swap to Fire?'):t('魔力が２つで炎のブレス。守れる仲間を選ぼう。','Two mana unleash a Fire breath. Pick a strong defender.')}</p>
  <p>{t('次の先頭を選ぼう。表示は12回復後のHP。','Pick the next lead. HP includes a 12-point rest.')}</p>
  <div className="gm-grid">{s.squad.map((i,j)=><button key={i} data-relay={j} disabled={!b.allies[j].hp} onClick={()=>relay(j)}>{bio.name(s.roster[i].id)+' · '+bio.restHp(b.allies[j])+'/'+b.allies[j].max}</button>)}</div>
  <button onClick={leave}>{t('王者戦を中断してフィールドへ','Leave and restart this match later')}</button>
 </section>
 return <section className="gm-review">
  <small>{label} · {rival}</small>
  <h2>{won?(s.cup===8?t('全国大会、優勝！','National champion!'):t('勝利！ 次の試合へ進出','Victory! You advance.')):t('ここでひと休み','Take a breather')}</h2>
  <p>{won?t('研究資金 ＋40 · 経験値 ＋15','Coins +40 · XP +15'):hint}</p>
  <p>{t('勝ち進んだ試合','Matches won')} · {bio.cupRound(s)}/8</p>
  <button className="gm-cta" onClick={go}>{won?(s.cup===8?t('表彰式へ','Awards'):t('次の試合へ','Next match')):t('再挑戦の準備','Prepare to retry')}</button>
  <button onClick={leave}>{t('フィールドへ','Back to field')}</button>
 </section>
}
export function Awards({s,t,leave,next}:Props&{leave:()=>void;next?:React.ReactNode}){
 if(s.cup!==8)return null
 return <section className="gm-review gm-awards">
  <img src={assetUrl('sprites/gakuro-monsters/champion.webp')} alt={t('仲間と優勝を祝う生物部の先輩','The Biology Club Senior celebrates with the team')}/>
  <h2>{t('全国生物研究選手権 · 優勝','National Biology Champion')}</h2>
  <p>{t('「最初の１匹と出会ったときは、ここまで来るなんて思わなかったね。」','“When I met my first partner, I never thought we would get this far.”')}</p>
  <p>{t('手帳の最後に、もう１行。次は、まだ知らない生き物を探しに。','One last note: tomorrow, we set off to discover more.')}</p>
  <small>{t('認定証 8/8 · 図鑑 ','8 certificates · Field guide ')}{s.seen.length}/{bio.ids.length}</small>
  {next}
  <button className="gm-cta" onClick={leave}>{t('冒険を続ける','Continue exploring')}</button>
 </section>
}
export function CupIntro({b,t}:{b:Battle;t:Tr}){
 if(!b.cup||b.serial!==0||b.turn!==1)return null
 const [stage,rival]=profiles(t)[b.cup.round]
 return <div className="gm-cup-intro" aria-hidden="true"><small>{stage} · {rival}</small><strong>VS {bio.name(b.id)}</strong></div>
}
export function commentary(b:Battle,t:Tr){
 const c=b.cup!
 if(b.foe.awake)return t('王者が共鳴覚醒！','The champion awakens!')
 if(b.serial===0)return profiles(t)[c.round][1]+t('、登場！',' enters!')
 if(b.action==='swap')return t('ここで交代！','A timely switch!')
 if(b.foe.hp<=b.foe.max*.2)return t('あとひと押し！','Almost there!')
 if(bio.ally(b).hp<=bio.ally(b).max*.2)return t('ピンチ！ 守りか交代を','Low HP! Block or swap')
 if(b.actualDeltas?.effective)return t('弱点をついた！','A weakness hit!')
 return b.log
}

export const battleCupName=(round:number,t:Tr)=>profiles(t)[round]?.[1]
