import type {Group} from 'three';

export const SALON_HAIR_WAVE_THREE_NAMES={
 featherShag:['羽先のシャグ','Feathered shag','はねさきの シャグ'],
 angledBob:['斜め裾のボブ','Angled bob','ななめすその ボブ'],
 waveCrest:['波のセンタークレスト','Wave crest crop','なみの センタークレスト'],
 lowPigtails:['低めツインテール','Low pigtails','ひくめ ツインテール'],
 ropeTwists:['ロープツイスト','Rope twists','ロープツイスト'],
 barrelCurls:['縦巻きカール','Barrel ringlets','たてまき カール'],
 braidedFan:['扇形の編み上げ','Braided fan updo','おうぎがたの あみあげ'],
 singleBraid:['背中に流す一本編み','Single back braid','せなかに ながす いっぽんあみ'],
 flipEnds:['外はねミディ','Flipped midi','そとはね ミディ'],
 skyPompadour:['空色ポンパドール','Swept pompadour','そらいろ ポンパドール'],
} as const;
export type SalonHairWaveThreeId=keyof typeof SALON_HAIR_WAVE_THREE_NAMES;
export const isSalonHairWaveThree=(id:unknown):id is SalonHairWaveThreeId=>typeof id==='string'&&Object.hasOwn(SALON_HAIR_WAVE_THREE_NAMES,id);
type Strand='base'|'accent';
type Part=(g:Group,shade:Strand,x:number,y:number,z:number,w:number,h:number,d:number,turn?:number,rounded?:boolean)=>unknown;

