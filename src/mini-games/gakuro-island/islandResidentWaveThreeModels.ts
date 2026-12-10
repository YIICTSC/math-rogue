import type {IslandWaveThreeResidentKind} from './islandResidentWaveThree';

type AddPart=(shape:'ball'|'cone'|'cube'|'cyl',hex:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx?:number,ry?:number,rz?:number)=>void;
const coats={cat:'#5c4b79',elephant:'#83a6ba',penguin:'#3c5784',goat:'#c68b61',parrot:'#468766',mole:'#786078'};
export const isWaveThreeResidentKind=(kind:string):kind is IslandWaveThreeResidentKind=>Object.hasOwn(coats,kind);
export const waveThreeBodyColor=(kind:string)=>isWaveThreeResidentKind(kind)?coats[kind]:undefined;

/** Optional costume and anatomy are merged into the existing vertex-colored actor geometry. */
export function addWaveThreeResident(kind:IslandWaveThreeResidentKind,add:AddPart){
 const ball=(c:string,x:number,y:number,z:number,a:number,b:number,d:number,rx=0,ry=0,rz=0)=>add('ball',c,x,y,z,a,b,d,rx,ry,rz);
 const box=(c:string,x:number,y:number,z:number,a:number,b:number,d:number,rx=0,ry=0,rz=0)=>add('cube',c,x,y,z,a,b,d,rx,ry,rz);
 const cone=(c:string,x:number,y:number,z:number,a:number,b:number,d:number,rx=0,ry=0,rz=0)=>add('cone',c,x,y,z,a,b,d,rx,ry,rz);
 const coat=coats[kind],ink='#352a42',ivory='#fff0d6';
 const eye=(x:number,y:number,z:number)=>{ball(ink,x,y,z,.029,.041,.024);ball('#fff9ec',x-.008,y+.013,z+.020,.009,.011,.006);};
 for(const side of [-1,1]){
   ball(kind==='penguin'?'#d6894f':kind==='goat'?'#765542':coat,side*.106,.072,.057,.087,.055,.122);
 }
 switch(kind){
  case 'cat':
   ball('#c76969',0,.313,.003,.18,.234,.147);
   ball(coat,0,.626,.04,.225,.199,.196);
   ball('#dfc7c4',0,.565,.196,.134,.081,.072);
   ball('#673c62',0,.598,.251,.034,.021,.017);
   for(const s of [-1,1]){
    cone(coat,s*.14,.823,.006,.108,.23,.081,0,0,-s*.33);
    cone('#ce879f',s*.157,.814,.067,.062,.153,.026,0,0,-s*.33);
    eye(s*.085,.665,.214);
    for(const i of [0,1])box('#a9a1ba',s*.169,.584-i*.035,.211,.14,.013,.013,0,0,s*(.14-i*.21));
   }
   for(let i=0;i<=6;i++){
    const t=i*Math.PI/12;
    ball(i===6?'#c29cbd':coat,.176+Math.sin(t)*.143,.193+(1-Math.cos(t))*.259,-.121-Math.sin(t)*.19,.057,.066,.058);
   }
   box('#e7aa69',-.064,.295,.153,.146,.115,.029,0,0,-.23);
   for(const [x,y,c] of [[-.095,.319,'#c76477'],[-.057,.314,'#ebce6a'],[-.071,.279,'#6b9e92']] as const)ball(c,x,y,.176,.013,.013,.009);
   break;
  case 'elephant':
   ball('#719380',0,.333,0,.231,.246,.173);
   ball(coat,0,.648,.026,.219,.212,.185);
   for(const s of [-1,1]){
    ball(coat,s*.22,.613,-.014,.171,.209,.113,0,0,s*.18);
    ball('#c496ac',s*.276,.624,.08,.109,.156,.040,0,0,s*.18);
    eye(s*.097,.695,.195);
   }
   for(let i=0;i<6;i++)ball(coat,.043*(i/5)**2,.614-i*.045,.185+i*.034,.075-i*.006,.071-i*.004,.07-i*.004,.2);
   ball('#738ea9',.046,.382,.365,.047,.041,.035);
   for(const s of [-1,1])ball('#483c62',.046+s*.015,.386,.393,.009,.011,.007);
   box('#e4ad5c',-.092,.352,.175,.119,.056,.032,0,0,.32);
   break;
  case 'penguin':
   ball(coat,0,.337,0,.222,.283,.182);
   ball('#ebe8dc',0,.334,.117,.165,.211,.099);
   ball(coat,0,.639,.019,.202,.188,.174);
   ball('#f5e4da',0,.617,.13,.156,.122,.065);
   ball('#d59557',0,.59,.207,.079,.038,.073);
   for(const s of [-1,1]){
    ball(coat,s*.185,.347,-.032,.077,.19,.078,0,0,s*.27);
    eye(s*.077,.662,.179);
   }
   ball('#b76273',0,.479,.017,.205,.046,.187);
   box('#b76273',.104,.417,.168,.052,.135,.029,0,0,.17);
   box('#f0b9a3',.104,.377,.187,.051,.018,.015,0,0,.17);
   break;
  case 'goat':
   ball('#8f937e',0,.348,0,.174,.236,.15);
   ball(coat,0,.68,.05,.201,.197,.187);
   ball(ivory,0,.604,.205,.128,.077,.075);
   cone('#e5be89',0,.506,.208,.072,.187,.053,0,0,Math.PI);
   ball(ink,0,.639,.267,.037,.022,.018);
   for(const s of [-1,1]){
    ball(coat,s*.191,.68,-.008,.128,.063,.057,0,0,-s*.37);
    ball('#e3aba0',s*.218,.689,.026,.078,.036,.019,0,0,-s*.37);
    cone('#65506a',s*.106,.899,-.044,.062,.262,.06,-.38,0,-s*.18);
    ball('#80647b',s*.126,.909,-.075,.043,.1,.046,-.49,0,-s*.18);
    box(ink,s*.077,.719,.209,.059,.022,.021,0,0,s*.025);
   }
   box('#e1c28a',0,.381,.161,.069,.086,.038,0,0,.12);
   break;
  case 'parrot':
   ball(coat,0,.331,0,.182,.239,.153);
   ball('#d6af58',0,.375,.108,.124,.167,.076);
   ball(coat,0,.634,.019,.197,.191,.185);
   for(let i=0;i<3;i++)ball(i===1?'#da7e64':'#eab368',(i-1)*.045,.846-i*.025,-.018,.045,.134,.042,-.48,0,-(i-1)*.36);
   ball('#d29956',0,.6,.209,.091,.067,.098,-.18);
   ball('#9e5c49',0,.552,.264,.048,.051,.039,.35);
   for(const s of [-1,1]){
    ball('#f3d1a2',s*.103,.662,.157,.082,.083,.048);
    eye(s*.102,.676,.201);
    ball('#4f7b92',s*.165,.351,-.054,.08,.177,.093,0,0,-s*.45);
    ball('#5899a1',s*.184,.329,-.079,.048,.139,.077,0,0,-s*.45);
    ball('#536d89',s*.035,.233,-.216,.045,.075,.206,-.59,0,s*.17);
   }
   break;
  case 'mole':
   ball('#9a866e',0,.329,0,.216,.236,.171);
   ball(coat,0,.645,.026,.229,.179,.187);
   ball('#ad7e86',0,.601,.192,.124,.074,.1);
   ball('#df9ea2',0,.618,.258,.059,.037,.037);
   for(const s of [-1,1]){
    ball(ink,s*.112,.678,.198,.023,.029,.02);
    ball('#ac7884',s*.203,.288,.098,.112,.072,.111,0,-s*.22);
    for(let i=0;i<3;i++)ball('#efc6aa',s*(.151+i*.042),.28,.192,.024,.028,.044);
   }
   ball('#667777',0,.777,-.016,.217,.078,.181);
   ball('#759286',0,.817,-.022,.153,.087,.152);
   box('#d7b690',0,.8,.133,.127,.056,.052);
   box('#e9d9aa',0,.803,.164,.077,.036,.015);
   break;
 }
}
