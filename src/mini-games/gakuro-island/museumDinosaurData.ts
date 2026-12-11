// Original simplified models: only anatomy and food sources are referenced.
// AMNH: Dinosaur Fossil Halls educator resources, Dinosaur Teeth, and specimen pages.
const specimen=(name:readonly[string,string,string],clue:readonly[string,string,string],note:readonly[string,string,string])=>({name,clue,note});
export const DINOSAURS={
 trike:specimen(['トリケラトプス','Triceratops','トリケラトプス'],
  ['頭に大きなえり飾りがあり、目の上に2本、鼻に1本の角がある。','Look for a broad frill and three horns: two above the eyes and one on the nose.','あたまに おおきな えりかざり。めの うえに 2ほん、はなに 1ぽんの つのが あるよ。'],
  ['頭の骨に、大きなえり飾りと3本の角が残っています。並んだ歯を使って植物を切りました。','Its skull has a broad frill and three horns. Rows of teeth helped it cut plant material.','あたまの ほねに おおきな えりかざりと 3ぼんの つの。ならんだ はで しょくぶつを きったよ。']),
 stego:specimen(['ステゴサウルス','Stegosaurus','ステゴサウルス'],
  ['背中に板のような骨が2列に並び、尾の先にとげがある。','Find the two rows of bony plates on the back and the spikes at the end of the tail.','せなかに いたのような ほねが 2れつ。しっぽの さきに とげが あるよ。'],
  ['板状の骨には血管が通った跡があり、何の役に立ったかは今も研究されています。尾にはとげがありました。','The plates preserve grooves for blood vessels. Scientists still investigate what the plates did. The tail carried spikes.','せなかの いたには けっかんの あとが あるよ。なんの ための いたか、いまも けんきゅうされているよ。']),
 rex:specimen(['ティラノサウルス','Tyrannosaurus rex','ティラノサウルス'],
  ['大きな頭に鋭い歯があり、後ろ足に比べて前足がとても短い。','Look for a large head with sharp teeth, short arms, and much longer hind limbs.','あたまが おおきくて はが とがっているよ。うしろあしより まえあしが とても みじかいよ。'],
  ['大きなあごに肉を食べるための鋭い歯が並びます。大きな後ろ足と違い、短い腕が見えます。','Sharp teeth in the large jaws were adapted for eating meat. Compare the short arms with the large hind limbs.','おおきな あごには にくを たべる とがった は。おおきな うしろあしと、みじかい うでを くらべよう。']),
 apato:specimen(['アパトサウルス','Apatosaurus','アパトサウルス'],
  ['首と尾が長く、太い4本の足が大きな体を支える。','Look for a long neck and tail supported by four sturdy limbs.','くびと しっぽが ながく、4ほんの ふとい あしで おおきな からだを ささえるよ。'],
  ['長い首を持つ植物食の恐竜です。背骨は頭に向かって首をつくり、反対側は長い尾へ続いています。','A plant-eating dinosaur with a long neck. Its vertebrae trace the neck toward the skull and continue in the opposite direction into a long tail.','ながい くびを もつ、しょくぶつを たべる きょうりゅう。せぼねは くびから あたまへ、はんたいは ながい しっぽへ つづくよ。']),
} as const;
export type DinosaurId=keyof typeof DINOSAURS;
export const DINO_IDS=Object.keys(DINOSAURS) as DinosaurId[];
export const isDino=(id:unknown):id is DinosaurId=>typeof id==='string'&&Object.hasOwn(DINOSAURS,id);
export type DinoLedger=Readonly<{version:1;restored:readonly DinosaurId[];observed:readonly DinosaurId[]}>;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
function decodeList(value:unknown):readonly DinosaurId[]|null {
 if(!Array.isArray(value)||value.length>DINO_IDS.length||!value.every(isDino)||new Set(value).size!==value.length)return null;
 return Object.freeze(DINO_IDS.filter(id=>value.includes(id)));
}
export function parseDinoLedger(value:unknown):DinoLedger|undefined {
 if(!record(value)||value.version!==1||Object.keys(value).length!==3)return;
 const restored=decodeList(value.restored),observed=decodeList(value.observed);
 if(!restored?.length||!observed||observed.some(id=>!restored.includes(id)))return;
 return Object.freeze({version:1,restored,observed});
}
export function sameDinoLedger(a:DinoLedger|undefined,b:DinoLedger|undefined){
 return a?.restored.join()===b?.restored.join()&&a?.observed.join()===b?.observed.join();
}
