import { heightAt } from './battleElevation';
import { COMPANION_ROLES, GOODS, type Text } from './content';
import { maxHp, note, type Adventure } from './state';
import { borrowedCreature, occupied, partyAt } from './fieldTactics';
import { glancingSight, neighbors, terrainAt } from './frontierWorld';
import { foePoint, heroPoint, partyPoint, type BattleEvent } from './battleFeedback';
import { companionParameters } from './party';
import { cellPoint, floorKey, neighbor, type Floor } from './world';

const COST=2;
const NAMES={
  mend:['応急手当','First aid','おうきゅう てあて'],
  cover:['援護防御','Cover guard','えんご ぼうぎょ'],
  mark:['追撃の合図','Follow-up signal','ついげきの あいず'],
} as const satisfies Record<string,Text>;
type Kind=keyof typeof NAMES;
export const TONIC_GOODS=['tonic','strongTonic'] as const;
type TonicGood=typeof TONIC_GOODS[number];
/** Forecast the direct healing before the ally and opponent's normal actions. */
export function partyTonic(s:Adventure,id:string,good:TonicGood,floor:Floor){
  if(!partyTacticsActive(s)||!TONIC_GOODS.includes(good))return undefined;
  const d=s.delve!,b=d.encounter!,ally=b.allies?.find(a=>a.id===id),friend=s.friends[id];
  if(!ally||!friend||!s.followers.includes(id))return undefined;
  const cell=b.tactics!.party?.[id],range=2;
  const amount=ally.hp>0?Math.min(ally.max-ally.hp,(good==='tonic'?14:24)+s.level):0;
  const inReach=cell!==undefined&&cell!==d.cell&&floor.open.has(cell)&&floor.open.has(d.cell)&&!occupied(b,cell)&&glancingSight(floor,d.cell,cell,range);
  const ready=Boolean(s.hp>0&&amount>0&&s.goods[good]>0&&inReach);
  const reason:Text=ally.hp<=0?['戦闘不能・救助が必要','Knocked out; rescue required','せんとうふのう・きゅうじょが ひつよう']:
    amount<=0?['体力満タン','Already at full HP','たいりょく まんたん']:
    !s.goods[good]?['回復薬がない','No tonic in inventory','かいふくやくが ない']:
    !inReach?['射程外・射線なし','Out of range or sight','とどかない ばしょ']:['使用可能','Ready','しようできる'];
  return {ready,reason,amount,range,cell,good,count:s.goods[good],name:good==='tonic'?['回復薬','Tonic','かいふくやく'] as Text:GOODS[good].name};
}
export function commandPartyTonic(s:Adventure,id:string,good:TonicGood,revision:number,floor:Floor,events?:BattleEvent[]){
  if(revision!==s.revision)return false;
  const plan=partyTonic(s,id,good,floor);
  if(!plan?.ready)return false;
  const b=s.delve!.encounter!,ally=b.allies!.find(a=>a.id===id)!,name=s.friends[id].resident.name;
  s.goods[good]--;ally.hp+=plan.amount;b.tactics!.aim=null;
  events?.push({art:'heal',from:heroPoint(s),to:partyPoint(b,id),outcome:'power',hp:plan.amount});
  note(s,[name[0]+'に回復薬を渡した。HP+'+plan.amount+'。', 'Gave tonic to '+name[1]+'. HP +'+plan.amount+'.',(name[2]??name[0])+'に かいふくやくを わたした。HP+'+plan.amount+'。'],'good');
  return true;
}