/** Scaled by bounds of the true head, sculpted away from the visible face. */
export function buildSalonHairWaveThree(group:(id:SalonHairWaveThreeId)=>Group,part:Part,only?:SalonHairWaveThreeId){
 const p=(g:Group,x:number,y:number,z:number,w:number,h:number,d:number,turn=0,smooth=false,accent=false)=>part(g,accent?'accent':'base',x,y,z,w,h,d,turn,smooth);
 const scalp=(g:Group,width=1.066,cap=.257,back=.445)=>{
  p(g,0,.419,-.035,width,cap,1.113);
  p(g,0,.236,-.456,width,back,.206);
 };
 if(!only||only==='featherShag'){
 const shag=group('featherShag');scalp(shag,1.066,.271,.51);
 for(const s of [-1,1]){
  p(shag,s*.481,.215,-.10,.158,.362,.768);
  for(let i=0;i<3;i++)p(shag,s*(.441+i*.037),.23-i*.16,-.25+i*.09,.265-i*.036,.242,.535,s*.43,false,i===1);
  p(shag,s*.239,.382,.466,.419,.21,.208,-s*.28);
 }
 p(shag,-.167,.52,.255,.484,.161,.483,-.22,true,true);

 }
 if(!only||only==='angledBob'){
 const angled=group('angledBob');scalp(angled,1.072,.262,.66);
 for(const s of [-1,1]){
  p(angled,s*.497,-.083,.08,.194,.783,.93,s*.11);
  p(angled,s*.479,-.322,.402,.198,.621,.22,s*.22);
  p(angled,s*.473,-.511,.345,.179,.244,.323,s*.30,false,true);
 }
 p(angled,-.104,.389,.474,.789,.207,.193,-.19);p(angled,.147,.414,.52,.579,.074,.128,-.18,false,true);

 }
 if(!only||only==='waveCrest'){
 const crest=group('waveCrest');scalp(crest,1.0,.222,.37);
 for(const s of [-1,1]){
  p(crest,s*.475,.173,-.11,.096,.301,.777);
  p(crest,s*.497,.237,.03,.061,.072,.489,0,false,true);
 }
 for(let i=0;i<5;i++)p(crest,(i-2)*.031,.55+.14*Math.sin((i+1)*.56),-.425+i*.209,.212+i*.018,.241,.281,-.16,true,i%2===0);

 }
 if(!only||only==='lowPigtails'){
 const pigtails=group('lowPigtails');scalp(pigtails,1.061,.259,.51);
 for(const s of [-1,1]){
  p(pigtails,s*.484,.158,.02,.14,.478,.77);
  p(pigtails,s*.462,-.178,-.325,.232,.376,.326,s*.29,true);
  p(pigtails,s*.504,-.31,-.326,.151,.137,.200,s*.14,true,true);
  p(pigtails,s*.576,-.423,-.335,.260,.274,.305,s*.34,true);
  p(pigtails,s*.617,-.599,-.300,.199,.311,.260,-s*.18,true);
  p(pigtails,s*.492,-.664,-.222,.193,.197,.207,s*.45,true);
 }
 p(pigtails,0,.351,.464,.904,.202,.181);

 }
 if(!only||only==='ropeTwists'){
 const twists=group('ropeTwists');scalp(twists,1.062,.277,.57);
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const x=s*(.486+i*.054),y=.271-i*.204,z=.281-i*.073;
  p(twists,x,y,z,.244,.285,.256,s*(.44-i*.19),true,i%2===0);
  p(twists,x-s*.049,y-.116,z+.02,.179,.212,.177,-s*.44,true,i%2!==0);
 }
 for(let i=0;i<4;i++)p(twists,-.313+i*.206,.498,.349,.242,.226,.409,(i-1.5)*.23,true,i===1);

 }
 if(!only||only==='barrelCurls'){
 const ringlets=group('barrelCurls');scalp(ringlets,1.091,.320,.59);
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   p(ringlets,s*(.523+(i%2)*.038),.269-i*.194,-.087,.294,.267,.447,s*.17,true,i%2===0);
   p(ringlets,s*.493,.264-i*.194,.127,.224,.222,.256,-s*.21,true,i%2!==0);
  }
  p(ringlets,s*.306,.383,.457,.383,.242,.174,-s*.28,true);
 }

 }
 if(!only||only==='braidedFan'){
 const fan=group('braidedFan');scalp(fan,1.067,.241,.519);
 for(let i=0;i<5;i++){
  const x=(i-2)*.144,y=.661-Math.abs(i-2)*.071;
  p(fan,x,y,-.354,.26,.263,.246,(i-2)*.22,true,i%2===0);
  p(fan,x*.89,y-.10,-.473,.216,.22,.238,(i-2)*.29,true,i%2!==0);
 }
 p(fan,0,.504,-.573,.34,.172,.18,0,true,true);
 p(fan,-.174,.384,.469,.587,.217,.173,-.23);p(fan,.328,.308,.457,.268,.136,.192,.31);

 }
 if(!only||only==='singleBraid'){
 const braid=group('singleBraid');scalp(braid,1.057,.244,.523);
 p(braid,-.172,.385,.47,.623,.208,.175,-.34);p(braid,.285,.404,.474,.372,.214,.169,.20);
 p(braid,0,.289,-.554,.314,.302,.25,0,true);
 for(let i=0;i<7;i++)p(braid,(i%2?.067:-.067),.098-i*.119,-.584-i*.024,.268-i*.014,.177,.265-i*.012,i%2?-.44:.43,true,i%3===1);
 p(braid,0,-.674,-.73,.117,.112,.156,0,true,true);p(braid,0,-.766,-.717,.139,.149,.155,-.16,true);

 }
 if(!only||only==='flipEnds'){
 const flipped=group('flipEnds');scalp(flipped,1.078,.275,.68);
 for(const s of [-1,1]){
  p(flipped,s*.480,.10,.026,.211,.591,.896,s*.075);
  p(flipped,s*.538,-.239,-.029,.242,.335,.829,s*.32);
  p(flipped,s*.626,-.347,-.015,.238,.208,.753,s*.64,true,true);
  p(flipped,s*.471,-.109,.433,.153,.316,.212,s*.21);
 }
 p(flipped,.093,.375,.492,.856,.198,.179,.18);

 }
 if(!only||only==='skyPompadour'){
 const pomp=group('skyPompadour');scalp(pomp,1.060,.269,.398);
 for(const s of [-1,1])p(pomp,s*.488,.229,-.026,.133,.351,.805,s*.045);
 p(pomp,0,.589,.012,.862,.322,.789,0,true);
 p(pomp,-.094,.676,.248,.812,.268,.468,.232,true);
 p(pomp,-.179,.713,.377,.559,.196,.285,.241,true,true);
 p(pomp,-.267,.641,.502,.317,.161,.193,.304,true);
 p(pomp,.454,.534,.19,.223,.217,.599,.30,true);
 }
}
