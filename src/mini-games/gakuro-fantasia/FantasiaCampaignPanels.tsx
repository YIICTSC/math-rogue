import {residentsAt} from './fantasiaLivingWorld';
import {fantasiaClockText} from './fantasiaTime';
import {FantasiaAtlasPanel} from './fantasiaAtlasPanel';
import {discoverAtlas} from './fantasiaAtlas';
import type {FantasiaPosition} from './fantasiaEngine';
import {useState} from 'react';
import type {LanguageMode} from '../../types';
import type {FantasiaSnapshot} from './fantasiaEngine';
import {newFantasiaCampaign,type FantasiaCampaign} from './fantasiaCampaign';
import FantasiaExpedition,{type ExpeditionTab} from './FantasiaExpedition';
import {inventoryAction,inventoryErrors,inventoryStats,itemIds,items,recipes,salePrice,type InventoryAction,type Item,type ItemId} from './fantasiaInventory';
import {advanceQuestlines,questJournal} from './fantasiaQuestlines';
import {gainSkill,SKILLS,PERKS,skillNames,canLearnPerk,learnPerk,raiseAttribute,unspentAttributes} from './fantasiaProgression';

const equipment:Record<ItemId,Item>=items;
export function CampaignPanels({lang,state,snapshot,onSave,onClose,onTravel,minaQuestActive=false}:{
  lang:LanguageMode;state?:FantasiaCampaign;minaQuestActive?:boolean;snapshot:FantasiaSnapshot|null;
  onSave:(state:FantasiaCampaign,advanceMinutes?:number,position?:FantasiaPosition)=>boolean;onClose:()=>void;onTravel:(state:FantasiaCampaign,position:FantasiaPosition)=>void;
}){
  const L=(ja:string,en:string,hi:string)=>lang==='ENGLISH'?en:lang==='HIRAGANA'?hi:ja;
  const [notice,setNotice]=useState('');
  const campaign=state??newFantasiaCampaign();
  const {inventory,quests,progression}=campaign;
  const stats=inventoryStats(inventory), journal=questJournal(quests), site=snapshot?.location;
  const village=site==='village';
  function commit(next:FantasiaCampaign){
    setNotice(onSave(next)?L('記録しました','Recorded','きろくしたよ'):L('保存できなかったため、変更していません。','Not saved; no changes applied.','ほぞんできなかったので、へんこうしていません。'));
  }
  function operate(action:InventoryAction){
    if((action.type==='buy'||action.type==='sell'||action.type==='craft')&&!village)return;
    if(action.type==='loot'&&action.id!==site)return;
    const r=inventoryAction(inventory,action);
    if(!r.ok){setNotice(r.error?inventoryErrors[r.error]:L('操作できません','Unavailable','そうさできません'));return;}
    const next=action.type==='craft'?gainSkill(progression,'craft'):action.type==='loot'?gainSkill(progression,'trail'):progression;
    commit({...campaign,inventory:r.state,progression:next});
  }
  const atlas=snapshot?discoverAtlas(campaign.atlas,snapshot.position):campaign.atlas;
  const residentPlaces={village:L('村','Village','むら'),inn:L('宿','Inn','やど'),woods:L('森','Woods','もり'),ridge:L('稜線','Ridge','おね'),party:L('同行中','In party','いっしょ')};
  const residentTasks={sleep:L('睡眠','Sleeping','ねている'),work:L('仕事','Working','しごと'),rest:L('休憩','Resting','ひとやすみ'),patrol:L('見回り','Patrolling','みまわり'),follow:L('同行','Following','いっしょ')};
  const tabs:ExpeditionTab[]=[
  {id:'atlas',label:L('地図','Map','ちず'),content:snapshot&&<FantasiaAtlasPanel lang={lang} state={atlas} snapshot={snapshot}
    onChange={next=>commit({...campaign,atlas:next})} onTravel={position=>onTravel({...campaign,atlas},position)} busy={false}/>},
  {id:'pack',label:L('持ち物','Pack','もちもの'),content:<>
    <p>{L('重さ','Weight','おもさ')} {stats.weight}/{stats.capacity} · {inventory.coins} {L('コイン','coins','コイン')}</p>
    <p>{L('野外で使う装備の性能','Field equipment stats','やがいで つかう そうび')}: {L('攻撃','Attack','こうげき')} +{stats.attack} / {L('防御','Armor','ぼうぎょ')} +{stats.armor} / {L('持久','Stamina','じきゅう')} +{stats.stamina}</p>
    {site&&site!=='field'&&site!=='marsh'&&site!=='cavern'&&site!=='home'&&!inventory.claimed.includes(site)&&<button type="button" data-fantasia-gather="" onClick={()=>operate({type:'loot',id:site})}>{L('この地域の素材を集める','Gather regional materials','このばしょで そざいを あつめる')}</button>}
    <ul className="gf-expedition-list">{itemIds.filter(id=>inventory.bag[id]).map(id=>{
      const slot=equipment[id].slot,worn=slot&&inventory.equipped[slot]===id;
      return <li key={id}><span>{items[id].name} × {inventory.bag[id]}</span>{slot&&<button type="button" aria-pressed={Boolean(worn)} onClick={()=>operate(worn?{type:'unequip',id:slot}:{type:'equip',id})}>{worn?L('装備中・外す','Equipped · remove','そうびちゅう・はずす'):L('装備する','Equip','そうびする')}</button>}</li>;
    })}</ul></>},
  {id:'trade',label:L('商店・工房','Market & craft','おみせ・こうぼう'),content:!village?
    <p>{L('石畳の村で売買と制作ができます。','Trade and craft in Stoneway Village.','いしだたみの むらで かいものや ものづくりが できます。')}</p>:<>
     <h3>{L('商店','Market','おみせ')}</h3><p>{inventory.coins} {L('コイン','coins','コイン')}</p>
     <ul className="gf-expedition-list">{itemIds.filter(id=>inventory.stock[id]||inventory.bag[id]).map(id=><li key={id}>
       <span>{items[id].name}</span>
       {Boolean(inventory.stock[id])&&<button type="button" onClick={()=>operate({type:'buy',id})}>{L('買う','Buy','かう')} {items[id].price}</button>}
       {Boolean(inventory.bag[id])&&<button type="button" onClick={()=>operate({type:'sell',id})}>{L('売る','Sell','うる')} {salePrice(id)}</button>}
     </li>)}</ul>
     <h3>{L('工房','Craft','こうぼう')}</h3><ul className="gf-expedition-list">{itemIds.filter(id=>recipes[id]).map(id=><li key={id}><span>{items[id].name} <small>{Object.entries(recipes[id]??{}).map(([k,n])=>items[k as ItemId].name+'×'+n).join(' / ')}</small></span><button type="button" data-fantasia-craft={id} onClick={()=>operate({type:'craft',id})}>{L('作る','Craft','つくる')}</button></li>)}</ul>
  </>},
  {id:'quests',label:L('依頼','Quests','おねがい'),content:<><h3>{journal.title}</h3><p>{journal.objective}</p>
   <ul className="gf-expedition-list">{journal.choices.map(c=><li key={c.id}><span>{c.label}</span><button type="button" data-fantasia-quest={c.id} disabled={site!==c.site} onClick={()=>{
      const next=advanceQuestlines(quests,c.id,site??'field');
      if(next!==quests)commit({...campaign,quests:next,progression:gainSkill(progression,'trail')});
   }}>{L('選ぶ','Choose','えらぶ')}</button></li>)}</ul>
   <h3>{L('評判と結果','Reputation & outcomes','ひょうばんと けっか')}</h3>
   {Object.entries(journal.reputation).map(([k,n])=><p key={k}>{k}: {n}</p>)}
   {journal.consequences.map((label,i)=><p key={i}>{label}</p>)}</>},
  {id:'skills',label:L('成長','Skills','せいちょう'),content:<><h3>Lv. {progression.level} · {L('特性ポイント','Perk points','とくせいポイント')} {progression.points}</h3>
    <p>{L('装備や戦闘系の特性は野外の戦闘に反映されます。','Equipment and combat perks affect encounters in the field.','そうびと とくせいは やがいの たたかいに つかいます。')}</p>
    <p>{L('採集や依頼で探索、制作で工作が成長します。','Gather and complete quests to grow Trail; crafting grows Craft.','そざいあつめや おねがいで たんけん、ものづくりで こうさくが そだちます。')}</p>
    <ul className="gf-expedition-list">{SKILLS.map(k=><li key={k}><span>{skillNames[k]}</span><span>Rank {progression.skills[k].rank}</span></li>)}</ul>
    {unspentAttributes(progression)>0&&<div>{(['health','focus','stamina'] as const).map(k=><button type="button" key={k} onClick={()=>commit({...campaign,progression:raiseAttribute(progression,k)})}>{({health:L('体力','Health','たいりょく'),focus:L('集中','Focus','しゅうちゅう'),stamina:L('持久','Stamina','じきゅう')})[k]} +</button>)}</div>}
    <ul className="gf-expedition-list">{PERKS.map(p=><li key={p.id}><span>{p.name} <small>{p.description}</small></span><button type="button" disabled={!canLearnPerk(progression,p.id)} onClick={()=>commit({...campaign,progression:learnPerk(progression,p.id)})}>{L('習得','Learn','おぼえる')}</button></li>)}</ul></>},
  {id:'people',label:L('住人','Residents','じゅうにん'),content:<>
    <h3>{L('暮らしの予定','Daily schedules','くらしの よてい')} {fantasiaClockText(snapshot?.worldMinute??600)}</h3>
    <ul className="gf-expedition-list">{residentsAt(campaign.living,snapshot?.worldMinute??600).map(r=><li key={r.id}>
      <span>{lang==='ENGLISH'?{mina:'Mina',sora:'Sora',nagi:'Nagi'}[r.id]:r.name}</span><span>{r.id==='mina'&&minaQuestActive?
        L('村で案内中','Guiding visitors in the village','むらで あんないちゅう'):
        residentPlaces[r.place]+' · '+residentTasks[r.task]}</span>
    </li>)}</ul>
  </>},
  ];
  return <FantasiaExpedition title={L('旅の支度','Expedition','たびの したく')} closeLabel={L('閉じる','Close','とじる')}
    tabs={tabs.map(tab=>({...tab,content:<><p role="status">{notice}</p>{tab.content}</>}))} onClose={onClose}/>;
}
