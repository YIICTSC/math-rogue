/** The founding residents' clay figures. All parts bake into the existing packed body draw. */
const coats={rabbit:'#f0dcc6',fox:'#df8c5a',bear:'#ba886b',bird:'#f3d98b'} as const;
type Founder=keyof typeof coats;
type Add=(shape:'ball'|'detail'|'cone',color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx?:number,ry?:number,rz?:number)=>void;
export function isIslandFoundingResident(kind:string):kind is Founder{
 return Object.hasOwn(coats,kind);
}
export function addIslandFoundingResident(kind:Founder,add:Add){
 const coat=coats[kind], cream='#fff0d5',ink='#49333d',rosy='#e39390';
 const cloth={rabbit:'#82a678',fox:'#4b9390',bear:'#65859c',bird:'#6aa9b0'}[kind];
 const trim={rabbit:'#e8a97f',fox:'#efbe72',bear:'#b8d4d4',bird:'#ecf0de'}[kind];
 const sole={rabbit:'#ccaa9c',fox:'#a15c4c',bear:'#885b51',bird:'#de9a5d'}[kind];
 const b=(c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0,ry=0,rz=0)=>add('ball',c,x,y,z,sx,sy,sz,rx,ry,rz);
 const d=(c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0,ry=0,rz=0)=>add('detail',c,x,y,z,sx,sy,sz,rx,ry,rz);
 const faceY=kind==='bird'?.71:kind==='bear'?.696:.72;
 b(cloth,0,.34,.005,kind==='bear'?.238:.218,.25,.176);
 b(coat,0,faceY,.012,kind==='bear'?.303:.285,.247,.241);
 for(const side of [-1,1]){
  b(sole,side*.101,.084,.046,.095,.084,kind==='rabbit'?.142:.113,0,side*.12);
  b(coat,side*.218,.358,.027,.074,kind==='bird'?.15:.117,.081,0,0,side*.28);
  // A warm iris and off-center glint read at both map scale and conversation scale.
  const x=side*(kind==='bear'?.112:.103), y=faceY+.017,z=.239;
  d(ink,x,y,z,.029,.044,.021,0,side*.13,side*.05);
  d('#fff9e5',x-.006,y+.014,z+.018,.009,.012,.007);
  d(kind==='fox'?'#eb9a85':rosy,side*.176,faceY-.069,.198,.043,.023,.018,0,side*.30,side*.13);
 }
 if(kind==='rabbit'){
  // Komugi: a side-flopped ear and tiny flower from the island paths.
  b(coat,-.121,.984,-.012,.091,.233,.067,0,.07,.20);
  b(coat,.144,.964,.008,.09,.206,.066,-.11,0,-.49);
  d('#efb6ab',-.123,1.014,.036,.056,.171,.026,0,0,.20);
  d('#efb6ab',.155,.979,.061,.053,.144,.024,-.11,0,-.49);
  b(cream,.016,.602,.189,.132,.070,.065);
  d('#b06d76',.018,.629,.248,.031,.018,.013);
  d(ink,.020,.591,.251,.020,.009,.009,0,0,.16);
  d('#ead9b1',0,.474,.148,.115,.039,.050,0,0,-.09);
  for(const [x,y] of [[.149,.475],[.118,.466],[.143,.444]] as const)d('#f3b181',x,y,.176,.023,.022,.016);
  d('#fbedb3',.135,.463,.19,.014,.015,.009);
 }else if(kind==='fox'){
  // Yuzuha: tapered soft ears, cream mask, scarf and full brush tail.
  for(const side of [-1,1]){
   add('cone',coat,side*.167,.953,.014,.121,.27,.112,0,0,-side*.28);
   d('#f4bd9e',side*.176,.952,.073,.058,.088,.037,0,side*.05,-side*.39);
   d(cream,side*.108,.627,.196,.113,.082,.074,0,side*.21,side*.15);
  }
  d(ink,0,.650,.272,.041,.027,.017);
  d(ink,0,.606,.257,.024,.011,.010);
  b(coat,.181,.316,-.201,.122,.14,.236,-.22,.48,-.12);
  d(cream,.282,.359,-.371,.094,.11,.115,-.24,.42,-.20);
  d(trim,0,.495,.119,.172,.047,.068,0,0,.10);
  d(trim,-.096,.430,.175,.041,.071,.029,0,0,-.30);
 }else if(kind==='bear'){
  // Mameta: button ears and a work apron with a pocket.
  for(const side of [-1,1]){
   b(coat,side*.209,.870,-.006,.100,.103,.069);
   d('#dfad94',side*.216,.875,.041,.062,.068,.025);
  }
  b(cream,0,.595,.184,.156,.09,.077);
  d('#774e49',0,.628,.252,.045,.027,.018);
  d(ink,0,.576,.258,.024,.010,.009,0,0,.11);
  d(trim,0,.319,.147,.104,.123,.049);
  d(cloth,0,.291,.189,.074,.050,.022);
  for(const side of [-1,1])d('#f0c986',side*.106,.432,.143,.018,.020,.015);
 }else{
  // Shion: a wind-swept crest, short two-tone beak and sea-glass bib.
  d('#e6ac61',-.047,.911,.038,.052,.103,.056,0,0,.48);
  d(coat,.046,.926,.004,.052,.096,.065,0,0,-.35);
  d('#f4b762',0,.632,.247,.078,.051,.073);
  d('#c9804d',0,.602,.276,.060,.013,.037);
  d(trim,0,.350,.150,.142,.11,.048);
  d('#70aeb7',.020,.353,.191,.077,.025,.015,0,0,.27);
  d('#f9e6b6',-.045,.397,.193,.022,.021,.010);
  d(coat,0,.215,-.164,.11,.079,.130,-.20);
 }
}
