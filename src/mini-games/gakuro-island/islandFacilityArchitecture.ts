/** Distinct clay-like exterior silhouettes on the existing single-tile lot. */
export type ExteriorShape='ball'|'cube'|'cyl'|'cone'|'flat'|'roof';
export type ExteriorAdd=(shape:ExteriorShape,hex:string|number,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx?:number,ry?:number,rz?:number)=>void;
type Facade=readonly[number,number,'gable'|'arched'|'hip'|'flat'|'dome'|'open'];
export const FACADES={
 'facility-villa-yuzuha':[1.10,.85,'gable'],
 'facility-villa-mameta':[1.16,.96,'hip'],
 'facility-villa-shion':[1.23,.84,'flat'],
 'facility-clinic':[1.24,.94,'flat'],
 'facility-salon':[1.18,.93,'arched'],
 'facility-clothes':[1.34,.87,'hip'],
 'facility-resort':[1.38,.70,'open'],
 'facility-supermarket':[1.40,.89,'flat'],
 'facility-fair':[1.42,.67,'flat'],
 'facility-airport':[1.44,.94,'flat'],
 'facility-town-hall':[1.35,1.02,'hip'],
 'facility-hot-spring':[1.29,.94,'gable'],
 'facility-camp':[1.16,.78,'open'],
 'facility-seed-shop':[1.16,.88,'gable'],
 'facility-weather-lab':[1.24,1.02,'flat'],
 'facility-cinema':[1.4,1.06,'flat'],
 'facility-tailor':[1.02,.88,'hip'],'facility-furniture':[1.25,.89,'gable'],'facility-grocery':[1.23,.79,'flat'],
 'facility-bakery':[1.05,.91,'arched'],'facility-lunch':[1.20,.82,'flat'],'facility-bank':[1.16,1.04,'hip'],
 'facility-post':[1.02,.84,'gable'],'facility-cafe':[1.12,.83,'flat'],'facility-school':[1.29,1.03,'gable'],
 'facility-gym':[1.35,.77,'arched'],'facility-park':[.98,.80,'open'],'facility-sky':[1.06,.88,'dome'],
 'facility-library':[1.22,1.00,'flat'],'facility-greenhouse':[1.22,.70,'arched'],'facility-museum':[1.36,1.02,'gable'],
 'facility-wind-hall':[1.18,.95,'hip'],
} as const satisfies Record<string,Facade>;
export function facilityFacade(id:string):Facade|undefined{return FACADES[id as keyof typeof FACADES];}
export function addFacilityArchitecture(add:ExteriorAdd,id:string,skin:{wall:string;color:string;trim:string}){
 const {wall,color,trim}=skin;
 const display=(x:number,y:number,z:number,w:number,h:number,background='#fff1bb')=>{
  add('cube',trim,x,y,z,w,h,.063);
  add('cube',background,x,y,z+.034,w*.88,h*.82,.02);
 };
 const canopy=(z:number,y:number,w:number,tones:readonly[string,string])=>{
  const n=7;
  for(let i=0;i<n;i++)add('cube',tones[i%2],(i+.5-n/2)*(w/n),y,z,w/n+.008,.088,.30,.20);
 };
 const chair=(x:number,z:number,s:number)=>{
  for(const dx of [-.11,.11])for(const dz of [-.085,.085]) add('cube','#8b5332',x+dx*s,.135*s,z+dz*s,.042*s,.26*s,.044*s);
  add('cube','#d4a26c',x,.29*s,z,.30*s,.074*s,.24*s);
  add('cube','#8e624b',x,.42*s,z-.105*s,.28*s,.265*s,.058*s);
  add('cube','#f6ce8b',x,.468*s,z-.066*s,.232*s,.114*s,.034*s);
 };
 const crate=(x:number,z:number,fruits:readonly string[])=>{
   add('cube','#ad794a',x,.14,z,.30,.21,.25);
   for(const y of [.10,.17])add('cube','#e5ad65',x,y,z+.129,.29,.046,.018);
   fruits.forEach((c,i)=>add('ball',c,x-.091+i*.091,.285,z,.056,.071,.060));
 };
 const object=(x:number,y:number,z:number,r:number,c:string)=>add('ball',c,x,y,z,r,r,.05);
 switch(id){
  case 'facility-villa-yuzuha':
   for(const x of [-.47,.45]){
    add('cyl','#ad7c58',x,.117,.56,.22,.18,.20);
    for(const dx of [-.07,.08])add('ball','#ed9db5',x+dx,.259,.56,.14,.17,.135);
   }
   display(-.36,.55,.51,.30,.30,'#f6dfb5');break;
  case 'facility-villa-mameta':
   add('cyl','#bc946d',.47,.17,.59,.10,.29,.10);
   add('cube','#7189b7',.47,.36,.59,.31,.105,.10,0,0,.28);
   add('ball','#ffdc8f',0,1.02,.52,.23,.23,.08);display(-.35,.54,.51,.30,.26,'#c2d4ee');break;
  case 'facility-villa-shion':
   for(let i=0;i<3;i++)add('cube',i%2?'#e8dfad':'#79b7b0',0,.16-i*.05,.56+i*.09,.64,.06,.18);
   display(-.34,.56,.51,.32,.26,'#bcdfd4');break;
  case 'facility-clinic':{
   add('cube','#eff7ea',0,.98,.523,.51,.34,.055);
   add('cube','#397e73',0,.98,.555,.33,.077,.024);
   add('cube','#397e73',0,.98,.556,.077,.25,.025);
   display(-.40,.56,.495,.31,.29,'#d3eee9');
   display(.40,.56,.495,.31,.29,'#d3eee9');
   add('cube','#83b4aa',.41,.18,.63,.30,.13,.23);
   add('ball','#83a679',-.48,.18,.61,.18,.24,.17);
   break;
  }
  case 'facility-salon':{
   const gold='#e9bb84',wine='#9c5f84',rose='#e1a4aa';
   add('ball',gold,.37,.61,.495,.15,.28,.058);
   add('ball','#bce0dd',.37,.61,.531,.109,.225,.027);
   add('cube',wine,.37,.40,.53,.09,.135,.086);
   add('cube',wine,-.47,.50,.58,.09,.59,.09);
   for(const [i,y] of [.58,.65,.72,.79].entries())add('cube',i%2?rose:'#f4eae4',-.47,y,.58,.104,.051,.105,0,0,.16);
   for(const x of [-.42,.42]){
    add('cyl','#ae7d78',x,.12,.62,.24,.162,.21);
    add('ball','#89af9a',x,.239,.62,.154,.158,.147);
   }
   add('ball',wine,-.14,1.24,.20,.095,.089,.058,0,0,-.4);
   add('ball',wine,.14,1.24,.20,.095,.089,.058,0,0,.4);
   add('cube',gold,0,1.23,.24,.11,.08,.04);
   break;
  }
  case 'facility-clothes':{
   canopy(.58,.85,1.22,['#3e7d89','#f7dda7']);
   display(-.408,.49,.427,.39,.46,'#e4f3d6');
   display(.408,.49,.427,.39,.46,'#e4f3d6');
   for(const [x,c] of [[-.40,'#dd778c'],[.40,'#438da9']] as const){
    add('cube',c,x,.50,.49,.163,.226,.047);
    for(const dx of [-.092,.092])add('cube',c,x+dx,.557,.49,.079,.066,.049,0,0,dx*4);
    add('cube','#f8dda9',x,.455,.516,.088,.051,.012);
   }
   add('cube',trim,0,1.18,.35,.43,.176,.059);
   add('cube','#ffc571',0,1.18,.388,.24,.083,.038);
   add('cube','#c89956',.60,.15,.62,.26,.20,.23);
   add('cube','#d77772',.60,.264,.62,.21,.049,.18);
   break;
  }
  case 'facility-resort':{
   const teak='#b78d5d',green='#4c8a79',cream='#fce6b6',water='#70bec0';
   add('flat',teak,0,.051,.14,1.4,.083,1.29);
   add('cube',green,.31,.10,.55,.73,.16,.48);
   add('cube',water,.31,.184,.55,.64,.035,.40);
   for(const z of [.46,.65])add('cube','#c9e6d1',.30,.205,z,.32,.010,.021);
   for(const x of [-.56,.48])add('cyl',green,x,.43,-.18,.067,.74,.067);
   add('cube',cream,-.05,.83,-.19,1.20,.12,.67);
   for(const x of [-.5,-.2,.1,.4]) add('cube',green,x,.909,-.16,.126,.025,.57);
   add('cyl',cream,-.48,.43,.55,.047,.70,.044);
   add('cone','#eb905c',-.48,.85,.55,.34,.20,.31);
   add('cube',teak,-.44,.128,.64,.26,.083,.19);
   add('cube',cream,-.44,.183,.64,.21,.055,.17,0,0,.26);
   break;
  }
  case 'facility-supermarket':{
   const dark='#32675c',mint='#99c9a9',cream='#fff0b5',sun='#f3c870';
   // Glazed storefront, grocery crates and an oversized basket above the canopy.
   add('cube',mint,0,.81,.646,1.36,.12,.34);
   for(let i=0;i<8;i++)add('cube',i%2?dark:cream,-.595+i*.17,.748,.789,.17,.085,.15);
   for(const x of [-.49,.49]){
    add('cube',dark,x,.418,.51,.30,.42,.053);
    add('cube','#bce2d3',x,.433,.543,.25,.36,.03);
    add('cube',cream,x,.42,.562,.021,.34,.015);
   }
   const by=1.22,bz=.24;
   add('cube',sun,0,by,bz,.74,.174,.17);
   for(let i=-2;i<=2;i++)add('cube',dark,i*.130,by,bz+.095,.022,.116,.026);
   add('cube',dark,-.184,1.375,bz,.043,.182,.073,0,0,-.25);
   add('cube',dark,.184,1.375,bz,.043,.182,.073,0,0,.25);
   add('cube',dark,0,1.459,bz,.375,.041,.073);
   for(const [i,x] of [-.55,.55].entries()){
    add('cube','#a77856',x,.15,.70,.31,.21,.24);
    add('cube','#e5ae6b',x,.19,.831,.30,.045,.022);
    add('ball',i?'#edab60':'#7cb877',x-.058,.285,.70,.094,.090,.089);
    add('cube',i?'#e9c475':'#d38e5b',x+.068,.28,.70,.112,.093,.11);
   }
   break;
  }
  case 'facility-fair':{
   const berry='#9b4260',gold='#efd078',cream='#fff0c5';
   add('flat',berry,0,.052,.582,1.41,.085,.50);
   for(const x of [-.51,.51]){
    add('cyl',berry,x,.42,.721,.082,.74,.080);
    add('ball',gold,x,.86,.722,.18,.13,.18);
   }
   add('cube',berry,0,.79,.711,1.11,.10,.12);
   add('cube',cream,0,.824,.712,1.21,.05,.16);
   // Tall wheel and hanging gondolas read as an amusement park from the path.
   const cx=.22,cy=1.49,z=.31,r=.46;
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    add('cube',gold,cx+Math.cos(a+.3927)*r*.9239,cy+Math.sin(a+.3927)*r*.9239,z,.362,.037,.055,0,0,a+1.9635);
    if(i%2===0)add('cube',cream,cx+Math.cos(a)*.222,cy+Math.sin(a)*.222,z,.448,.023,.033,0,0,a);
    if(i%2===0)add('cube',i%4?berry:'#558787',cx+Math.cos(a)*r,cy+Math.sin(a)*r-.047,z+.046,.19,.11,.095);
   }
   add('ball',berry,cx,cy,z+.035,.149,.141,.14);
   add('cube',berry,-.30,1.08,-.05,.34,.16,.40);
   add('cone','#d77377',-.30,1.24,-.05,.49,.24,.46);
   break;
  }
  case 'facility-airport':{
   const blue='#396781',cream='#fff3cd',red='#c96e56';
   add('flat',blue,0,.04,.60,1.37,.065,.54);
   for(const x of [-.41,.41])add('cube',cream,x,.079,.72,.29,.012,.032);
   add('cube',blue,-.41,1.10,-.06,.36,.72,.41);
   add('cube','#8cc9d3',-.41,1.41,-.01,.46,.21,.50);
   add('cube',blue,-.41,1.54,-.01,.56,.079,.56);
   add('cyl',cream,-.41,1.67,-.01,.039,.20,.043);
   add('ball',red,-.41,1.78,-.01,.087,.067,.079);
   add('cube',blue,0,.79,.691,1.22,.11,.31);
   for(const x of [-.54,.54]) add('cube',cream,x,.412,.73,.081,.67,.073);
   for(const x of [-.61,-.44,.44,.61])add('cube','#97ccd3',x,.50,.532,.11,.26,.034);
   add('cyl',cream,.62,.61,.50,.029,1.10,.029);
   add('cone',red,.529,1.12,.50,.157,.26,.153,0,0,Math.PI/2);
   // Winged mark is geometry, not text baked into a sign.
   add('cube',cream,.25,1.03,.519,.37,.047,.029,0,0,-.16);
   add('cube',cream,.25,1.03,.524,.045,.25,.029,0,0,-.16);
   break;
  }
  case 'facility-town-hall':{
   const green='#487970',brass='#d8a567',stone='#e2c593';
   add('cube',green,0,1.22,-.03,.42,.86,.41);
   add('roof','#626b52',0,1.69,-.03,.56,.33,.55);
   add('cube',brass,0,1.36,.187,.33,.33,.065);
   add('ball','#f5e5bd',0,1.36,.23,.27,.27,.075);
   add('cube','#4b544a',0,1.411,.27,.024,.112,.021);
   add('cube','#4b544a',.044,1.36,.273,.104,.023,.02);
   add('cube',stone,0,.75,.64,.88,.12,.36);
   for(const x of [-.38,.38]){
    add('cyl',stone,x,.38,.66,.105,.65,.107);
    add('cube',brass,x,.13,.66,.16,.092,.17);
   }
   add('cube',brass,-.59,.657,.567,.16,.18,.045);
   add('cube','#f7df9f',.53,.50,.611,.225,.245,.055);
   for(let i=0;i<3;i++)add('cube',green,.53,.453+i*.043,.644,.135,.016,.014);
   break;
  }
  case 'facility-hot-spring':{
   // Blue-green noren, stone basin, steam curls and timber fencing distinguish the bathhouse.
   for(const [i,x] of [-.18,0,.18].entries()){
    add('cube',i%2?'#557f83':'#456d72',x,.538,.67,.16,.315,.054);
    add('cube','#f2d8a9',x,.565,.705,.043,.14,.020,0,0,(i-1)*.22);
   }
   add('cube','#9b6e52',0,.719,.671,.68,.056,.077);
   add('cube','#755b52',.425,.87,.564,.35,.27,.057);
   add('cube','#edddae',.425,.87,.597,.30,.225,.022);
   add('cube','#638887',.425,.823,.615,.219,.024,.021);
   for(const [i,x] of [.35,.425,.50].entries())
    add('ball','#638887',x,.883+i%2*.026,.621,.033,.095,.026,0,0,.34);
   // Visible roof-level white steam, made of original lightweight clay shapes.
   for(const [i,x] of [.25,.43,.58].entries())
    add('ball','#f1e8cb',x,1.06+i%2*.14,.25+i*.045,.075,.25,.079,0,0,-.32);
   add('cyl','#616e65',.50,.154,.69,.32,.15,.20);
   add('cyl','#84b9b2',.50,.238,.69,.27,.032,.17);
   for(const [i,x] of [.42,.50,.57].entries())
    add('ball','#e6eecc',x,.345+i%2*.06,.713,.05,.16,.043,0,0,(i-1)*.30);
   add('cube','#bc8353',-.49,.167,.67,.23,.23,.19);
   add('cube','#f2c28a',-.49,.294,.67,.27,.062,.21);
   break;
  }

  case 'facility-camp': {
   // A canvas A-frame, open timber gate and rolled sleeping mat.
   for(const sign of [-1,1]){
    add('cube',sign===-1?'#c58a55':'#dcaa62',sign*.245,.660,-.115,.70,.078,.66,0,0,-sign*.76);
    add('cube','#74583f',sign*.35,.306,.53,.094,.525,.10);
    add('cube','#7d6848',sign*.41,.102,-.20,.115,.09,.74);
   }
   add('cube','#efd29a',0,.543,.53,.78,.09,.11);
   add('cube','#637354',-.39,.186,.70,.255,.107,.16,0,.18);
   add('cyl','#adb472',-.39,.247,.70,.17,.228,.18,0,0,Math.PI/2);
   add('cube','#c6985a',.405,.151,.675,.20,.225,.18);
   add('cube','#ffe2a0',.405,.299,.675,.13,.11,.12);
   add('cube','#665846',.405,.382,.675,.15,.047,.16);
   break;
  }
  case 'facility-seed-shop': {
   canopy(.64,.77,1.22,['#5d9169','#fff0bc']);
   display(.39,.47,.529,.35,.41,'#b9dbbc');
   add('cube','#c58960',.405,.22,.604,.40,.13,.16);
   for(const [i,x] of [.29,.40,.51].entries()){
    add('ball',['#e4a35e','#d57f91','#efd274'][i],x,.355,.643,.104,.092,.084);
    add('ball','#648d5a',x,.301,.638,.093,.11,.091);
   }
   add('cyl','#bc7b51',-.45,.17,.641,.25,.23,.24);
   add('ball','#649351',-.45,.40,.64,.35,.32,.26);
   add('ball','#99b96b',-.49,.52,.63,.23,.26,.23);
   add('cube','#d0b479',0,1.14,.43,.49,.13,.051);
   add('ball','#90be75',-.065,1.22,.455,.16,.09,.055,0,0,-.50);
   add('ball','#699659',.055,1.22,.455,.16,.09,.055,0,0,.50);
   break;
  }
  case 'facility-weather-lab': {
   // Roof weather mast, three cup anemometer, and a tilted silver dish.
   add('cube','#aac8c1',0,1.10,-.06,1.29,.133,.79);
   add('cube','#50768f',-.29,1.198,-.12,.59,.062,.53,0,0,-.16);
   for(const [dx,dz] of [[-.45,-.26],[-.26,-.26],[-.45,-.085],[-.26,-.085]])
    add('cube','#6aacc4',dx,1.233,dz,.16,.022,.139,0,0,-.16);
   add('cyl','#547786',.31,1.39,-.13,.061,.51,.061);
   add('cyl','#e9efcc',.31,1.634,-.13,.11,.065,.11);
   for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3,dx=Math.cos(a),dz=Math.sin(a);
    add('cube','#558397',.31+dx*.107,1.646,-.13+dz*.107,.22,.028,.025,0,-a,0);
    add('ball','#dd935e',.31+dx*.223,1.652,-.13+dz*.223,.088,.05,.086);
   }
   add('cyl','#8ab1b5',-.16,1.45,.17,.065,.37,.065);
   add('ball','#e0f0e6',-.175,1.60,.176,.36,.104,.31,.39,0,-.30);
   add('ball','#8bbac5',-.175,1.645,.194,.235,.053,.215,.39,0,-.30);
   display(.365,.52,.527,.405,.55,'#71b6b9');
   add('cube','#dcebe0',.362,.52,.576,.035,.46,.029);
   add('cyl','#e9f0cf',-.47,.27,.65,.14,.34,.14);
   for(const y of [.17,.26,.34])add('cube','#487b90',-.47,y,.733,.117,.018,.016);
   add('cube','#5ea5a6',0,.79,.66,.48,.105,.212);
   for(const [x,y,r] of [[-.10,.827,.125],[.04,.870,.14],[.14,.828,.105]])object(x,y,.782,r,'#fbf4de');
   break;
  }
  case 'facility-cinema':
   // Stepped crown, lens and twin film reels form a silhouette visible from the road.
   add('cube','#6d486f',0,1.12,-.12,1.26,.13,.73);
   add('cube','#996282',0,1.225,-.17,.93,.14,.59);
   add('cube','#704464',0,1.32,-.18,.53,.10,.48);
   add('cube','#a66a7b',0,1.433,-.16,.28,.16,.25);
   for(const [x,y,r] of [[-.12,1.55,.19],[.13,1.59,.234]]){
    add('cyl','#e0b478',x,y,-.115,r,.058,r,Math.PI/2);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.25;object(x+Math.cos(a)*r*.29,y+Math.sin(a)*r*.29,-.078,r*.23,'#795568');}
   }
   add('cube','#724457',0,.79,.596,1.27,.16,.44,.07);
   add('cube','#f3c173',0,.80,.828,1.23,.105,.027);
   add('cube','#a94666',0,.801,.854,.81,.063,.021);
   for(let i=0;i<11;i++)object(-.54+i*.108,.728,.838,.042,'#ffe2a4');
   for(const x of [-.46,.46]){
    display(x,.43,.548,.25,.42,'#2e4667');
    add('ball','#ffe1a6',x-.034,.49,.585,.080,.086,.026);
    add('cube','#c57687',x,.314,.591,.167,.025,.022);
    add('cube','#ccaa82',x,.122,.613,.16,.1,.10);
   }
   break;
  case 'facility-tailor':
   canopy(.57,.81,1.14,['#b84f79','#f9dfa8']);
   display(.35,.45,.51,.35,.48,'#efcbc0');
   // Mini dress form and wooden rack, plus a roofline thread spool.
   add('cube','#8b5c51',.35,.30,.609,.035,.17,.036);
   add('ball','#ffdcb1',.35,.55,.608,.069,.088,.052);
   add('cone','#a24777',.35,.43,.61,.12,.19,.097,0,0,Math.PI);
   add('cyl','#99506a',.24,1.44,-.06,.116,.32,.118,0,0,.53);
   for(const y of [1.33,1.55])add('cyl','#fff0cd',.24+(1.44-y)*.63,y,-.06,.155,.055,.155,0,0,.53);
   break;
  case 'facility-furniture':
   display(-.39,.49,.501,.39,.46,'#c98658');
   chair(-.45,.61,1.04);
   add('cube','#9b6844',.44,.18,.62,.29,.27,.24);
   add('cube','#e9bc7d',.44,.19,.735,.27,.054,.028);
   object(.44,.20,.758,.021,'#f5d695');
   add('cube','#77a499',.23,1.27,.33,.30,.17,.14,0,0,-.08);
   add('cube','#e1b477',.23,1.16,.40,.34,.09,.18);
   break;
  case 'facility-grocery':
   canopy(.65,.76,1.32,['#439068','#f4dd91']);
   crate(-.445,.59,['#ef7649','#e7b24c','#94bd69']);
   crate(.445,.59,['#3a8354','#80af47','#388354']);
   add('ball','#438755',.16,.997,.22,.21,.20,.19,0,0,.26);
   for(const x of [0,.11,.22,.32])add('cube','#a8bf62',x,1.09,.291,.018,.18,.10,.5,0,.27);
   break;
  case 'facility-bakery':
   add('cube','#815343',-.32,1.25,-.22,.19,.47,.19);
   for(const x of [-.44,.41])add('ball','#de8e32',x,.24,.64,.12,.075,.101,0,0,.25);
   add('ball','#eeb054',0,1.37,.14,.28,.13,.135,0,0,-.13);
   for(const x of [-.12,0,.12])add('cube','#fdd68d',x,1.475,.164,.020,.017,.14,0,0,.1);
   break;
  case 'facility-lunch':
   canopy(.61,.74,1.23,['#d98a4b','#fae39f']);
   for(const x of [-.41,.42]){object(x,.59,.555,.104,'#e0ac58');object(x,.59,.581,.069,'#fff1c7');}
   add('cube','#9b5d37',0,1.03,-.02,.43,.053,.27);
   add('ball','#fcdf91',0,1.09,-.02,.19,.049,.10);
   break;
  case 'facility-bank':
   for(const x of [-.47,-.29,.29,.47])add('cyl','#e4d8bc',x,.48,.554,.044,.72,.045);
   add('cube','#556a83',0,.85,.581,.63,.11,.061);
   object(0,.97,.616,.113,'#ffcc5d');object(0,.97,.642,.069,'#e6a357');
   break;
  case 'facility-post':
   add('cube','#ae4946',.412,.24,.65,.188,.43,.197);
   add('cube','#e7775d',.412,.445,.65,.217,.114,.211);
   add('cube','#ffedbd',.412,.367,.763,.119,.028,.019);
   display(0,.789,.55,.44,.25,'#fae6b4');
   for(const x of [-1,1])add('cube','#a85f55',x*.083,.80,.604,.21,.026,.016,0,0,x*.43);
   break;
  case 'facility-cafe':
   canopy(.62,.75,1.16,['#4b8070','#f6e1bb']);
   add('cyl','#fff2cb',-.12,1.10,.066,.157,.215,.149);
   add('ball','#fff2cb',.06,1.095,.07,.084,.076,.054);
   add('cyl','#806049',-.12,1.218,.067,.129,.023,.12);
   add('ball','#81aa68',.456,.28,.61,.11,.16,.106);
   break;
  case 'facility-school':
   add('cube','#dbba76',0,1.43,-.14,.38,.46,.35);
   add('roof',color,0,1.61,-.14,.49,.23,.46);
   object(0,1.49,.05,.12,'#fff5ce');
   add('cube','#435b53',0,1.52,.096,.018,.076,.013);
   add('cube','#435b53',.029,1.491,.096,.061,.016,.013);
   add('cube','#e0a254',.54,.54,.61,.041,1.02,.043);
   add('cube','#df7654',.51,.97,.61,.25,.14,.034);
   break;
  case 'facility-gym':
   add('cube','#fae2ab',.46,.61,.56,.259,.199,.037);
   add('cube',trim,.46,.615,.584,.162,.10,.018);
   add('cyl','#e9924c',.46,.541,.622,.083,.026,.064);
   add('ball','#eb9250',.42,.13,.637,.105,.105,.10);
   break;
  case 'facility-park':
   for(const x of [-.43,.43]){
    add('cyl','#8e7554',x,.37,.51,.046,.64,.047);
    add('cube','#c4a16f',x,.107,.596,.27,.12,.25);
    add('ball','#80a965',x,.267,.59,.121,.121,.105);
   }
   for(const x of [-.20,0,.20])add('ball','#e7b888',x,.196,-.13,.112,.119,.10);
   break;
  case 'facility-sky':
   add('cube','#506b81',.067,1.39,-.159,.102,.48,.10,-.32,0,-.38);
   add('cyl','#efca86',.14,1.57,-.218,.105,.26,.098,-.32,0,-.38);
   add('cyl','#68889b',.176,1.69,-.27,.124,.055,.124,-.32,0,-.38);
   for(const x of [-.43,.43])object(x,.64,.534,.081,'#f8d591');
   break;
  case 'facility-library':
   for(const sign of [-1,1]){
    display(.36*sign,.47,.506,.44,.54,'#ebce9d');
    for(let i=0;i<3;i++)add('cube',['#b3695a','#639a83','#7a769f'][i],.36*sign-.115+i*.11,.53,.567,.059,.249-.033*i,.036,0,0,(i-1)*.07);
    add('cube',trim,.36*sign,.374,.568,.389,.056,.046);
   }
   for(const x of [-.16,.16])add('cube','#f0d9a8',x,1.169,.22,.31,.053,.28,0,0,-x*.95);
   break;
  case 'facility-greenhouse':
   for(const x of [-.41,0,.41]){
    add('cube','#638b79',x,.85,-.015,.032,.052,1.01);
    add('cube','#4f8574',x,.52,.512,.039,.52,.051);
    add('ball','#91b779',x,.25,.583,.104,.099,.085);
   }
   add('cube','#4f8574',0,.752,.13,1.26,.038,.058);
   break;
  case 'facility-museum':
   for(const x of [-.54,-.36,.36,.54])add('cyl','#f0e3c3',x,.545,.52,.060,.88,.06);
   add('cube','#c8af91',0,.07,.60,.95,.085,.21);
   add('cube','#e5c9a1',0,.024,.706,1.02,.040,.16);
   break;
  case 'facility-wind-hall':
   add('cube','#84576f',0,.84,.58,.48,.079,.07);
   for(let i=0;i<4;i++){
    add('cyl',['#f1cf82','#ba7aa9','#dfa68f','#a9c0a1'][i],-.155+i*.108,.684-i*.042,.616,.022,.226+i*.061,.022);
    object(-.155+i*.108,.81,.622,.023,'#f5d9a1');
   }
   add('cyl','#ba8b62',.20,1.30,-.08,.10,.29,.104);
   add('ball','#dcb67d',.20,1.428,-.08,.132,.075,.128);
   break;
 }
}
