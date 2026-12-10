import type {ExhibitId,MuseumRoom} from './museumHabitatLayouts';
import {isSeaWave11} from './seaCatalog';

export type HabitatMove='swim'|'bottom'|'hover'|'flutter'|'perch'|'pulse'|'sway'|'still';
export function habitatMove(room:MuseumRoom,id:ExhibitId):HabitatMove{
 if(room==='fish')return id==='islandSunfish'||id==='islandFrogfish'?'still':id==='islandSeahorse'?'hover':id==='islandBristlenose'||id==='islandWolffish'||id==='islandCorydoras'||id==='islandEelCatfish'||id==='islandKuhliLoach'||id==='islandHillstreamLoach'||id==='islandTorrentCatfish'||id==='islandClingingGoby'||id==='islandDevilStinger'||id==='islandRockpoolBlenny'||id==='islandWhiteSturgeon'||id==='islandJapaneseRockfish'||id==='islandReedfish'||id==='islandMudskipper'||id==='islandMoray'||id==='hirame'||id==='dojo'||id==='islandCatfish'||id==='islandEel'||id==='islandDarkSleeper'||id==='islandGurnard'||id==='islandRiverSculpin'||id==='islandStingray'||id==='islandFreshwaterGoby'||id==='islandBrookLamprey'||id==='islandSawfish'?'bottom':'swim';
 if(room==='insect')return id==='butterfly'||id==='swallowtail'||id==='islandFritillary'||id==='islandTailedBlue'?'flutter':id==='cicada'?'perch':'still';
 if(room==='sea')return id==='octopus'?'pulse':id==='seaLettuce'?'sway':'still';
 return 'still';
}
export const HABITAT_WATCH:Record<HabitatMove,readonly [string,string,string]>={
 swim:['尾びれを左右に振って進む。曲がるときの体の向きも見てみよう。','Watch the tail sweep side to side and the body turn as the fish swims.','おびれを ひだり みぎに ふって すすむよ。まがる ときの むきも みてみよう。'],
 hover:['立ったような姿で水の中を動く模型です。長い口と巻いた尾を見よう。','This model drifts upright. Look for the long snout and curled tail.','たったような すがたで みずのなかを うごく もけいだよ。くちと おを みよう。'],
 bottom:['水底の近くにいる時間が長い。上のほうを泳ぐ魚と高さを比べよう。','This fish spends time near the bottom. Compare its depth with fish in open water.','そこちかくに いるよ。うえを およぐ さかなと たかさを くらべよう。'],
 flutter:['羽を上下に動かしながら、花の上を飛びます。','Watch the wings beat up and down as the butterfly flies above the flowers.','はねを うえ したに うごかして、はなの うえを とぶよ。'],
 perch:['木にとまる姿を見てみよう。羽をたたむと体の後ろに重なります。','Look at the cicada on a perch. Its resting wings fold over its back.','きに とまる すがたを みよう。はねを たたむと からだに かさなるよ。'],
 pulse:['タコは腕で海底をはったり、水を勢いよく出して移動したりします。','An octopus can crawl with its arms or push water out to propel itself.','タコは うでで そこを はったり、みずを いきおいよく だして うごいたり するよ。'],
 sway:['アオサは自分で泳がず、水の流れでゆれます。','Sea lettuce does not swim. Its fronds sway with the water.','アオサは およがないよ。みずの ながれで ゆれるよ。'],
 still:['台の上で、体の形や色、模様をじっくり見てみよう。','Look closely at the shape, color and markings on display.','だいの うえで、かたち・いろ・もようを ゆっくり みよう。'],
};

// Specimen motion uses bounded lanes measured from each display's center. Time
// is local to a gallery visit and advances only while the scene is visible.
export function habitatPose(move:HabitatMove,seconds:number,slot:number,staticPose=false){
 const t=staticPose?0:seconds;
 const sign=slot%2===0?1:-1;
 const v=t*(move==='flutter'?1.85:move==='pulse'?.95:1.18)+slot*1.3;
 const radius=move==='swim'?.102:move==='bottom'?.064:move==='flutter'?.059:move==='pulse'?.081:0;
 const depth=move==='swim'?.055:move==='bottom'?.028:move==='flutter'?.061:move==='pulse'?.036:0;
 const dx=staticPose?0:Math.sin(v)*radius,dz=staticPose?0:Math.cos(v)*depth*sign;
 const dy=staticPose?0:move==='flutter'?Math.sin(v*1.65)*.012:move==='swim'?Math.sin(v*1.31)*.045:move==='pulse'?Math.sin(v)*.045:move==='hover'?Math.sin(v*.55)*.024:0;
 const yaw=radius&&!staticPose?Math.atan2(Math.sin(v)*depth*sign,Math.cos(v)*radius):slot%2===0?-.2:Math.PI-.2;
 return {dx,dy,dz,yaw,tail:staticPose?0:Math.sin(t*(move==='bottom'?8:13)+slot)*.34,
  wing:staticPose?.28:.29+.48*Math.sin(t*19+slot),sway:staticPose?0:Math.sin(v)*.20,
  stretch:staticPose?1:1+Math.sin(v)*.085};
}

// Gallery-only scale; inventory and interactive close-ups keep their existing models.
export const AQUARIUM_FISH_SCALE=.68;
export const AQUARIUM_SAND_Y=.345;
export function habitatAnchor(room:MuseumRoom,move:HabitatMove,slots:number,i:number,id?:ExhibitId):{x:number;y:number;z:number}{
 // Keep insect model margins within the actual glass (x ±.347, z ±.2345).
 if(room==='insect'){
  // Two butterflies can cross in X/Z but must remain in separate vertical flight lanes.
  const y=move==='flutter'?(id==='swallowtail'?.627:id==='islandFritillary'?.552:id==='islandTailedBlue'?.559:.517):move==='perch'?.491:.435;
  if(slots<5)return {x:(i-(slots-1)/2)*.144,z:i%2===0?-.040:.026,y};
  const cols=slots>=10?4:3,rows=Math.ceil(slots/cols),row=Math.floor(i/cols),columns=Math.min(cols,slots-row*cols);
  return {x:(i%cols-(columns-1)/2)*(cols===4?.148:.211),z:(row-(rows-1)/2)*Math.min(.209,.276/Math.max(1,rows-1))-.005,y};
 }
 if(room==='sea'&&id&&isSeaWave11(id))return {x:(i-(slots-1)/2)*.34,z:i%2===0?-.045:.055,y:.345};
 // Keep the old display positions and offset only the new marine specimens.
 if(room==='sea'&&slots===6){
  if(i>=4)return {x:i===4?-.25:.25,z:.120,y:.345};
  return habitatAnchor(room,move,4,i,id);
 }
 return {
  x:(i-(slots-1)/2)*(room==='fish'&&slots>4?.112:.251),
  z:(i%2===0?-.045:.055)*(room==='fish'?.63:1),
  y:room==='fish'&&move==='still'&&id==='islandSunfish'?.55:room==='fish'&&move==='still'&&id==='islandFrogfish'?.453:move==='bottom'?.412:move==='swim'?.57+(i%2)*.10:move==='hover'?.58:move==='pulse'?.413:.345,
 };
}
