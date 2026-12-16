import type {IslandWaveTwoResidentKind} from './islandResidentWaveTwo';

type AddPart=(shape:'ball'|'cone'|'cube'|'cyl',hex:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx?:number,ry?:number,rz?:number)=>void;
const coats={beaver:'#8e4e34',frog:'#74aa54',deer:'#c19367',bat:'#9b79a9',turtle:'#82ab72',alpaca:'#ead5bc',mallard:'#358274',raccoon:'#8493a7'};
export const isWaveTwoResidentKind=(kind:string):kind is IslandWaveTwoResidentKind=>Object.hasOwn(coats,kind);
export const waveTwoBodyColor=(kind:string)=>isWaveTwoResidentKind(kind)?coats[kind]:undefined;

/** All eight silhouettes are original. Each is baked into one mesh with vertex colors. */
export function addWaveTwoResident(kind:IslandWaveTwoResidentKind,add:AddPart){
 const ball=(c:string,x:number,y:number,z:number,a:number,b:number,d:number,rx=0,ry=0,rz=0)=>add('ball',c,x,y,z,a,b,d,rx,ry,rz);
 const box=(c:string,x:number,y:number,z:number,a:number,b:number,d:number,rx=0,ry=0,rz=0)=>add('cube',c,x,y,z,a,b,d,rx,ry,rz);
 const cone=(c:string,x:number,y:number,z:number,a:number,b:number,d:number,rx=0,ry=0,rz=0)=>add('cone',c,x,y,z,a,b,d,rx,ry,rz);
 const coat=coats[kind],ink='#352942',cream='#fff0d6';
 const eye=(x:number,y:number,z:number)=>{ball(ink,x,y,z,.035,.043,.021);ball('#fff6e5',x-.01,y+.013,z+.017,.012,.012,.009);};
 for(const side of [-1,1]){
  const x=side*.112;
  if(kind!=='mallard')ball(kind==='alpaca'?'#775750':kind==='deer'?'#674b44':coat,x,kind==='deer'?.105:.078,.048,.071,.069,.126);
 }
 switch(kind){
  case 'beaver':
   ball('#c28d42',0,.335,0,.225,.252,.17);
   ball(coat,0,.654,.013,.254,.216,.21);
   ball('#58372f',0,.153,-.321,.14,.065,.26,-.24);
   for(let i=0;i<3;i++)box('#aa7659',0,.211,-.245-i*.07,.165,.013,.014,-.24,0,0);
   for(const side of [-1,1]){
    ball(coat,side*.173,.819,-.037,.083,.105,.051);
    ball('#c17f60',side*.169,.835,.001,.048,.058,.021);
    ball('#e3b082',side*.064,.608,.194,.094,.082,.066);
    eye(side*.103,.695,.208);
    box(cream,side*.023,.552,.245,.04,.063,.029);
   }
   ball(ink,0,.642,.244,.054,.035,.02);
   box('#81629c',.132,.295,.181,.085,.14,.033,0,.1,-.21);
   break;
  case 'frog':
   ball('#d89c5f',0,.297,0,.235,.226,.159);
   ball(coat,0,.588,.03,.282,.177,.207);
   ball('#b6cf77',0,.532,.183,.21,.068,.06);
   for(const side of [-1,1]){
    ball(coat,side*.161,.736,.031,.108,.109,.094);
    ball('#ffffd5',side*.16,.736,.102,.071,.079,.055);
    eye(side*.165,.739,.154);
    ball('#bdd878',side*.197,.193,.038,.109,.085,.104);
   }
   box('#627da9',-.07,.283,.16,.086,.116,.04,0,0,.19);
   box('#e4edeb',-.073,.294,.184,.058,.014,.01,0,0,.19);
   break;
  case 'deer':
   ball('#6f8a69',0,.362,0,.174,.241,.163);
   ball(coat,0,.6,0,.112,.205,.123);
   ball(coat,0,.763,.037,.208,.172,.185);
   ball('#f0cf9c',0,.706,.194,.123,.084,.064);
   ball(ink,0,.74,.247,.041,.033,.018);
   for(const side of [-1,1]){
    ball(coat,side*.189,.856,-.005,.071,.139,.048,0,0,-side*.72);
    ball('#e6b9a4',side*.202,.866,.036,.043,.086,.019,0,0,-side*.72);
    cone('#7d5943',side*.102,.942,-.048,.039,.193,.036,0,0,-side*.2);
    cone('#7d5943',side*.153,.972,-.055,.027,.107,.032,0,0,-side*.72);
    eye(side*.084,.795,.196);
    for(const dy of [0,.044,.088])ball('#efd4a1',side*(.15-dy*.4),.353+dy,.115,.018,.018,.018);
   }
   break;
  case 'bat':
   ball('#605680',0,.335,0,.16,.228,.141);
   ball(coat,0,.654,.032,.207,.178,.18);
   for(const side of [-1,1]){
    cone('#6f5e8b',side*.143,.845,.01,.085,.249,.065,0,0,-side*.33);
    cone('#dca4bf',side*.153,.825,.062,.056,.167,.019,0,0,-side*.33);
    // Membrane and double lobes establish the dramatically wider silhouette.
    cone('#6f537f',side*.316,.458,-.079,.161,.39,.042,0,0,-side*1.01);
    for(let i=0;i<3;i++)ball('#79628e',side*(.247+i*.079),.375+i*.026,-.061,.083,.086-i*.012,.036,0,0,-side*.32);
    eye(side*.078,.682,.192);
    cone(cream,side*.036,.595,.208,.017,.056,.017,0,0,Math.PI);
   }
   ball('#f0ce86',0,.356,.145,.039,.057,.033);
   break;
  case 'turtle':
   ball('#437a78',0,.393,-.136,.264,.317,.192);
   ball('#a3b68b',0,.382,.017,.19,.222,.138);
   for(const side of [-1,1]){
    ball('#799758',side*.203,.429,-.247,.085,.098,.064);
    ball('#8db16f',side*.107,.573,-.251,.092,.083,.061);
    ball(coat,side*.19,.252,.022,.08,.116,.084);
    eye(side*.087,.69,.202);
   }
   ball('#8fb667',0,.398,-.31,.113,.116,.021);
   ball(coat,0,.654,.072,.222,.166,.163);
   ball('#a7c77d',0,.601,.188,.156,.071,.071);
   eye(-.087,.696,.221);eye(.087,.696,.221);
   box('#e0a87e',0,.448,.128,.111,.032,.08,0,0,.17);
   break;
  case 'alpaca':
   ball('#b0a38c',0,.33,-.025,.194,.208,.151);
   ball(coat,0,.54,.017,.113,.234,.12);
   ball(coat,0,.764,.031,.183,.163,.167);
   for(const side of [-1,1]){
    ball('#c69e7c',side*.103,.938,.009,.059,.137,.053,0,0,-side*.28);
    ball('#e0b5ad',side*.112,.934,.044,.031,.092,.03,0,0,-side*.28);
    eye(side*.073,.775,.18);
    for(let i=0;i<3;i++)ball(cream,side*(.057+i*.052),.376+(i%2)*.076,-.022,.085,.067,.16);
   }
   ball('#f6e4c6',0,.712,.177,.09,.075,.054);
   ball('#8e655d',0,.731,.223,.037,.024,.018);
   ball('#bf695a',0,.509,.109,.123,.054,.061);
   box('#b55c53',.063,.415,.139,.067,.188,.03,0,0,.18);
   break;
  case 'mallard':
   ball('#d0b998',0,.333,-.014,.255,.219,.185);
   ball('#386e67',0,.656,.038,.207,.176,.17);
   ball('#f8e8cb',0,.512,.02,.139,.046,.147);
   ball('#df9c47',0,.605,.207,.128,.044,.107);
   for(const side of [-1,1]){
    ball('#aa6746',side*.099,.09,.086,.09,.049,.135);
    ball('#816e78',side*.201,.342,-.057,.081,.126,.19,0,-side*.24,-side*.23);
    ball('#557eaa',side*.236,.349,-.02,.05,.046,.122,0,-side*.24,-side*.23);
    eye(side*.091,.701,.19);
   }
   cone('#d2a678',0,.37,-.201,.102,.151,.1,-1.05);
   box('#743f50',.092,.439,.142,.086,.077,.024,0,0,-.32);
   break;
  case 'raccoon':
   ball('#a48574',0,.32,0,.219,.238,.155);
   ball(coat,0,.653,.018,.246,.196,.185);
   for(const side of [-1,1]){
    ball(coat,side*.173,.81,.011,.085,.089,.055,0,0,-side*.24);
    ball('#d0b3b9',side*.174,.819,.052,.052,.053,.022,0,0,-side*.24);
    ball('#49536c',side*.104,.676,.169,.122,.073,.058,0,0,side*.31);
    eye(side*.083,.682,.221);
   }
   ball('#e1d7c7',0,.601,.173,.138,.071,.067);ball(ink,0,.625,.227,.044,.029,.022);
   for(let i=0;i<5;i++)ball(i%2?'#b2b2b7':'#536378',.136+i*.051,.241+i*.031,-.139-i*.035,.083-i*.006,.082-i*.007,.109,0,-.58,-.32);
   box('#6c6988',.107,.303,.149,.132,.075,.061,0,0,.2);
   box('#d6b890',.109,.303,.184,.043,.037,.009,0,0,.2);
   break;
 }
}
