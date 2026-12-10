import type {IndoorFurnitureWaveEighteenC} from './islandIndoorFurnitureWaveEighteenCData';
export {INDOOR_FURNITURE_WAVE_EIGHTEEN_C,isIndoorFurnitureWaveEighteenC} from './islandIndoorFurnitureWaveEighteenCData';
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
type V3=readonly [number,number,number];
/** Each silhouette is assembled from a different physical form, not a palette variant. */
export function buildIndoorFurnitureWaveEighteenC(id:IndoorFurnitureWaveEighteenC,b:Piece,o:Piece){
 const ash='#c8a374',pine='#b68c64',paper='#eedfc6',plum='#916d93',felt='#87968a',dark='#544754',chestnut='#8b6657',brass='#cba05d';
 const glacial='#8daebc',ice='#b8d7db',mauve='#b090ad',ruby='#b56f78',twine='#dbc39d',glow='#f5cd84',green='#82986d',slate='#546582';
 const rod=(color:string,[x,y,z]:V3,[X,Y,Z]:V3,w=.027)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy,dz);
  const part=b(color,(x+X)/2,(y+Y)/2,(z+Z)/2,w,len,w);
  part.rotation.x=Math.atan2(dz,dy);part.rotation.z=-Math.asin(dx/len);return part;
 };
 const frame=(color:string,points:readonly V3[],w=.027)=>{
  for(let i=0;i<points.length;i++)rod(color,points[i],points[(i+1)%points.length],w);
 };
 const ring=(color:string,[x,y,z]:V3,rx:number,ry:number,w=.024,n=10,flat=false)=>{
  const points=Array.from({length:n},(_,i)=>{
   const a=i*2*Math.PI/n;
   return [x+rx*Math.cos(a),y+(flat?0:ry*Math.sin(a)),z+(flat?ry*Math.sin(a):0)] as const;
  });
  frame(color,points,w);
 };
 const feet=(color:string,x:number,z:number,h:number,w=.046)=>{
  for(const sx of [-x,x])for(const sz of [-z,z])b(color,sx,h*.5,sz,w,h,w);
 };
 const star=(color:string,x:number,y:number,z:number,r:number)=>{
  const poly=Array.from({length:10},(_,i)=>{
   const a=-Math.PI*.5+i*Math.PI*.2,rad=i%2?r*.46:r;
   return [x+rad*Math.cos(a),y+rad*Math.sin(a),z] as const;
  });
  frame(color,poly,.019);
 };
 const plant=(x:number,y:number,z:number,s:number)=>{
  b(chestnut,x,y+.041*s,z,.164*s,.082*s,.148*s);
  o(ash,x,y+.088*s,z,.198*s,.039*s,.175*s);
  o(green,x-.054*s,y+.163*s,z,.10*s,.167*s,.08*s).rotation.z=.62;
  o(felt,x+.050*s,y+.175*s,z-.017*s,.117*s,.173*s,.079*s).rotation.z=-.55;
  o('#a7af7c',x,y+.216*s,z+.041*s,.081*s,.159*s,.069*s).rotation.x=.42;
 };
 switch(id){
 case 'nordicBirchWindowPerch':
  b(ash,0,.178,0,.69,.292,.452);
  b(chestnut,0,.038,.024,.65,.076,.410);
  for(const d of [-1,1]){
   b(pine,d*.329,.339,-.001,.085,.246,.433).rotation.z=-d*.14;
   b(ash,d*.265,.425,-.152,.095,.05,.306).rotation.y=-d*.39;
   o(glacial,d*.185,.361,.044,.229,.086,.329).rotation.y=-d*.11;
  }
  b(ash,0,.529,-.225,.713,.412,.061);b(ice,0,.532,-.178,.638,.317,.027);
  for(const x of [-.147,.147])b(paper,x,.523,-.157,.032,.318,.045);
  o(paper,-.145,.417,-.089,.142,.129,.090).rotation.z=.26;
  o(felt,.162,.409,-.083,.129,.121,.088).rotation.z=-.28;return;
 case 'nordicWovenFootNest':
  o(pine,0,.108,0,.556,.197,.462);
  o(felt,0,.241,0,.545,.181,.443);
  for(let y=0;y<3;y++)for(let i=0;i<8;i++){
   const a=(i+.48*(y%2))*Math.PI*.25;
   o(y%2?paper:twine,.237*Math.cos(a),.142+y*.044,.189*Math.sin(a),.109,.049,.073).rotation.y=-a;
  }
  o(paper,-.051,.306,.029,.337,.077,.230).rotation.y=.17;
  b(pine,.20,.230,.201,.066,.058,.026);return;
 case 'nordicLinenLadder':
  for(const x of [-.261,.261]){
   rod(ash,[x,.052,.193],[x,.979,-.168],.048);
   b(pine,x,.036,.199,.069,.072,.074);
  }
  for(let i=0;i<5;i++){const y=.185+i*.163,z=.144-i*.063;rod(pine,[-.261,y,z],[.261,y,z],.028);}
  for(const [y,z,c,w] of [[.653,.01,glacial,.306],[.434,.102,ruby,.268]] as const){
   b(c,0,y,z,w,.290,.036).rotation.x=-.22;
   for(let i=0;i<6;i++)rod(paper,[-w*.42+i*w*.17,y-.143,z+.019],[-w*.42+i*w*.17,y-.186,z+.029],.012);
  }
  b(felt,.198,.844,-.105,.085,.121,.039).rotation.z=-.11;return;
 case 'nordicSunFoldShade':
  o(ash,0,.046,.028,.326,.087,.321);
  rod(brass,[0,.072,.028],[-.042,.651,.019],.041);
  o(glow,-.042,.754,.018,.201,.276,.200);
  for(let i=0;i<14;i++){
   const a=i*Math.PI/7,r=i%2?.137:.177;
   b(i%2?twine:paper,-.042+r*Math.cos(a),.761,.019+r*Math.sin(a),.054,.287,.043).rotation.y=-a;
  }
  o(ash,-.042,.918,.018,.329,.036,.319);
  rod(dark,[.036,.088,.121],[.211,.035,.259],.015);return;
 case 'nordicWindowCandleBridge':
  b(ash,0,.041,0,.757,.082,.247);
  const posts=[[-.281,.186],[-.142,.312],[0,.406],[.142,.312],[.281,.186]] as const;
  for(const [x,y] of posts){
   b(pine,x,(y+.07)/2,0,.039,y-.07,.039);
   b(brass,x,y,.004,.095,.034,.093);
   o(paper,x,y+.083,.004,.066,.155,.063);
   o(glow,x,y+.187,.004,.039,.069,.037);
  }
  for(let i=1;i<posts.length;i++)rod(ash,[posts[i-1][0],posts[i-1][1]-.05,0],[posts[i][0],posts[i][1]-.05,0],.042);
  b(felt,0,.094,-.063,.295,.027,.038);return;
 case 'nordicOakCordSideboard':
  feet(pine,.278,.146,.127);
  b(ash,0,.351,0,.679,.468,.377);
  b(pine,0,.609,0,.729,.058,.425);
  b(chestnut,-.144,.357,.194,.306,.369,.049);b(dark,.151,.351,.206,.299,.352,.031);
  for(let i=0;i<7;i++){const x=-.269+i*.042;rod(twine,[x,.193,.229],[x+.027,.509,.229],.018);}
  for(let i=0;i<5;i++)rod(pine,[.017,.199+i*.071,.231],[.286,.199+i*.071,.231],.025);
  b(brass,.047,.360,.252,.056,.080,.028);
  o(felt,.245,.675,-.081,.127,.083,.124);return;
 case 'nordicSillPlantRiser':
  for(const x of [-.31,.31]){
   b(pine,x,.094,.031,.053,.183,.538);
   b(ash,x,.269,-.118,.053,.318,.231);
   b(pine,x,.460,-.197,.053,.176,.156);
  }
  b(ash,0,.177,.122,.697,.056,.248);
  b(ash,0,.368,-.032,.697,.055,.222);
  b(ash,0,.553,-.191,.697,.056,.170);
  plant(-.177,.202,.124,.86);plant(.153,.396,-.040,1.0);plant(-.080,.581,-.186,.75);return;
 case 'nordicDaylightScreen':
  feet(pine,.302,.138,.089);
  for(const x of [-.316,.316])b(ash,x,.489,-.024,.053,.862,.055);
  b(pine,0,.943,-.026,.687,.052,.065);
  b(paper,0,.587,-.020,.598,.674,.045);
  for(let i=0;i<5;i++)rod(twine,[-.267,.320+i*.115,.008],[.266,.368+i*.115,.008],.02);
  o(twine,0,.246,.017,.625,.135,.105);
  b(felt,.274,.876,.015,.044,.076,.031);
  rod(brass,[.302,.862,.007],[.302,.437,.007],.013);
  o(brass,.303,.407,.008,.029,.066,.029);return;
 case 'nordicEntryKeyHarbor':
  for(const x of [-.268,.268])rod(pine,[x,.046,.114],[x,.844,-.126],.053);
  b(ash,0,.443,.020,.618,.087,.332);
  b(pine,0,.513,-.108,.539,.058,.051);b(felt,0,.465,.011,.489,.030,.196);
  b(ash,0,.729,-.101,.591,.137,.075);
  for(let i=-1;i<=1;i++){
   const x=i*.142;
   rod(brass,[x,.730,-.058],[x,.692,.019],.027);
   ring(brass,[x,.660,.036],.045,.043,.013,6);
   rod(brass,[x,.614,.038],[x,.550,.038],.018);
  }
  o(glacial,.238,.513,.086,.112,.066,.096);return;
 case 'nordicFeltSleepSeat':
  for(const x of [-.255,.255]){
   rod(ash,[x,.043,.242],[x,.355,.076],.052);
   rod(ash,[x,.042,-.174],[x,.420,-.083],.051);
   rod(ash,[x,.368,.239],[x,.647,-.172],.043);
   b(felt,x,.570,-.058,.082,.099,.274).rotation.x=.34;
  }
  o(glacial,0,.349,.063,.565,.139,.459).rotation.x=.08;
  o(felt,0,.585,-.138,.529,.438,.129).rotation.x=-.52;
  o(paper,0,.789,-.222,.275,.113,.127).rotation.x=-.43;
  o(twine,.178,.397,.188,.186,.062,.155).rotation.y=-.29;return;
 case 'antiqueLetterSorterChiffonier':
  feet(chestnut,.232,.161,.110);
  b(chestnut,0,.539,.003,.546,.881,.374);
  b(dark,0,.994,0,.599,.057,.409);
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
   const x=(col-1)*.172,y=.261+row*.237;
   b(row%2?pine:(col%2?ash:chestnut),x,y,.205,.151,.188,.053);
   b(paper,x,y+.016,.235,.083,.043,.016);
   o(brass,x,y-.049,.237,.047,.036,.027);
  }
  return;
 case 'antiqueHoneyHearthGuard':
  for(const x of [-.306,.306]){
   rod(dark,[x,.071,-.193],[x,.071,.216],.063);
   rod(brass,[x,.071,.009],[x,.676,.009],.052);
   o(brass,x,.708,.009,.079,.091,.074);
  }
  frame(brass,[[-.294,.112,.012],[.294,.112,.012],[.294,.614,.011],[.18,.673,.011],[-.18,.673,.011],[-.294,.614,.011]],.033);
  for(let i=-2;i<=2;i++){
   const x=i*.105;
   rod(dark,[x-.085,.143,.020],[x+.085,.587,.020],.018);
   rod(dark,[x+.085,.143,.017],[x-.085,.587,.017],.018);
  }
  ring(brass,[0,.412,.051],.116,.116,.023,6);
  o(glow,0,.414,.066,.078,.071,.032);return;
 case 'antiqueCarriagePedestalLamp':
  o(chestnut,0,.060,0,.329,.113,.309);
  rod(brass,[0,.101,0],[0,.625,0],.054);
  o(dark,0,.327,0,.110,.150,.104);
  b(brass,0,.637,0,.333,.059,.305);
  for(const x of [-.131,.131])for(const z of [-.112,.112])rod(brass,[x,.653,z],[x*.82,.965,z*.82],.036);
  o(glow,0,.802,0,.179,.223,.175);
  b(dark,0,.980,0,.312,.055,.278);
  ring(brass,[0,1.042,0],.078,.051,.021,8);return;
 case 'antiqueRibbonSlipperChair':
  for(const x of [-.214,.214]){
   rod(chestnut,[x,.044,.178],[x,.317,.154],.061);
   rod(chestnut,[x,.045,-.183],[x,.373,-.152],.059);
   rod(chestnut,[x,.350,-.161],[x*.86,.783,-.219],.050);
  }
  o(ruby,0,.328,.058,.522,.127,.422);
  b(chestnut,0,.796,-.216,.481,.059,.061);
  rod(brass,[-.192,.716,-.179],[.170,.446,-.179],.054);
  rod(brass,[.192,.716,-.177],[-.168,.446,-.177],.054);
  o(ruby,0,.579,-.142,.133,.101,.074);return;
 case 'antiqueUmbrellaDripPlinth':
  b(dark,0,.049,0,.492,.098,.445);
  o(brass,0,.106,0,.431,.051,.379);
  for(const x of [-.179,.179])rod(chestnut,[x,.084,-.157],[x,.654,-.157],.043);
  ring(brass,[0,.548,.006],.190,.161,.029,10,true);
  for(const [x,c,skew] of [[-.090,plum,-.098],[.104,green,.07]] as const){
   o(c,x+.04,.311,.037,.098,.408,.092).rotation.z=skew;
   rod(brass,[x,.154,.038],[x+.047,.734,.038],.026);
   ring(chestnut,[x+.032,.730,.037],.075,.073,.028,9);
  }
  o(ice,0,.130,.030,.178,.018,.172);return;
 case 'antiqueLacePrivacyWing':
  for(const [x,y,z,w] of [[-.284,.436,.073,.195],[0,.502,-.034,.355],[.283,.436,.073,.195]] as const){
   const top=y*1.90,fold=x?Math.sign(x)*.39:0;
   b(chestnut,x,y,z,w,.873*(x?.86:1),.047).rotation.y=fold;
   b(paper,x,y+.014,z+.035,w*.79,.602*(x?.91:1),.029).rotation.y=fold;
   for(let i=0;i<5;i++)b(twine,x,y-.222+i*.082,z+.053,w*.71,.018,.015).rotation.y=fold;
   o(brass,x,top+.065,z,.081,.053,.055);
   rod(chestnut,[x,.037,z-.082],[x,.037,z+.146],.041);
  }
  o(glow,0,.702,.018,.082,.070,.039);return;
 case 'antiqueGiltShellPierMirror':
  b(chestnut,0,.052,0,.505,.102,.302);
  for(const x of [-.214,.214])rod(dark,[x,.08,.091],[x*.84,.788,-.065],.044);
  o(ice,0,.636,-.019,.420,.593,.053);
  ring(brass,[0,.649,.011],.227,.327,.032,14);
  for(let i=-2;i<=2;i++)o(glow,i*.056,.977+(2-Math.abs(i))*.016,.014,.087,.09,.037).rotation.z=i*.26;
  b(brass,0,.305,.002,.249,.055,.093);return;
 case 'antiqueFloralBoxOttoman':
  o(chestnut,0,.138,0,.575,.216,.431);
  o(ruby,0,.266,0,.607,.093,.455);
  o(dark,0,.156,.199,.253,.043,.033);o(brass,0,.154,.224,.096,.052,.027);
  for(let i=0;i<8;i++){
   const a=i*Math.PI*.25;
   o(i%2?plum:ruby,Math.cos(a)*.165,.315,Math.sin(a)*.121,.226,.087,.119).rotation.y=-a;
  }
  o(glow,0,.352,0,.168,.064,.152);return;
 case 'antiqueBootjackSettle':
  feet(chestnut,.265,.190,.166);
  b(pine,0,.219,-.016,.653,.123,.424);o(ruby,0,.309,.029,.562,.088,.337);
  for(const x of [-.298,.298])b(chestnut,x,.415,-.194,.059,.457,.048);
  b(dark,0,.649,-.194,.647,.074,.051);
  for(let i=0;i<4;i++)b(twine,-.214+i*.141,.448,-.186,.105,.278,.038);
  for(const x of [-.064,.064])b(chestnut,.204+x,.067,.232,.104,.059,.247).rotation.y=x*3.4;
  b(brass,.195,.094,.135,.133,.035,.045);return;
 case 'antiqueWallBellCabinet':
  b(chestnut,0,.332,-.088,.501,.641,.332);
  b(pine,0,.678,-.063,.559,.066,.371);
  for(const x of [-.123,.123]){
   b(ash,x,.224,.104,.210,.241,.045);
   o(brass,x*.58,.238,.137,.055,.050,.035);
  }
  b(dark,0,.483,.094,.403,.183,.051);
  for(let i=0;i<4;i++)b(i%2?paper:twine,-.107,.427+i*.026,.131,.177,.021,.101);
  rod(brass,[.131,.498,.141],[.131,.622,.141],.023);
  o(brass,.131,.488,.146,.141,.114,.118);
  o(brass,.131,.433,.153,.175,.033,.139);
  o(dark,.131,.412,.153,.046,.055,.044);return;
 case 'magicLevityWindowPlants':
  b(slate,0,.060,-.08,.721,.117,.302);
  frame(ash,[[-.339,.120,-.177],[.339,.120,-.177],[.339,.933,-.177],[-.339,.933,-.177]],.044);
  b(ice,0,.567,-.196,.637,.719,.026);
  for(const x of [-.136,.136])rod(slate,[x,.165,-.149],[x,.891,-.149],.019);
  plant(-.218,.211,.034,.77);plant(.202,.421,.077,.94);plant(-.094,.637,.151,.79);
  for(const [x,y,z] of [[-.218,.165,.034],[.202,.362,.077],[-.094,.589,.151]] as const){
   o(glow,x,y,z,.054,.064,.055);o(mauve,x+.069,y+.021,z+.022,.020,.031,.021);
  }
  return;
 case 'magicStarTasselDrape':
  for(const x of [-.318,.318]){
   b(slate,x,.047,-.009,.145,.092,.242);
   rod(brass,[x,.077,-.029],[x,1.008,-.029],.045);
   const sign=x<0?-1:1;
   for(let i=0;i<4;i++){
    b(i%2?plum:slate,sign*(.140+i*.051),.689,-.008,.067,.620+i*.10,.088).rotation.z=-sign*(.22-i*.06);
   }
  }
  rod(brass,[-.340,1.016,-.029],[.341,1.016,-.029],.041);
  for(const [x,y] of [[-.095,.703],[.097,.587]] as const){
   rod(twine,[x,.988,.028],[x,y+.071,.028],.019);star(glow,x,y,.040,.065);
  }
  return;
 case 'magicRiddleSideboard':
  feet(slate,.304,.154,.098);
  b(slate,0,.370,0,.716,.558,.394);b(chestnut,0,.664,0,.746,.060,.422);
  b(plum,-.182,.379,.199,.317,.461,.050);b(mauve,.162,.379,.203,.295,.467,.046);
  b(dark,0,.555,.248,.377,.108,.032);
  ring(glow,[-.132,.550,.273],.036,.033,.013,6);
  b(ice,0,.550,.280,.061,.065,.021).rotation.z=.785;
  ntri(b,glow,.127,.555,.276,.043);
  for(const x of [-.166,.177])o(brass,x,.332,.237,.069,.041,.049);
  o(glacial,.218,.737,-.071,.109,.106,.088);return;
 case 'magicEmberCradle':
  for(const x of [-.270,.270]){
   frame(slate,[[x,.048,-.195],[x,.048,.202],[x,.354,.227],[x,.378,-.220]],.039);
   rod(brass,[x,.367,-.219],[x,.367,.220],.046);
  }
  for(const z of [-.170,0,.164])rod(dark,[-.276,.122,z],[.276,.122,z],.044);
  for(const [x,y,z,r] of [[-.120,.186,.065,.09],[.028,.186,-.063,-.13],[.109,.232,.098,.27]] as const){
   b(chestnut,x,y,z,.341,.069,.087).rotation.y=r;
   o(pine,x+.158,y,z,.051,.065,.065);
  }
  for(let i=0;i<5;i++)o(i%2?glow:ruby,-.149+i*.082,.410+Math.sin(i*1.6)*.062,.039*Math.cos(i),.059,.100,.060).rotation.z=i*.22;
  return;
 case 'magicPrismHallMirror':
  o(slate,0,.059,0,.502,.110,.364);
  for(const x of [-.217,.217]){
   rod(plum,[x,.105,-.012],[x,.913,-.012],.071);
   ntri(b,ice,x,.924,-.01,.080);
   b(brass,x,.292,.016,.092,.034,.076);
  }
  b(ice,0,.592,-.015,.378,.589,.048);
  frame(brass,[[-.190,.295,.015],[.190,.295,.015],[.192,.811,.015],[0,.916,.017],[-.192,.811,.015]],.024);
  for(const [i,c] of [ruby,glow,green,glacial,mauve].entries()){
   const x=-.138+i*.070;
   rod(c,[x-.032,.386,.020],[x+.058,.676,.025],.017);
  }
  o(mauve,0,.894,-.019,.074,.107,.060);return;
 case 'magicCometFootCushions':
  o(slate,0,.070,0,.668,.130,.430);
  for(const [x,y,z,w,h,d,c,r] of [[-.196,.221,.016,.307,.253,.261,plum,-.17],[.030,.182,.009,.276,.159,.267,mauve,.25],[.245,.133,.054,.235,.105,.198,glacial,-.4]] as const)o(c,x,y,z,w,h,d).rotation.y=r;
  for(let i=0;i<5;i++)o(i%2?ice:glow,-.051+i*.073,.272-i*.018,-.018+.014*i,.038,.039,.036);
  for(let i=0;i<3;i++)rod(brass,[.238,.143,.071],[.372-i*.057,.113,.105+i*.061],.016);
  return;
 case 'magicSporeFloorLantern':
  o(chestnut,0,.052,0,.369,.098,.316);
  rod(plum,[0,.085,0],[-.037,.671,-.012],.065);
  o(mauve,-.049,.739,-.018,.539,.225,.474);
  o(glow,-.049,.647,-.015,.413,.054,.371);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   o(paper,-.050+Math.cos(a)*.169,.802+.022*(i%3),Math.sin(a)*.169,.052,.043,.053);
   o(glow,Math.cos(a)*.202,.449+.063*(i%3),Math.sin(a)*.181,.036,.053,.035);
  }
  b(felt,.155,.118,.088,.149,.056,.139);return;
 case 'magicMoonSliderChest':
  feet(slate,.208,.145,.074);
  o(plum,0,.275,0,.588,.431,.380);
  b(slate,0,.363,.188,.545,.220,.052);
  b(chestnut,0,.251,.213,.548,.045,.052);b(brass,0,.468,.212,.553,.030,.049);
  for(let i=-2;i<=2;i++){
   const x=i*.086;
   o(glow,x,.356,.221,.067,.077,.034);
   if(i!==0)o(slate,x+(i<0?-.024:.024),.355,.241,.058,.072,.022);
  }
  o(ice,.109,.265,.251,.057,.050,.032);o(mauve,-.172,.517,.020,.181,.063,.125);return;
 case 'magicCloakDryingBough':
  o(ash,0,.047,0,.501,.092,.379);
  rod(chestnut,[0,.070,-.101],[-.024,.813,-.123],.083);
  for(const d of [-1,1]){
   rod(pine,[-.021,.715,-.123],[d*.195,.879,-.092],.061);
   rod(ash,[d*.195,.879,-.092],[d*.303,.853,-.061],.039);
   o(felt,d*.270,.893,-.086,.111,.080,.072).rotation.z=-d*.55;
   b(d<0?plum:slate,d*.179,.563,.040,.188,.486,.044).rotation.z=-d*.28;
   b(paper,d*.230,.388,.054,.078,.135,.040).rotation.z=-d*.29;
   ring(glow,[d*.170,.744,.069],.046,.048,.015,6);
  }
  o(ice,.083,.686,.105,.050,.071,.050);return;
 case 'magicDreamingHoodSeat':
  o(slate,0,.084,-.015,.541,.161,.421);
  o(plum,0,.268,.055,.544,.199,.431);
  frame(mauve,[[-.272,.310,-.105],[.271,.310,-.105],[.310,.573,-.113],[.227,.815,-.112],[.006,.917,-.112],[-.232,.801,-.112],[-.307,.561,-.112]],.071);
  o(slate,0,.579,-.171,.562,.613,.162);o(glacial,0,.386,-.067,.401,.292,.127).rotation.x=-.43;
  for(const x of [-.222,.222])o(mauve,x,.338,.106,.125,.130,.303).rotation.y=x*.53;
  star(glow,0,.799,.025,.080);
  o(paper,.083,.366,.123,.132,.123,.131).rotation.z=.27;return;
 }
}
function ntri(b:Piece,color:string,x:number,y:number,z:number,r:number){
 const top=[x,y+r,z],left=[x-r*.86,y-r*.57,z],right=[x+r*.86,y-r*.57,z];
 for(const [a,v] of [[top,left],[left,right],[right,top]]){
  const dx=v[0]-a[0],dy=v[1]-a[1],len=Math.hypot(dx,dy);
  const m=b(color,(a[0]+v[0])/2,(a[1]+v[1])/2,z,.022,len,.025);
  m.rotation.z=-Math.atan2(dx,dy);
 }
}
