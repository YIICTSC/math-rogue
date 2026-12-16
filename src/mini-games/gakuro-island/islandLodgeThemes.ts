type Labels=readonly [string,string,string];
export const LODGE_ROOM_THEMES=['lamplight','woodland'] as const;
export type LodgeRoomTheme=(typeof LODGE_ROOM_THEMES)[number];
export const LODGE_ROOM_DETAILS={
 lamplight:{
  name:['あかりの客室','Lamplight guest room','あかりの きゃくしつ'],
  image:['丸いベッドとランプの見本','Preview of a round bed and lamp','まあるい ベッドと ランプの みほん'],
  detail:['丸いベッドとあたたかなランプ。夜は本を読んで、のんびりできそうです。','A round bed and a warm lamp make a quiet spot to read at night.','まあるい ベッドと あたたかな ランプ。よるは ほんを よんで のんびり できそう。'],
  haru:['あのランプのそばなら、夜も波の音を聞きながら本が読めそう。','By that lamp, I could read at night and still hear the waves.','あの ランプの そばなら、よるも なみの おとを ききながら ほんが よめそう。'],
 },
 woodland:{
  name:['木もれ日の客室','Woodland guest room','こもれびの きゃくしつ'],
  image:['丸いベッドと鉢植え、緑の敷物の見本','Preview of a round bed, leafy planter and green rug','まあるい ベッドと はちうえ、みどりの しきものの みほん'],
  detail:['葉っぱの鉢植えと緑の敷物で、森の木陰のような落ち着いた客室です。','A leafy planter and a green rug make this room feel like a shady forest spot.','はっぱの はちうえと みどりの しきもので、もりの こかげみたいに おちつく へやだよ。'],
  haru:['葉っぱを眺めると、森を散歩した朝を思い出すよ。ここでひと休みしたいな。','Those leaves remind me of a morning forest walk. I’d like to rest here.', 'はっぱを ながめると、もりを さんぽした あさを おもいだすよ。ここで ひとやすみ したいな。'],
 },
} as const satisfies Record<LodgeRoomTheme,{name:Labels;image:Labels;detail:Labels;haru:Labels}>;
