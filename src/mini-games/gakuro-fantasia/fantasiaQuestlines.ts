// Only the validated decision trail is persisted. Rewards and standings are derived,
// never trusted from a save. The caller supplies the actual current field location.
export type QuestSite = 'village' | 'woods' | 'ridge' | 'ruin';
export type Questlines = { readonly version: 1; readonly decisions: readonly string[] };
type Option = {id:string; label:string; site:QuestSite; result:string; wardens:number; guild:number};
const option = (id:string, site:QuestSite, label:string, result:string, wardens=0, guild=0):Option =>
  ({id, site, label, result, wardens, guild});

function chapter(history: readonly Option[], wardens:number, guild:number) {
  const has=(key:string)=>history.some(x=>x.id===key);
  switch(history.length) {
    case 0: return {title:'夜明けの水音',objective:'石畳の村で二つの組合から話を聞こう。', choices:[
      option('begin','village','枯れた井戸の調査を引き受ける','湧き水の流れを探すことになった。')]};
    case 1: return {title:'水脈の行方',objective:'森の守り手か運び屋の案内で水源を探そう。',choices:[
      option('moss','woods','こだまの森で苔の跡をたどる','森番衆から湧き水の古い地図を預かった。',2),
      option('wind','ridge','風渡りの稜線で風車を直す','風車組合から古い水路の鍵を預かった。',0,2)]};
    case 2: return {title:'石の分かれ道',objective:'古い遺跡で水の行き先を決めよう。',choices:[
      option('orchard','ruin','果樹園の水門を開く','果樹園の苗木が息を吹き返した。',2,-1),
      option('mill','ruin','粉ひき小屋へ水を通す','水車が回り、村に小麦粉が届いた。',-1,2),
      option('share','ruin',has('moss')?'古地図を読み、地下の分岐を開く':'組合の鍵で予備の水門を開く','交代で水を分けることにした。',1,1)]};
    case 3: return {title:'井戸端の約束',objective:'村に戻って、どの約束を守るか選ぼう。',choices:[
      ...(wardens>=3?[option('grove','village','森番衆の見習いになる','森番衆の一員として苗床を任された。',1)]:[]),
      ...(guild>=3?[option('courier','village','風車組合の配達人になる','配達人の証を受け取り、峠道を任された。',0,1)]:[]),
      option('neutral','village','どちらにも属さず井戸を見守る','村の井戸番に選ばれた。',1,1)]};
    case 4: return {title:'水の便り',objective:has('grove')?'こだまの森で苗床を見届けよう。':has('courier')?'稜線の風車に便りを届けよう。':'古い遺跡に水番の記録を残そう。',choices:[
      has('grove')?option('sprout','woods','苗木を植える','森に新しい木立が育ちはじめた。',2):
      has('courier')?option('deliver','ridge','水の便りを届ける','峠の配達路が再開した。',0,2):
      option('record','ruin','石碑に水番の記録を刻む','両組合が井戸を共同管理することになった。',1,1)]};
    default: return {title:'夜明けの水音・完了',objective:history[4]!.result,choices:[] as Option[]};
  }
}

function replay(decisions:readonly string[]) {
  const history:Option[]=[];
  let wardens=0,guild=0;
  for(const id of decisions) {
    const chosen=chapter(history,wardens,guild).choices.find(o=>o.id===id);
    if(!chosen) return null;
    history.push(chosen);
    wardens+=chosen.wardens;
    guild+=chosen.guild;
  }
  const {title,objective,choices}=chapter(history,wardens,guild);
  return {title,objective,choices:choices.map(({id,label,site})=>({id,label,site})),
    reputation:{wardens,guild},consequences:history.map(o=>o.result),completed:history.length===5,
    affiliation:history[3]?.id ?? null,waterRoute:history[2]?.id ?? null};
}

export function readQuestlines(raw:unknown):Questlines|null {
  if(raw===undefined) return {version:1,decisions:[]};
  if(!raw||typeof raw!=='object'||Array.isArray(raw)) return null;
  const {version,decisions}=raw as Partial<Questlines>;
  if(version!==1||!Array.isArray(decisions)||decisions.length>5||!replay(decisions)) return null;
  return {version:1,decisions:[...decisions]};
}
export function questJournal(state:Questlines) {
  return replay(state.decisions) ?? replay([])!;
}
export function advanceQuestlines(state:Questlines,id:string,site:string):Questlines {
  const current=readQuestlines(state);
  if(!current||!questJournal(current).choices.some(c=>c.id===id&&c.site===site)) return state;
  return {version:1,decisions:[...current.decisions,id]};
}
