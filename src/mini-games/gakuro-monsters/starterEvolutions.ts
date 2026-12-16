// Appended after all existing species to preserve field guide numbers.
export const starterEvolutionSpecies = {
 homuragale:['ホムラハヤテ','炎','細長い翼で山の上昇気流を抜ける。羽先に残した熾火が日暮れの風向きを教える。','火傷と速い連撃','suncrest',53],
 suncrest:['ヒノカンムリ','炎','冠羽が金色に輝くのは夜明けだけ。三枚の尾で火の粉の向きを変え、草地に落とさない。','先行攻撃からつなぐ火傷の大技','',64],
 morikozue:['モリコズエ','草','若枝の角を揺らし、朝露を乾いたコケに分ける。枝の間から小鳥が顔を出す。','葉の守りと回復を重ねる','midorioh',60],
 midorioh:['ミドリノオウ','草','花と枝が広い日陰をつくる。強い風の日には、角の内側の空洞で小鳥を休ませる。','状態異常を払い、回復しながら攻める','',71],
 shiosuberi:['シオスベリ','水','川が海と出会う浅瀬で、波の斜面をすべる。背のひれで仲間に流れを知らせる。','ガードを威力に変える','uminagi',57],
 uminagi:['ウミナギオウ','水','大きな半透明のひれを開き、潮の流れが変わると白い胸を岸に向けて仲間を導く。','守りと浄化を同時に使う','',68],
} as const
export type StarterEvolutionId=keyof typeof starterEvolutionSpecies
export const starterEvolutionRoot:Record<StarterEvolutionId,'ember'|'leaf'|'aqua'>={
 homuragale:'ember',suncrest:'ember',morikozue:'leaf',midorioh:'leaf',shiosuberi:'aqua',uminagi:'aqua',
}
export const isStarterEvolution=(id:string):id is StarterEvolutionId=>Object.hasOwn(starterEvolutionSpecies,id)
