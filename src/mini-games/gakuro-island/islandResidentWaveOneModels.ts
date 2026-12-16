import type {IslandWaveOneResidentKind} from './islandResidentWaveOne';

type Part='ball'|'cone'|'cube';
type AddPart=(shape:Part,hex:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx?:number,ry?:number,rz?:number)=>void;
const skin={otter:'#936047',squirrel:'#c87236',owl:'#887661',hedgehog:'#d7a878'};
export const waveOneBodyColor=(kind:string):string|undefined=>Object.hasOwn(skin,kind)?skin[kind as IslandWaveOneResidentKind]:undefined;

/** Original low-part silhouettes, baked into a single geometry by the shared renderer. */
export function addWaveOneResident(kind:IslandWaveOneResidentKind,add:AddPart){
 const coat=skin[kind],cream='#fcdfaa',dark='#382734';
 const dot=(x:number,y:number,z:number)=>add('ball',dark,x,y,z,.034,.039,.022);
 const paws=(tone:string)=>{for(const x of [-.104,.104])add('ball',tone,x,.075,.052,.086,.064,.142);};
 if(kind==='otter'){
  // River surveyor: flat muzzle and low tapered swimming tail; waterproof jacket and shell pendant.
  paws('#75452e');add('ball','#438487',0,.332,0,.224,.25,.165);
  add('ball',coat,0,.681,.025,.262,.217,.203);
  add('ball',coat,.034,.209,-.246,.083,.085,.285,-.31,.17);
  add('cone','#744832',.086,.12,-.465,.067,.2,.074,1.34,-.18);
  for(const x of [-.205,.205]){add('ball',coat,x,.806,-.015,.072,.073,.047);add('ball','#c58a6c',x,.808,.025,.044,.042,.021);}
  for(const x of [-.082,.082]){add('ball',cream,x,.615,.211,.101,.068,.045);dot(x,.706,.211);}
  for(const side of [-1,1])for(const a of [0,1])add('cube','#e7c29c',side*.152,.63+a*.025,.24,.105,.012,.012,0,0,side*(a-.5)*.46);
  add('ball','#be9064',0,.403,.161,.045,.057,.018);
  add('ball',dark,0,.646,.258,.051,.03,.023);
  for(const x of [-.218,.218])add('ball',coat,x,.318,.032,.067,.127,.066);
 }else if(kind==='squirrel'){
  // Seed collector: tall curled plume and tufted ears, with an acorn-sized satchel.
  paws('#8f4230');add('ball','#606f9f',0,.34,0,.209,.257,.158);
  add('ball',coat,0,.687,.027,.241,.204,.209);
  add('ball','#ab552e',.189,.527,-.23,.164,.25,.103,0,0,-.45);
  add('ball','#cd7942',.271,.704,-.234,.147,.20,.13,0,0,-.46);
  add('ball','#e8a268',.288,.797,-.22,.093,.105,.082,0,0,-.55);
  for(const x of [-.136,.136]){const a=x<0?.2:-.2;add('cone',coat,x,.907,.013,.072,.222,.064,0,0,a);add('cone','#f4bb87',x,.9,.053,.043,.152,.018,0,0,a);dot(x*.62,.707,.21);}
  add('ball',cream,0,.608,.196,.157,.088,.069);add('ball',dark,0,.635,.26,.032,.023,.018);
  add('cube','#e6b474',0,.349,.151,.261,.033,.032,0,0,-.75);
  add('ball','#7c4c36',.115,.265,.161,.084,.093,.038);
  add('ball','#f5cf8e',.115,.31,.174,.07,.034,.026);
 }else if(kind==='owl'){
  // Cartographer: paired facial discs, wedge bill, squat wings and a little map folio.
  paws('#e1a367');add('ball',coat,0,.392,0,.259,.303,.183);
  add('ball','#d2b28c',0,.399,.129,.189,.214,.11);
  add('ball','#998273',0,.732,.009,.293,.219,.214);
  for(const side of [-1,1]){
   add('ball','#654d43',side*.228,.399,.013,.079,.241,.124,0,0,side*.22);
   add('ball','#f2d6a4',side*.106,.75,.176,.146,.152,.053);
   add('ball','#ac7530',side*.103,.745,.224,.068,.071,.026);
   dot(side*.102,.744,.246);
   add('cone','#806452',side*.181,.91,-.012,.088,.208,.056,0,0,-side*.28);
  }
  add('cone','#e1a367',0,.637,.223,.044,.109,.048,0,0,Math.PI);
  add('cube','#5a897c',.181,.306,.173,.144,.199,.044,0,.17,-.17);
  add('cube','#edd3a5',.186,.328,.198,.099,.027,.01,0,.17,-.17);
 }else{
  // Gardener: curved, scalloped back with blunt quill clusters and a sprout badge.
  paws('#a46f55');add('ball','#805247',0,.465,-.078,.277,.357,.244);
  add('ball','#aa806a',0,.403,.025,.222,.244,.161);
  add('ball','#979c54',0,.32,.116,.181,.166,.11);
  add('ball',coat,0,.633,.105,.21,.17,.173);
  add('ball',coat,0,.576,.236,.119,.092,.109);
  for(const x of [-.081,.081])dot(x,.652,.247);
  add('ball',dark,0,.59,.332,.045,.029,.031);
  for(const [x,y,z,tilt] of [[0,.805,-.056,0],[-.154,.741,-.074,.37],[.154,.741,-.074,-.37],[-.236,.592,-.105,.67],[.236,.592,-.105,-.67],[0,.652,-.247,0],[-.161,.533,-.224,.44],[.161,.533,-.224,-.44]])
   add('ball',y>.66?'#865746':'#6e4741',x,y,z,.104,.121,.104,-.21,0,tilt);
  add('ball','#798541',.015,.365,.211,.027,.055,.019,0,0,-.45);
  add('ball','#c0bc6f',-.014,.366,.207,.034,.029,.019,0,0,.44);
 }
}