export const partyTacticsActive=(s:Adventure)=>Boolean(s.delve?.encounter?.tactics?.movement!==undefined&&borrowedCreature(s.delve.encounter)<0);
export function partySupport(s:Adventure,id:string,target:number,floor?:Floor){
  if(!partyTacticsActive(s))return undefined;
  const d=s.delve!,b=d.encounter!,ally=b.allies?.find(a=>a.id===id),friend=s.friends[id];
  if(!ally||!friend)return undefined;
  const spec=COMPANION_ROLES[friend.resident.role];
  const kind:Kind=spec.healer?'mend':spec.ward?'cover':'mark';
  const p=companionParameters(s,id,friend.resident.role);
  const cell=b.tactics!.party?.[id];
  const foe=b.enemies[target];
  const destination=kind==='mark'?b.tactics!.cells[target]:d.cell;
  const range=kind==='cover'?1:kind==='mend'?4:p.range;
  const amount=kind==='mend'?Math.min(maxHp(s)-s.hp,p.healing):0;
  const inReach=floor&&cell!==undefined&&destination!==undefined&&
    (kind==='cover'?neighbors(cell).includes(destination):glancingSight(floor,cell,destination,range));
  const needed=kind==='mend'?amount>0:kind==='cover'?!b.guard&&!ally.braced:!!foe&&foe.hp>0&&(foe.markedUntil??0)<b.turn;
  const ready=Boolean(!b.supportAlly&&ally.hp>0&&p.order!=='hold'&&s.focus>=COST&&inReach&&needed);
  const description:Text=kind==='mend'?['主人公のHPを最大'+p.healing+'回復。','Restore up to '+p.healing+' hero HP.','しゅじんこうの HPを '+p.healing+'まで かいふく。']:
    kind==='cover'?['隣り合う主人公と自分を守る。','Guard the adjacent hero and self.','となりの しゅじんこうと じぶんを まもる。']:
    ['選んだ敵に目印。次の命中で＋3ダメージ。','Mark the selected foe: +3 damage on the next hit.','えらんだ てきに めじるし。つぎの めいちゅう＋3ダメージ。'];
  const reason:Text=b.supportAlly?['今の手番は使用済み','Used this turn','この てばんは しようずみ']:
    ally.hp<=0?['戦闘不能','Knocked out','せんとうふのう']:
    p.order==='hold'?['待機指示中','Holding position','たいき しじちゅう']:
    s.focus<COST?['集中不足','Not enough Focus','しゅうちゅう ぶそく']:
    !inReach?['届かない位置','Out of reach','とどかない ばしょ']:
    !needed?['今は効果なし','No effect now','いまは こうかなし']:['使用可能','Ready','しようできる'];
  return {kind,name:NAMES[kind],description,reason,ready,range,cost:COST,amount};
}
export function commandPartySupport(s:Adventure,id:string,target:number,revision:number,floor?:Floor,events?:BattleEvent[]){
  if(revision!==s.revision)return false;
  const choice=partySupport(s,id,target,floor);
  if(!choice?.ready)return false;
  const b=s.delve!.encounter!,ally=b.allies!.find(a=>a.id===id)!;
  const from=partyPoint(b,id);
  b.supportAlly=id;
  s.focus-=choice.cost;
  if(choice.kind==='mend'){
    s.hp+=choice.amount;
    events?.push({art:'heal',from,to:heroPoint(s),outcome:'power',hp:choice.amount});
  }else if(choice.kind==='cover'){
    b.guard=true;ally.braced=true;
    events?.push({art:'guard',from,to:heroPoint(s),outcome:'power'});
  }else{
    b.enemies[target].markedUntil=b.turn+3;
    events?.push({art:'wind',from,to:foePoint(b,target),outcome:'power'});
  }
  const name=s.friends[id].resident.name;
  note(s,[name[0]+'：'+choice.name[0]+'。主行動はまだ使える。',name[1]+': '+choice.name[1]+'. Your main action is still available.',(name[2]??name[0])+'：'+choice.name[2]+'。しゅこうどうは まだ つかえる。'],'good');
  return true;
}

/** Shift a chosen companion one safe adjacent tile instead of that ally's
 * automatic action. Never consumes the hero's move or main action. */
export function partyReposition(s:Adventure,id:string,destination:number,floor:Floor){
  if(!partyTacticsActive(s)||!Number.isInteger(destination))return false;
  const d=s.delve!,b=d.encounter!,ally=b.allies?.find(a=>a.id===id);
  const positions=b.tactics!.party,origin=positions?.[id];
  if(!ally||ally.hp<=0||!s.friends[id]||origin===undefined||!positions||
    b.supportAlly||s.focus<COST||s.frontier.orders[id]==='hold'||!floor.open.has(origin)||
    !neighbors(origin).includes(destination)||!floor.open.has(destination)||
    occupied(b,destination)||destination===d.cell||partyAt(b,positions,destination))return false;
  const record=s.floors[floorKey(s.location,d.floor)];
  const locked=(cell:number)=>['trap','runes'].includes(floor.features[cell]??'')&&!record?.cleared.includes(cell);
  return heightAt(b,origin)===heightAt(b,destination)&&!locked(origin)&&!locked(destination)&&terrainAt(s,destination,d.floor,floor)==='floor';
}
export function partyRepositionChoices(s:Adventure,id:string,floor:Floor){
  const origin=s.delve?.encounter?.tactics?.party?.[id];
  if(origin===undefined)return [];
  return [0,1,2,3].map(dir=>({dir,cell:neighbor(origin,dir)})).filter(a=>partyReposition(s,id,a.cell,floor)).map(a=>({...a,point:cellPoint(a.cell)}));
}
export function commandPartyReposition(s:Adventure,id:string,cell:number,revision:number,floor:Floor,events?:BattleEvent[]){
  if(revision!==s.revision||!partyReposition(s,id,cell,floor))return false;
  const b=s.delve!.encounter!,from=partyPoint(b,id);
  b.supportAlly=id;s.focus-=COST;b.tactics!.party![id]=cell;
  events?.push({art:'wind',from,to:partyPoint(b,id),outcome:'move'});
  const name=s.friends[id].resident.name;
  note(s,[name[0]+'が安全な位置へ移動。主行動はまだ使える。',name[1]+' repositions safely. Your main action is still available.',(name[2]??name[0])+'が あんぜんな ばしょへ いどう。しゅこうどうは まだ つかえる。'],'good');
  return true;
}
