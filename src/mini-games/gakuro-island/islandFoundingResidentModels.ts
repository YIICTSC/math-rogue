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
  const x=side*(kind==='bear'?.112:kind==='bird'?.113:.103), y=faceY+.017+(kind==='rabbit'&&side>0?.009:0),z=.239;
  const eyeW=kind==='bird'?.045:kind==='fox'?.036:.029;
  const eyeH=kind==='bird'?.056:kind==='bear'?.026:kind==='fox'?(side<0?.022:.033):.039;
  if(kind==='bird')d('#ffedb4',x,y-.001,z-.006,.063,.073,.024,0,side*.18);
  if(kind==='bear')d('#8a5b54',x,y,z-.002,.042,.038,.019,0,side*.11);
  d(ink,x,y,z,eyeW,eyeH,.022,0,side*.13,(kind==='fox'?.27:.05)*side);
  if(kind==='bear')d(coat,x,y+.018,z+.013,.041,.019,.021,0,side*.13,-.07*side);
  if(kind==='fox')d('#884b45',x+side*.005,y+.062,z-.012,.043,.011,.016,0,side*.13,side<0?-.30:.38);
  if(kind==='rabbit'&&side>0)d('#97666d',x+.006,y+.051,z-.007,.029,.010,.013,0,.13,-.16);
  if(kind!=='bear')d('#fff9e5',x-.006,y+.014,z+.020,kind==='bird'?.014:.009,kind==='bird'?.015:.010,.006);
  d(kind==='fox'?'#eb9a85':rosy,side*.176,faceY-.069,.198,.043,.023,.018,0,side*.30,side*.13);
 }
 if(kind==='rabbit'){
  // Komugi: a side-flopped ear and tiny flower from the island paths.
  b(coat,-.121,.984,-.012,.091,.233,.067,0,.07,.20);
  b(coat,.144,.945,.006,.088,.153,.066,-.11,0,-.28);
  d(coat,.222,1.043,.020,.082,.135,.062,-.21,0,-1.04);
  d('#efb6ab',-.123,1.014,.036,.056,.171,.026,0,0,.20);
  d('#efb6ab',.155,.967,.060,.051,.111,.024,-.11,0,-.28);
  d('#eea799',.235,1.044,.069,.049,.093,.021,-.22,0,-1.04);
  b(cream,.016,.602,.189,.132,.070,.065);
  d('#b06d76',.018,.629,.248,.031,.018,.013);
  d(ink,.048,.598,.254,.022,.010,.010,0,0,.37);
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
  d(trim,-.123,.435,.174,.041,.080,.030,0,0,-.56);
  d('#da9e62',-.151,.421,.175,.035,.011,.025,0,0,.95);
 }else if(kind==='bear'){
  // Mameta: button ears and a work apron with a pocket.
  for(const side of [-1,1]){
   b(coat,side*.209,.870,-.006,.100,.103,.069);
   d('#dfad94',side*.216,.875,.041,.062,.068,.025);
  }
  b(cream,0,.595,.184,.156,.09,.077);
  d('#774e49',0,.628,.252,.045,.027,.018);
  d(ink,.019,.576,.258,.023,.008,.009,0,0,-.06);
  d(trim,0,.319,.147,.104,.123,.049);
  d(cloth,0,.291,.189,.074,.050,.022);
  d('#e9bf69',.036,.342,.198,.012,.052,.009,0,0,-.32);
  for(const side of [-1,1])d('#f0c986',side*.106,.432,.143,.018,.020,.015);
 }else{
  // Shion: a wind-swept crest, short two-tone beak and sea-glass bib.
  d('#e6ac61',-.057,.924,.035,.075,.134,.061,0,0,.51);
  d(coat,.057,.924,.004,.062,.104,.065,0,0,-.48);
  d('#f4b762',.011,.642,.254,.098,.058,.093,0,.14,-.09);
  d('#c9804d',.008,.606,.294,.081,.013,.041,0,.13,-.08);
  d(trim,0,.350,.150,.142,.11,.048);
  d('#70aeb7',.020,.353,.191,.077,.025,.015,0,0,.27);
  d('#f9e6b6',-.045,.397,.193,.022,.021,.010);
  d(coat,0,.215,-.164,.11,.079,.130,-.20);
 }
}
