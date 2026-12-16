import * as T from 'three';
import type {OriginalInsectId} from './insectCatalog';
type P = readonly [number,number,number];
export const insectCaseScale=(slots:number,flutter=false)=>flutter?.49:slots>=7?.32:slots>=5?.47:.63;

export function buildOriginalInsect(id:OriginalInsectId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),wings:T.Group[]=[],fronds:T.Group[]=[];
 const sphere=own(new T.SphereGeometry(1,12,8)),rod=own(new T.CylinderGeometry(.65,1,1,6)),ink='#40343c',cream='#fff1cd';
 const mesh=(geo:T.BufferGeometry,c:string,p:P,s:P,parent:T.Object3D=root)=>{
  const m=new T.Mesh(geo,paint(c));m.position.set(...p);m.scale.set(...s);parent.add(m);return m;
 };
 const ball=(c:string,p:P,s:P,parent:T.Object3D=root)=>mesh(sphere,c,p,s,parent);
 const beam=(c:string,a:P,b:P,r:number,parent:T.Object3D=root)=>{
  const start=new T.Vector3(...a),end=new T.Vector3(...b),vec=end.clone().sub(start),mid=start.clone().lerp(end,.5);
  const m=mesh(rod,c,[mid.x,mid.y,mid.z],[r,vec.length(),r],parent);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize());
 };
 const chain=(c:string,r:number,...points:P[])=>{for(let i=1;i<points.length;i++)beam(c,points[i-1],points[i],r);};
 const head=(c:string,z:number,w=.042,y=.063)=>{
  ball(c,[0,y,z],[w,.028,.035]);
  for(const side of [-1,1])ball(ink,[side*w*.82,y+.012,z-.011],[.011,.013,.012]);
 };
 const wing=(side:number,baseZ:number,c:string,outline:readonly (readonly [number,number])[],mark?:P)=>{
  const group=new T.Group();group.position.set(0,.084,baseZ);root.add(group);wings.push(group);
  const shape=new T.Shape();outline.forEach(([x,y],i)=>i?shape.lineTo(side*x,y):shape.moveTo(side*x,y));shape.closePath();
  const m=mesh(own(new T.ExtrudeGeometry(shape,{depth:.003,steps:1,bevelEnabled:false})),c,[0,0,0],[1,1,1],group);
  m.rotation.x=-Math.PI/2;
  if(mark){const [x,z,r]=mark;ball('#835962',[side*x,.006,z],[r,.006,r*.83],group);ball(cream,[side*x,.01,z],[r*.42,.004,r*.37],group);}
  return group;
 };
 const legs=(extent:number,y=.042)=>{
  for(const side of [-1,1])for(let l=0;l<3;l++){
   const z=(l-1)*.044;
   chain(ink,.0055,[side*.022,y,z],[side*extent*.75,y+.003,z+.012],[side*extent,.013,z+.036]);
  }
 };
 if(id==='islandGrasshopper'){
  ball(color,[0,.068,.044],[.03,.038,.113]);head('#788e47',-.067,.029);
  for(const side of [-1,1]){
   const thigh=ball('#c0c783',[side*.046,.073,.069],[.024,.026,.075]);thigh.rotation.x=.54;thigh.rotation.y=side*.25;
   chain(ink,.008,[side*.06,.111,.023],[side*.096,.019,.135],[side*.115,.013,.16]);
   chain('#7d8f4f',.006,[side*.018,.057,-.036],[side*.052,.028,-.069],[side*.066,.012,-.095]);
   chain('#7d8f4f',.005,[side*.019,.055,.011],[side*.047,.029,.006],[side*.072,.012,-.002]);
   chain(ink,.004,[side*.016,.080,-.091],[side*.028,.096,-.136],[side*.044,.10,-.163]);
  }
 }else if(id==='islandEarwig'){
  for(let i=0;i<5;i++)ball(i%2?'#ac6753':color,[0,.049,.017+i*.025],[.043-i*.003,.029-i*.002,.028]);
  head('#6b4340',-.059,.03);legs(.072);
  for(const side of [-1,1]){
   chain(ink,.012,[side*.018,.047,.124],[side*.046,.044,.169],[side*.047,.043,.195],[side*.018,.044,.219]);
   chain(ink,.004,[side*.017,.07,-.076],[side*.05,.07,-.122],[side*.064,.066,-.151]);
  }
 }else if(id==='islandHoneybee'){
  ball('#9d754d',[0,.066,-.04],[.051,.047,.052]);head('#504148',-.087,.036);
  for(let i=0;i<5;i++){const s=[.045,.062,.065,.055,.034][i];ball(i%2?ink:color,[0,.063,.014+i*.023],[s,s*.77,.034]);}
  legs(.085);
  for(const side of [-1,1]){
   ball('#ffbf53',[side*.084,.027,.062],[.023,.024,.02]);
   wing(side,-.018,'#d8ebf1',[[.008,.005],[.10,.045],[.137,.024],[.117,-.018],[.054,-.048],[.011,-.03]]);
   wing(side,.024,'#c3d9df',[[.009,.005],[.081,.018],[.116,-.013],[.087,-.057],[.047,-.067],[.015,-.037]]);
  }
 }else if(id==='islandHoverfly'){
  for(let i=0;i<5;i++)ball(i%2?color:ink,[0,.052,.005+i*.026],[.057-i*.005,.023,.032]);
  head('#71564b',-.052,.044,.071);for(const s of [-1,1]){
   ball('#883f50',[s*.041,.081,-.06],[.024,.021,.024]);
   wing(s,-.013,'#c5e3dd',[[.01,0],[.125,.006],[.16,-.018],[.174,-.052],[.14,-.066],[.025,-.035]]);
  }legs(.078);
 }else if(id==='islandDragonfly'){
  ball(color,[0,.071,.02],[.023,.025,.078]);head('#6f515a',-.06,.044,.083);
  for(let i=0;i<7;i++)ball(i%2?'#ed9b64':color,[0,.067,.039+i*.025],[.021-i*.00165,.019-i*.0011,.022]);
  for(const s of [-1,1]){
   wing(s,-.024,'#bee0e3',[[.01,.013],[.145,.025],[.204,.005],[.196,-.024],[.135,-.027],[.018,-.002]]);
   wing(s,.011,'#e1ece4',[[.014,.016],[.154,.014],[.182,-.008],[.166,-.032],[.100,-.038],[.015,-.010]]);
  }legs(.065);
 }else if(id==='islandStagBeetle'){
  ball(color,[0,.077,.061],[.078,.062,.105]);ball('#956655',[0,.082,-.04],[.061,.051,.053]);head(ink,-.091,.047,.08);legs(.11);
  for(const s of [-1,1]){
   chain(ink,.018,[s*.028,.081,-.105],[s*.06,.087,-.145],[s*.064,.087,-.181],[s*.040,.093,-.216]);
   beam(ink,[s*.06,.087,-.166],[s*.037,.093,-.173],.012);
  }
 }else if(id==='islandLonghorn'){
  for(const s of [-1,1]){
   ball(color,[s*.028,.061,.049],[.034,.04,.119]);
   for(let i=0;i<4;i++)ball(cream,[s*(i%2?.045:.027),.095,.007+i*.03],[.009,.008,.012]);
   chain(ink,.007,[s*.021,.088,-.063],[s*.074,.115,-.123],[s*.124,.12,-.164],[s*.168,.10,-.171]);
  }head(color,-.069,.034);legs(.093);
 }else if(id==='islandSilkMoth'){
  ball('#997353',[0,.065,.032],[.036,.035,.105]);head('#765448',-.073,.027);
  for(const s of [-1,1]){
   wing(s,-.026,color,[[.012,.016],[.111,.081],[.157,.073],[.187,.04],[.15,-.018],[.078,-.047],[.017,-.023]],[.104,-.012,.023]);
   wing(s,.047,'#d8a980',[[.014,.012],[.084,.024],[.132,-.009],[.15,-.046],[.114,-.087],[.052,-.091],[.017,-.067]],[.090,.057,.026]);
   chain('#79504f',.005,[s*.007,.080,-.09],[s*.033,.096,-.13],[s*.059,.096,-.149]);
  }legs(.063);
 }else if(id==='islandAnt'){
  // Raised oval gaster with a waist narrow enough to read at inventory scale.
  ball(color,[0,.065,.096],[.052,.048,.069]);ball('#675455',[0,.064,.027],[.012,.016,.03]);
  ball(color,[0,.063,-.018],[.03,.027,.046]);head('#645158',-.07,.039,.071);
  legs(.076,.062);
  for(const s of [-1,1]){
   chain(ink,.005,[s*.016,.084,-.091],[s*.048,.106,-.13],[s*.074,.093,-.152]);
   chain('#79544a',.009,[s*.016,.064,-.089],[s*.029,.06,-.111],[s*.009,.06,-.124]);
  }
 }else if(id==='islandTigerBeetle'){
  // Flat running beetle: tall eyes, six outward-running legs, paired open jaws.
  for(const s of [-1,1]){
   ball(color,[s*.028,.062,.056],[.037,.034,.101]);
   for(let i=0;i<3;i++)ball('#f9d39e',[s*(.043-i*.007),.092,.015+i*.038],[.009,.004,.012]);
   ball('#473b56',[s*.039,.092,-.058],[.025,.026,.027]);
   chain('#844b55',.009,[s*.019,.058,-.101],[s*.041,.052,-.135],[s*.013,.053,-.154]);
   chain(ink,.004,[s*.016,.083,-.084],[s*.042,.105,-.119],[s*.066,.123,-.16]);
   for(let i=0;i<3;i++){
    const z=-.044+i*.038;
    chain('#795a67',.006,[s*.026,.058,z],[s*(.077+i*.007),.062,z-.038+i*.029],[s*(.132+i*.008),.013,z-.063+i*.057]);
   }
  }
  ball('#528f7c',[0,.072,-.033],[.037,.027,.047]);head('#5b9280',-.072,.039,.067);
 }else if(id==='islandSilverfish'){
  // Overlapping scales and three distinct caudal filaments.
  for(let i=0;i<8;i++){
   const w=.049-i*.004;
   ball(i%2?'#acb9bd':color,[0,.046,.003+i*.019],[w,.028-i*.001,.023]);
  }
  head('#a2afb5',-.042,.038,.051);legs(.066);
  for(const s of [-1,1]){
   chain('#667882',.004,[s*.01,.036,.151],[s*.043,.025,.182],[s*.068,.015,.223]);
   chain('#667882',.0035,[s*.016,.071,-.062],[s*.041,.065,-.115],[s*.06,.036,-.171]);
  }
  chain('#667882',.004,[0,.038,.153],[0,.027,.195],[.005,.014,.245]);
 }else if(id==='islandLacewing'){
  ball(color,[0,.073,.052],[.023,.025,.102]);head('#b1c875',-.054,.028,.075);legs(.065,.067);
  for(const s of [-1,1]){
   ball('#d99751',[s*.024,.095,-.066],[.01,.011,.012]);
   chain('#537058',.0035,[s*.01,.086,-.069],[s*.044,.101,-.121],[s*.067,.089,-.169]);
   for(const [z,tone,span] of [[-.020,'#e7eccd',1],[.023,'#cedeb2',.83]] as const){
    const g=wing(s,z,tone,[[.01,.01],[.066*span,-.008],[.131*span,-.043],[.155*span,-.086],[.139*span,-.115],[.107*span,-.098],[.037*span,-.051],[.009,-.02]]);
    // Wing veins are raised shallow lines and follow the wing animation.
    const ends=[.066,.089,.114,.133] as const;
    beam('#9aae75',[s*.012,.004,.014],[s*.145*span,.004,.094],.0025,g);
    ends.forEach((x,i)=>beam('#a8b687',[s*(x-.016)*span,.004,.036+i*.015],[s*x*span,.004,.013+i*.027],.0019,g));
   }
  }
 }else if(id==='islandPlumeMoth'){
  // Characteristic T silhouette; narrow, cleft plumes rather than broad wings.
  ball(color,[0,.066,.041],[.018,.02,.092]);head('#885441',-.05,.024,.068);
  for(const s of [-1,1]){
   wing(s,-.028,'#c69473',[[.01,.004],[.144,.008],[.206,.002],[.229,-.011],[.168,-.017],[.219,-.024],[.193,-.037],[.136,-.035],[.047,-.018]]);
   chain('#755340',.004,[s*.012,.067,.013],[s*.058,.023,.07],[s*.074,.01,.118]);
   chain('#755340',.004,[s*.014,.064,.033],[s*.045,.023,.104],[s*.052,.01,.147]);
   chain('#755340',.004,[s*.012,.064,-.014],[s*.049,.039,-.077],[s*.069,.013,-.104]);
  }
 }else if(id==='islandWeevil'){
  // Round wing cases and a single curved rostrum, never two beetle mandibles.
  ball(color,[0,.069,.054],[.073,.057,.097]);ball('#725449',[0,.073,-.035],[.039,.035,.048]);head('#825d46',-.066,.034);
  chain('#65483b',.015,[0,.065,-.083],[0,.059,-.109],[0,.04,-.147],[0,.024,-.167]);legs(.095,.057);
  for(const s of [-1,1]){
   chain(ink,.004,[s*.005,.045,-.139],[s*.037,.067,-.125],[s*.06,.089,-.145]);
   for(let i=0;i<3;i++)ball('#b88763',[s*(.029+i%2*.013),.117,.022+i*.031],[.009,.004,.021]);
  }
 }else if(id==='islandJewelBeetle'){
  // Long tapered elytra, each topped by a raised copper stripe.
  ball(color,[0,.068,.046],[.057,.047,.125]);ball('#58775c',[0,.074,-.055],[.051,.042,.042]);head('#4d786d',-.091,.036);
  for(const s of [-1,1]){
   const shell=ball('#479976',[s*.025,.079,.051],[.03,.041,.119]);shell.rotation.y=-s*.10;
   chain('#b57e58',.006,[s*.023,.107,-.029],[s*.035,.121,.02],[s*.031,.116,.079],[s*.02,.096,.133]);
   chain(ink,.004,[s*.014,.079,-.108],[s*.045,.087,-.135],[s*.055,.083,-.165]);
  }
  legs(.08,.055);
 }else if(id==='islandWalkingStick'){
  // Articulated twig-like body; its six uneven elbows are visible side-on.
  beam(color,[0,.062,-.119],[0,.076,-.038],.014);
  beam('#898562',[0,.076,-.038],[.013,.084,.049],.017);
  beam(color,[.013,.084,.049],[.01,.059,.19],.014);
  head('#a39770',-.119,.018,.063);
  for(const s of [-1,1]){
   chain('#777556',.006,[s*.008,.064,-.095],[s*.057,.126,-.134],[s*.11,.016,-.173],[s*.126,.012,-.193]);
   chain('#777556',.006,[s*.009,.077,-.039],[s*.083,.116,-.018],[s*.119,.016,.039]);
   chain('#777556',.006,[s*.02,.080,.024],[s*.091,.110,.082],[s*.135,.017,.169]);
   chain('#736455',.003,[s*.008,.068,-.129],[s*.025,.081,-.172],[s*.038,.077,-.207]);
  }
 }else if(id==='islandFirefly'){
  ball(color,[0,.066,.044],[.042,.035,.108]);head('#6b4648',-.061,.027,.06);legs(.073);
  ball('#c4db83',[0,.057,.113],[.041,.036,.038]);
  ball('#e6eeb1',[0,.068,.145],[.029,.022,.02]);
  for(const side of [-1,1]){
   ball('#473946',[side*.021,.076,.035],[.025,.024,.085]);
   chain('#916354',.006,[side*.014,.072,-.074],[side*.04,.083,-.12],[side*.054,.069,-.142]);
  }
 }else if(id==='islandMoleCricket'){
  ball(color,[0,.071,.057],[.056,.044,.103]);ball('#735640',[0,.074,-.023],[.052,.04,.05]);head('#ad805b',-.068,.036);
  for(const side of [-1,1]){
   const hand=ball('#be9067',[side*.071,.038,-.084],[.034,.025,.031]);hand.rotation.y=side*.42;
   for(let i=0;i<3;i++)chain('#755139',.007,[side*(.053+i*.013),.036,-.092],[side*(.057+i*.014),.019,-.128+i*.005]);
   chain('#8e654b',.008,[side*.023,.061,.019],[side*.064,.072,.046],[side*.099,.014,.065]);
   chain('#9c7453',.009,[side*.026,.061,.074],[side*.087,.059,.114],[side*.111,.014,.148]);
   chain(ink,.004,[side*.017,.073,-.093],[side*.034,.088,-.131],[side*.045,.081,-.161]);
  }
 }else if(id==='islandAntlion'){
  for(let i=0;i<5;i++){
   const w=[.051,.073,.066,.052,.033][i];ball(i%2?'#896d56':color,[0,.044,.02+i*.025],[w,.034,.028]);
  }
  head('#9b7758',-.041,.029,.049);legs(.070,.043);
  for(const side of [-1,1]){
   chain('#775645',.010,[side*.02,.045,-.061],[side*.045,.048,-.089],[side*.047,.051,-.135],[side*.027,.054,-.172]);
   beam('#88654a',[side*.045,.049,-.110],[side*.027,.052,-.123],.006);
   beam('#88654a',[side*.045,.05,-.132],[side*.028,.053,-.143],.006);
  }
 }else if(id==='islandAssassinBug'){
  const shield=mesh(own(new T.OctahedronGeometry(1,0)),color,[0,.072,.027],[.068,.059,.11]);shield.rotation.y=Math.PI/4;
  ball('#a37062',[0,.079,-.034],[.050,.027,.041]);head('#633f48',-.078,.025,.062);
  chain('#512f3f',.008,[0,.058,-.084],[0,.041,-.118],[0,.028,-.106]);
  for(const side of [-1,1]){
   for(let i=0;i<3;i++)chain('#7a4e56',.006,[side*.023,.059,-.021+i*.043],[side*.073,.071,-.046+i*.056],[side*.111,.012,-.062+i*.08]);
   chain(ink,.004,[side*.01,.07,-.096],[side*.048,.081,-.139],[side*.071,.070,-.164]);
  }
 }else if(id==='islandSandWasp'){
  ball('#574148',[0,.077,-.044],[.036,.035,.052]);head('#62434a',-.094,.025,.072);
  chain(ink,.009,[0,.073,-.016],[0,.086,.042],[0,.082,.084]);
  ball(color,[0,.073,.128],[.037,.034,.061]);ball('#cd9163',[0,.075,.099],[.031,.025,.022]);
  for(const side of [-1,1]){
   wing(side,-.031,'#ddd1bb',[[.01,.003],[.11,.003],[.159,-.047],[.151,-.073],[.097,-.083],[.015,-.026]]);
   chain(ink,.0035,[side*.011,.085,-.109],[side*.034,.107,-.134],[side*.049,.108,-.162]);
   for(let i=0;i<3;i++)chain('#795447',.005,[side*.017,.061,-.035+i*.02],[side*.06,.035,-.025+i*.035],[side*.083,.009,-.057+i*.056]);
  }
 }else if(id==='islandBagworm'){
  // Irregular crossed twigs give the portable case a readable silhouette.
  ball(color,[0,.059,.047],[.06,.047,.102]);head('#4c4241',-.069,.024,.045);
  const twigs=['#5b493d','#a98353','#7a704b'];
  for(let i=0;i<13;i++){
   const a=i*2.3999,x=.056*Math.cos(a),y=.053+.038*Math.abs(Math.sin(a)),z=-.043+i*.013;
   beam(twigs[i%3],[x*.73,y,z-.024],[x*1.24,y+.019,z+.045],.008+i%3*.002);
  }
  for(const side of [-1,1])for(let i=0;i<3;i++)chain('#59463e',.005,[side*.012,.039,-.047-i*.013],[side*.027,.026,-.048-i*.016],[side*.044,.012,-.067-i*.012]);
 }else if(id==='islandDungBeetle'){
  // Show the beetle beside (not attached to) its separate round ball.
  ball('#8a724e',[0,.056,.146],[.057,.052,.056]);
  for(let i=0;i<6;i++){const a=i*1.11;ball('#9f845f',[.036*Math.sin(a),.079,.146+.036*Math.cos(a)],[.018,.009,.014]);}
  ball(color,[0,.062,.014],[.056,.048,.072]);ball('#78605d',[0,.07,-.047],[.045,.034,.054]);head('#594551',-.089,.041,.057);
  for(const side of [-1,1]){
   chain('#484049',.009,[side*.027,.052,-.067],[side*.070,.027,-.091],[side*.086,.013,-.12]);
   chain('#484049',.009,[side*.032,.057,-.013],[side*.068,.031,-.008],[side*.097,.012,.015]);
   chain('#484049',.01,[side*.028,.053,.042],[side*.071,.035,.078],[side*.046,.038,.125]);
  }
 }else if(id==='islandLanternfly'){
  ball('#a88372',[0,.066,.048],[.031,.031,.092]);head('#6c5d67',-.066,.030,.07);legs(.066,.052);
  for(const side of [-1,1]){
   const g=wing(side,-.028,color,[[.01,.003],[.063,.014],[.123,-.018],[.166,-.062],[.169,-.103],[.136,-.128],[.083,-.108],[.018,-.054]]);
   g.rotation.z=side*.20;
   for(let i=0;i<4;i++)ball('#665365',[side*(.06+.025*i),.006,.024+i*.018],[.012,.004,.008],g);
  }
 }else if(id==='islandStonefly'){
  // Flat stream insect — the two tail filaments are not antennae.
  for(let i=0;i<6;i++)ball(i%2?'#8c795f':color,[0,.052,-.015+i*.024],[.036-i*.003,.024,.031]);
  head('#65594b',-.065,.034,.057);legs(.078,.047);
  for(const s of [-1,1]){
   wing(s,-.024,'#baae90',[[.008,.006],[.062,-.003],[.089,-.058],[.064,-.108],[.032,-.127],[.009,-.104]]);
   wing(s,.016,'#998b74',[[.009,.003],[.043,-.015],[.052,-.056],[.033,-.111],[.015,-.119],[.007,-.082]]);
   chain('#554d43',.004,[s*.014,.044,.118],[s*.029,.034,.156],[s*.053,.026,.202]);
   chain('#62584a',.004,[s*.013,.069,-.085],[s*.031,.081,-.13],[s*.044,.077,-.164]);
  }
 }else if(id==='islandCraneFly'){
  // Long suspended legs, narrow abdomen and a single pair of wings.
  ball(color,[0,.112,.065],[.018,.022,.102]);ball('#79694f',[0,.12,-.034],[.032,.032,.042]);head('#75604c',-.068,.027,.119);
  for(const s of [-1,1]){
   wing(s,-.018,'#d9d0af',[[.009,.005],[.10,.006],[.145,-.026],[.157,-.052],[.133,-.067],[.04,-.048],[.009,-.016]]).position.y=.132;
   for(let i=0;i<3;i++){
    const z=-.057+i*.042;
    chain('#665741',.0045,[s*.020,.108,z],[s*(.066+i*.008),.104,z-.017],[s*(.107+i*.014),.065,z-.045+i*.032],[s*(.148+i*.01),.012,z-.074+i*.062]);
   }
   chain(ink,.0035,[s*.013,.127,-.088],[s*.033,.144,-.126],[s*.051,.131,-.161]);
  }
 }else if(id==='islandGroundBeetle'){
  // Parallel grooves follow its ribbed wing cases.
  ball('#4b495b',[0,.066,.051],[.066,.045,.108]);ball('#5d586a',[0,.066,-.047],[.054,.036,.044]);head('#453d50',-.086,.034,.058);legs(.096);
  for(const s of [-1,1]){
   for(let i=0;i<4;i++){const x=s*(.013+i*.012);
    chain(i%2?color:'#79708a',.005,[x,.086,-.028],[x,.104+i*-.005,.021],[x*.93,.101+i*-.005,.079],[x*.58,.082,.13]);
   }
   chain(ink,.004,[s*.014,.071,-.102],[s*.036,.082,-.127],[s*.066,.083,-.15]);
  }
 }else if(id==='islandScorpionfly'){
  ball(color,[0,.071,-.022],[.029,.032,.057]);head('#6e5850',-.065,.024,.075);
  chain('#815f4b',.009,[0,.066,-.071],[0,.043,-.11],[0,.03,-.135]);
  chain('#915d4c',.019,[0,.065,.024],[0,.074,.081],[0,.104,.132],[0,.153,.154],[0,.179,.119]);
  ball('#a76154',[0,.175,.113],[.021,.022,.029]);legs(.069);
  for(const s of [-1,1]){
   wing(s,-.022,'#d4c191',[[.01,.004],[.104,.018],[.147,.002],[.167,-.028],[.139,-.061],[.034,-.042],[.008,-.015]],[.113,.018,.012]);
   wing(s,.027,'#bda980',[[.01,.008],[.119,.002],[.131,-.030],[.091,-.060],[.027,-.039],[.008,-.013]],[.091,.022,.010]);
  }
 }else if(id==='islandRobberFly'){
  ball(color,[0,.077,.073],[.022,.028,.103]);ball('#846f61',[0,.082,-.035],[.047,.047,.051]);head('#645355',-.081,.043,.081);
  for(const s of [-1,1]){
   ball('#7b3d4d',[s*.038,.104,-.083],[.022,.023,.026]);
   for(let i=0;i<4;i++)beam('#b4a084',[s*(.013+i*.006),.067,-.101],[s*(.026+i*.006),.036,-.119+i*.003],.0038);
   wing(s,-.013,'#c9b69a',[[.012,.007],[.046,.006],[.112,-.048],[.147,-.083],[.139,-.109],[.117,-.122],[.034,-.048],[.01,-.013]]);
   for(let i=0;i<3;i++)chain('#665346',.006,[s*.027,.065,-.041+i*.028],[s*.067,.083,-.043+i*.044],[s*.083,.011,-.070+i*.07]);
  }
 }else if(id==='islandSnakefly'){
  // Upright prothorax like a raised neck, with paired folded wings.
  ball(color,[0,.07,.066],[.027,.027,.097]);ball('#836f50',[0,.082,-.013],[.031,.031,.042]);
  chain('#82664e',.020,[0,.079,-.014],[0,.114,-.039],[0,.169,-.061],[0,.180,-.084]);
  head('#856248',-.089,.029,.18);legs(.069,.06);
  for(const s of [-1,1]){
   wing(s,.015,'#d0cbb1',[[.01,.006],[.055,.004],[.071,-.051],[.067,-.12],[.051,-.156],[.024,-.161],[.009,-.106]]);
   wing(s,.038,'#aaab8d',[[.01,.005],[.045,-.014],[.055,-.085],[.042,-.130],[.025,-.136],[.008,-.085]]);
   chain('#5c4c43',.0038,[s*.013,.192,-.11],[s*.035,.213,-.143],[s*.043,.217,-.173]);
  }
 }else if(id==='islandLeafBeetle'){
  // Short, exceptionally domed elytra, separated by a visible top seam.
  ball('#413f72',[0,.063,.019],[.075,.051,.096]);ball('#524a81',[0,.074,-.043],[.044,.038,.044]);head('#4d5277',-.072,.034,.063);
  for(const s of [-1,1]){
   ball(color,[s*.032,.086,.029],[.044,.055,.075]);
   for(let i=0;i<4;i++)ball('#888dbe',[s*(.026+.014*(i%2)),.129,.00+i*.022],[.005,.004,.005]);
   chain('#403b64',.005,[s*.015,.079,-.089],[s*.037,.085,-.115],[s*.068,.072,-.128]);
  }legs(.090);
 }else if(id==='islandStinkBug'){
  // Wide pentagonal shield, with no wings flared into a butterfly silhouette.
  const outline=new T.Shape();outline.moveTo(0,.117);outline.lineTo(.074,.054);outline.lineTo(.090,-.031);outline.lineTo(.042,-.078);outline.lineTo(-.042,-.078);outline.lineTo(-.090,-.031);outline.lineTo(-.074,.054);outline.closePath();
  const shield=mesh(own(new T.ExtrudeGeometry(outline,{depth:.025,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:2,steps:1})),color,[0,.062,.014],[1,1,1]);shield.rotation.x=Math.PI/2;
  head('#536b48',-.079,.027,.058);legs(.112);
  for(const s of [-1,1]){
   chain('#b7b771',.005,[s*.055,.067,-.007],[s*.044,.067,.022],[s*.004,.067,.065]);
   chain('#527046',.004,[s*.012,.067,-.093],[s*.04,.076,-.125],[s*.055,.073,-.158]);
  }

 }else if(id==='islandBristletail'){
  // High-backed thorax, a tapered segmented abdomen and three tail filaments.
  ball(color,[0,.055,-.058],[.055,.048,.083]);
  for(let i=0;i<5;i++)ball(i%2?'#a0998e':'#696456',[0,.044-i*.005,.004+i*.025],[.050-i*.007,.034-i*.005,.028]);
  head('#80766c',-.110,.032,.056);legs(.066,.043);
  for(const side of [-1,1]){
   chain('#a9a092',.004,[side*.021,.066,-.129],[side*.063,.081,-.172],[side*.077,.070,-.201]);
   chain('#b4aa96',.003,[side*.016,.028,.119],[side*.033,.031,.165],[side*.057,.020,.202]);
  }
  chain('#c1b7a0',.0034,[0,.027,.123],[0,.029,.172],[0,.018,.218]);
 }else if(id==='islandOilBeetle'){
  // Broad rounded abdomen remains visible under tiny overlapping wing covers.
  for(let i=0;i<5;i++)ball(i%2?'#514866':color,[0,.052,.008+i*.028],[.055+.024*Math.sin(i*.67),.047,.039]);
  ball('#3a3552',[0,.056,-.040],[.047,.042,.050]);head('#433c58',-.093,.040,.067);
  for(const side of [-1,1]){
   const cap=ball('#4b456e',[side*.026,.087,.002],[.040,.027,.059]);cap.rotation.y=side*.22;
   chain('#4a4164',.006,[side*.012,.084,-.111],[side*.042,.114,-.147],[side*.062,.085,-.175]);
   for(let j=0;j<3;j++)chain(ink,.007,[side*.019,.052,-.056+j*.040],[side*.067,.056,-.072+j*.059],[side*.091,.012,-.058+j*.067]);
  }
 }else if(id==='islandAntCricket'){
  // A compact wingless body, oversized folded jumping legs, and long antennae.
  ball(color,[0,.054,.038],[.066,.049,.069]);ball('#b98467',[0,.058,-.035],[.046,.046,.046]);head('#ac7259',-.073,.044,.057);
  for(const side of [-1,1]){
   ball('#c49072',[side*.045,.044,.057],[.027,.035,.055]).rotation.y=side*.36;
   chain('#89523d',.008,[side*.047,.052,.042],[side*.087,.028,.088],[side*.100,.013,.118],[side*.083,.011,.139]);
   for(let j=0;j<2;j++)chain('#995d49',.005,[side*.021,.049,-.041+j*.037],[side*.062,.043,-.036+j*.037],[side*.073,.011,-.009+j*.037]);
   chain('#af816b',.004,[side*.021,.071,-.097],[side*.054,.085,-.130],[side*.114,.071,-.160]);
  }
 }else if(id==='islandFlowerChafer'){
  // Rounded oval shell; raised pale marks and a distinct pointed scutellum.
  ball('#4c6846',[0,.049,.030],[.074,.040,.100]);ball(color,[0,.066,-.048],[.058,.043,.048]);head('#426747',-.079,.037,.060);
  for(const side of [-1,1]){
   ball(color,[side*.027,.071,.034],[.048,.041,.084]);
   for(let j=0;j<4;j++)ball('#ddd4a1',[side*(.040+j%2*.014),.100,.006+j*.023],[.009,.005,.006]);
   chain('#446040',.004,[side*.015,.070,-.099],[side*.038,.085,-.119],[side*.055,.071,-.121]);
  }
  ball('#b7c07a',[0,.101,-.009],[.018,.012,.024]);legs(.086,.039);
 }else if(id==='islandClearwingMoth'){
  // An olive thorax, red abdominal band, and four pale vein-framed wings.
  ball(color,[0,.080,-.036],[.047,.045,.065]);head('#6d793d',-.084,.031,.087);
  ball('#b8504e',[0,.071,.055],[.052,.039,.055]);
  ball('#776855',[0,.066,.108],[.045,.028,.044]);
  for(const side of [-1,1]){
   wing(side,.006,'#c8c8a9',[[0,.003],[.038,.006],[.147,.053],[.126,.005],[.065,-.043],[.016,-.043]]).scale.x=.78;
   wing(side,.034,'#ccc296',[[0,.005],[.075,-.018],[.111,-.062],[.078,-.086],[.018,-.059]]).scale.x=.78;
   chain('#a49376',.006,[side*.013,.081,-.002],[side*.080,.087,-.013],[side*.116,.087,-.048]);
   chain('#685f4b',.005,[side*.014,.093,-.101],[side*.032,.114,-.147],[side*.057,.115,-.162]);
  }
  legs(.056,.063);
 }else if(id==='islandSmallCopper'){
  // Short rounded hindwings, dark margins and small black markings.
  ball('#54423f',[0,.077,.007],[.021,.026,.086]);head('#635045',-.057,.025,.084);
  for(const side of [-1,1]){
   const fore=wing(side,-.012,'#593c3b',[[0,.005],[.061,.056],[.117,.079],[.137,.064],[.130,.031],[.093,-.029],[.012,-.044]]);
   const hind=wing(side,.028,'#684555',[[0,.004],[.048,.009],[.110,-.037],[.107,-.070],[.072,-.088],[.033,-.070],[.011,-.035]]);
   fore.scale.x=hind.scale.x=.78;
   ball(color,[side*.080,.004,-.022],[.040,.005,.050],fore);
   ball('#d27b52',[side*.062,.004,.042],[.034,.005,.033],hind);
   for(let j=0;j<4;j++)ball('#4c3b39',[side*(.055+(j%2)*.028),.008,-.037+Math.floor(j/2)*.024],[.007,.004,.006],fore);
   chain('#493a36',.003,[side*.010,.101,-.073],[side*.036,.112,-.103],[side*.052,.112,-.125]);
  }
  legs(.043,.058);
 }else if(id==='islandDarklingBeetle'){
  // Long shell with visible grooves and narrow, straight walking legs.
  ball('#302b30',[0,.053,.038],[.062,.046,.118]);head('#3a3434',-.103,.034,.065);
  ball(color,[0,.064,-.056],[.047,.038,.047]);
  for(const side of [-1,1]){
   ball(color,[side*.029,.067,.043],[.032,.038,.111]);
   for(let j=0;j<3;j++)chain(j%2?'#6b5750':'#3b3235',.004,[side*(.014+j*.014),.096,-.036],[side*(.014+j*.014),.108-j*.004,.049],[side*(.010+j*.012),.089-j*.003,.139]);
   for(let j=0;j<3;j++)chain('#4b403b',.005,[side*.020,.053,-.064+j*.050],[side*.074,.051,-.078+j*.058],[side*.105,.012,-.090+j*.069]);
   chain('#5b4942',.004,[side*.016,.072,-.121],[side*.049,.089,-.156],[side*.071,.077,-.179]);
  }
 }else if(id==='islandLeafRoller'){
  // A narrower neck on a rust-red weevil; the leaf roll is distinct scenery.
  ball(color,[0,.066,.024],[.061,.046,.076]);ball('#6f4940',[0,.053,-.034],[.035,.030,.041]);
  ball('#884536',[0,.064,-.073],[.027,.032,.036]);head('#8b4134',-.090,.024,.064);
  chain('#854738',.012,[0,.064,-.100],[0,.061,-.132],[0,.053,-.152]);
  for(const side of [-1,1]){
   ball('#b05b42',[side*.020,.078,.027],[.028,.030,.060]);
   chain('#714639',.0037,[side*.010,.069,-.120],[side*.037,.087,-.144],[side*.048,.079,-.165]);
  }
  legs(.070,.036);
  const curled=own(new T.TorusGeometry(.017,.005,5,10,Math.PI*1.65));
  for(let j=0;j<6;j++)mesh(curled,'#80a057',[.082,.026,.048+j*.012],[1,1,1]);

 }else if(id==='islandCarrionBeetle'){
  // Flat, scalloped shell with lengthwise ribs.
  ball('#3c3540',[0,.043,.045],[.083,.033,.110]);ball(color,[0,.056,-.052],[.059,.028,.046]);head('#49404b',-.095,.035,.047);
  for(const side of [-1,1]){
   ball(color,[side*.037,.051,.050],[.047,.026,.094]);
   for(let j=1;j<=3;j++)chain('#2f2c35',.004,[side*j*.020,.073,-.008],[side*j*.021,.077,.066],[side*j*.014,.063,.136]);
   for(let j=0;j<3;j++)chain(ink,.005,[side*.032,.044,-.057+j*.040],[side*.073,.041,-.054+j*.048],[side*.098,.011,-.021+j*.047]);
   ball('#795b58',[side*.062,.049,-.034],[.018,.009,.012]);
  }
 }else if(id==='islandRoveBeetle'){
  // Short covers leave the long articulated abdomen in view.
  head('#55413a',-.092,.027,.059);ball(color,[0,.059,-.043],[.042,.035,.049]);legs(.060,.044);
  for(let j=0;j<5;j++)ball(j%2?'#674639':'#84614d',[0,.044+j*.007,.017+j*.027],[.038-j*.005,.026-j*.002,.028]);
  for(const side of [-1,1]){
   ball('#2e3039',[side*.023,.075,-.006],[.025,.019,.039]);
   chain('#8b6b5f',.004,[side*.009,.074,-.114],[side*.041,.098,-.129],[side*.064,.093,-.156]);
  }
 }else if(id==='islandKatydid'){
  // A conical face and diagonal folded leaf shape.
  ball('#658e59',[0,.059,.026],[.033,.041,.099]);ball(color,[0,.065,-.029],[.040,.037,.056]);head('#82a368',-.089,.025,.063);
  chain('#6b985c',.019,[0,.095,-.088],[0,.108,-.105],[0,.110,-.121]);
  for(const side of [-1,1]){
   ball(color,[side*.017,.077,.071],[.026,.022,.082]).rotation.y=side*.17;
   chain('#5f794e',.008,[side*.023,.054,.022],[side*.065,.071,.043],[side*.092,.013,.111],[side*.083,.014,.156]);
   chain('#879769',.003,[side*.011,.101,-.099],[side*.034,.117,-.146],[side*.052,.091,-.206]);
   for(let j=0;j<2;j++)chain('#6b8c56',.004,[side*.015,.052,-.049+j*.035],[side*.047,.046,-.052+j*.035],[side*.075,.014,-.036+j*.042]);
  }
 }else if(id==='islandBeeFly'){
  // Compact velvety body with a projecting narrow feeding tube.
  ball(color,[0,.068,.024],[.048,.041,.062]);head('#976749',-.054,.025,.061);
  chain('#514540',.005,[0,.057,-.071],[0,.050,-.114],[0,.044,-.162]);
  for(const side of [-1,1]){
   wing(side,.025,'#cfc3a2',[[0,.005],[.065,.044],[.129,.008],[.104,-.041],[.048,-.050],[.015,-.027]]).scale.x=.69;
   for(let j=0;j<5;j++)ball('#ddac67',[side*(.028+j%2*.010),.085,.002+j*.009],[.009,.011,.012]);
   for(let j=0;j<3;j++)chain('#5b4a44',.003,[side*.018,.058,-.028+j*.026],[side*.052,.042,-.034+j*.031],[side*.064,.014,-.018+j*.026]);
  }
 }else if(id==='islandFritillary'){
  // A two-group rig keeps both wings on each side moving as one.
  ball('#52453c',[0,.055,.016],[.020,.019,.070]);head('#624c43',-.046,.023,.064);
  for(const side of [-1,1]){
   const g=wing(side,-.013,'#4f453f',[[0,.009],[.082,.054],[.127,.062],[.134,.032],[.088,-.008],[.018,-.038]]);
   ball(color,[side*.081,.005,-.031],[.046,.005,.043],g);
   ball('#b66d3f',[side*.063,.005,.021],[.050,.007,.046],g);
   for(let j=0;j<6;j++)ball('#4e382f',[side*(.036+(j%3)*.025),.011,-.027+Math.floor(j/3)*.036],[.006+.001*(j%3),.004,.006],g);
   chain('#544740',.0034,[side*.009,.076,-.063],[side*.035,.089,-.092],[side*.061,.083,-.119]);
  }
 }else if(id==='islandFairyMoth'){
  // Slender resting wing pairs and long arcing antennae.
  ball(color,[0,.054,.032],[.028,.034,.089]);head('#8b6847',-.061,.024,.063);
  for(const side of [-1,1]){
   wing(side,.010,'#887653',[[0,0],[.039,.016],[.091,.096],[.075,.115],[.028,.076],[.013,.016]]).scale.x=.70;
   ball('#dfbe8d',[side*.039,.083,.065],[.018,.008,.038]).rotation.y=side*.49;
   chain('#574c4d',.0028,[side*.011,.070,-.079],[side*.064,.097,-.124],[side*.094,.089,-.164],[side*.108,.065,-.205]);
  }
  legs(.053,.048);
 }else if(id==='islandTreeCricket'){
  // Pressed leaf shape with long upward feelers and a pale margin.
  ball('#6a945c',[0,.046,.048],[.050,.027,.096]);head('#78a361',-.081,.039,.055);ball(color,[0,.055,-.039],[.047,.034,.052]);
  for(const side of [-1,1]){
   ball(color,[side*.027,.061,.050],[.027,.023,.096]);
   chain('#a3be72',.004,[side*.020,.081,-.019],[side*.042,.076,.051],[side*.025,.064,.135]);
   chain('#577b5b',.006,[side*.023,.050,.035],[side*.071,.069,.066],[side*.098,.015,.110]);
   chain('#6e8861',.003,[side*.016,.074,-.103],[side*.063,.104,-.138],[side*.100,.098,-.178],[side*.133,.065,-.197]);
   for(let j=0;j<2;j++)chain('#5c8056',.004,[side*.016,.047,-.050+j*.039],[side*.062,.044,-.043+j*.042],[side*.082,.012,-.013+j*.044]);
  }
 }else if(id==='islandStalkEyedWeevil'){
  // The broad face stands apart from the tapered shell.
  ball('#674b47',[0,.056,.033],[.059,.037,.088]);ball(color,[0,.066,-.029],[.044,.030,.054]);
  ball('#936e62',[0,.057,-.080],[.045,.024,.029]);ball('#baa491',[0,.045,-.115],[.020,.020,.026]);legs(.083,.047);
  for(const side of [-1,1]){
   chain('#967566',.012,[side*.019,.067,-.077],[side*.054,.080,-.088],[side*.078,.081,-.100]);
   ball('#3d434b',[side*.083,.082,-.101],[.018,.017,.015]);
   chain('#716259',.003,[side*.009,.054,-.122],[side*.036,.070,-.145],[side*.051,.064,-.168]);
   ball('#ded0b1',[side*.028,.077,.046],[.025,.013,.042]);
  }

 }else if(id==='islandWoodTermite'){
  // A broad waist rather than the narrow petiole of the ant model.
  ball(color,[0,.052,.058],[.040,.034,.086]);ball('#ba9d76',[0,.052,-.023],[.036,.031,.056]);head('#cbb28c',-.082,.037,.056);
  for(const side of [-1,1]){
   for(let j=0;j<3;j++)chain('#a58063',.004,[side*.018,.050,-.041+j*.042],[side*.047,.045,-.044+j*.038],[side*.070,.013,-.022+j*.046]);
   const points=Array.from({length:6},(_,i)=>[side*(.015+i*.009),.076+i*.003,-.103-i*.010] as const);
   points.forEach(p=>ball('#b9956b',p,[.005,.005,.005]));
   chain('#987b60',.003,...points);
  }
 }else if(id==='islandPygmyGrasshopper'){
  // A high diamond-shaped shield extends behind the narrow body.
  ball('#6e6158',[0,.043,.040],[.033,.028,.099]);head('#7d6d5e',-.069,.025,.049);
  const outline=new T.Shape();outline.moveTo(0,.152);outline.lineTo(.044,-.014);outline.lineTo(.022,-.059);outline.lineTo(-.023,-.059);outline.lineTo(-.044,-.014);outline.closePath();
  const back=mesh(own(new T.ExtrudeGeometry(outline,{depth:.014,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:1,steps:1})),color,[0,.079,0],[1,1,1]);back.rotation.x=Math.PI/2;
  for(const side of [-1,1]){
   ball('#746955',[side*.043,.044,.041],[.017,.021,.051]).rotation.y=side*.35;
   chain('#5b544e',.007,[side*.046,.046,.059],[side*.079,.018,.089],[side*.066,.013,.130]);
   chain('#938474',.004,[side*.012,.065,-.080],[side*.040,.085,-.101],[side*.059,.082,-.133]);
  }
  legs(.059,.042);
 }else if(id==='islandBombardier'){
  // Orange head and thorax contrast with a dark two-part shell.
  ball('#523e40',[0,.052,.036],[.054,.039,.093]);head('#ad674b',-.092,.026,.051);ball('#ae624e',[0,.059,-.043],[.039,.035,.046]);
  for(const side of [-1,1]){
   ball(color,[side*.025,.070,.040],[.028,.027,.083]);ball('#b29982',[side*.037,.070,.026],[.018,.005,.020]);ball('#c4ac8e',[side*.031,.062,.085],[.014,.005,.014]);
   for(let j=0;j<3;j++)chain('#b07458',.005,[side*.021,.054,-.051+j*.036],[side*.060,.052,-.047+j*.042],[side*.079,.013,-.017+j*.045]);
   chain('#915e55',.004,[side*.012,.064,-.108],[side*.035,.084,-.131],[side*.056,.081,-.153]);
  }
 }else if(id==='islandCarpenterBee'){
  // A stout thorax with pale tufts and a smooth dark abdomen.
  ball(color,[0,.062,.037],[.059,.047,.073]);ball('#806b48',[0,.063,-.037],[.066,.047,.051]);head('#564b48',-.080,.041,.058);
  for(const side of [-1,1]){
   wing(side,.025,'#ab987e',[[0,.006],[.038,.030],[.123,.058],[.111,.016],[.069,-.015],[.015,-.030]]).scale.x=.78;
   for(let j=0;j<5;j++)ball('#c39d53',[side*(.024+j%2*.016),.094,-.053+j*.009],[.013,.010,.012]);
   chain('#564944',.006,[side*.012,.074,-.100],[side*.042,.091,-.133],[side*.066,.076,-.157]);
  }
  legs(.080,.044);
 }else if(id==='islandTailedBlue'){
  // Two independent flapping groups; a tail point marks each hindwing.
  ball('#54647a',[0,.055,.010],[.020,.020,.069]);head('#525a6e',-.051,.024,.064);
  for(const side of [-1,1]){
   const g=wing(side,-.008,'#45546f',[[0,.005],[.052,.035],[.110,.059],[.127,.040],[.111,.002],[.065,-.020],[.068,-.062],[.046,-.096],[.039,-.061],[.014,-.033]]);
   ball(color,[side*.071,.006,-.025],[.039,.006,.037],g);
   ball('#90adc6',[side*.049,.006,.039],[.030,.006,.043],g);
   ball('#e09358',[side*.043,.012,.071],[.009,.006,.009],g);
   chain('#49566e',.003,[side*.010,.076,-.069],[side*.032,.093,-.090],[side*.049,.085,-.113]);
  }
 }else if(id==='islandFlowerBug'){
  // Tiny flat oval with overlapping panels that form a dark cross.
  ball('#6e564e',[0,.044,.032],[.052,.030,.079]);head('#7c5754',-.062,.028,.047);
  for(const side of [-1,1]){
   const panel=ball(color,[side*.015,.061,.020],[.029,.019,.064]);panel.rotation.y=side*.29;
   ball('#d6bb98',[side*.025,.068,.042],[.015,.006,.016]);ball('#403441',[side*.025,.062,-.010],[.014,.007,.016]);
   chain('#5c4b48',.003,[side*.011,.057,-.086],[side*.032,.063,-.114],[side*.057,.055,-.130]);
  }
  legs(.066,.043);
 }else if(id==='islandSpittlebug'){
  // Wedge-like resting body; round foam shapes sit beside the base.
  const ramp=mesh(own(new T.CylinderGeometry(.027,.053,.113,5)),color,[0,.054,.021],[1,1,1]);ramp.rotation.x=Math.PI/2;
  head('#9d8969',-.064,.029,.051);
  for(const side of [-1,1]){
   ball('#ac966c',[side*.023,.068,.042],[.025,.024,.054]);
   chain('#74684f',.004,[side*.018,.064,-.075],[side*.038,.072,-.098],[side*.056,.068,-.120]);
  }
  legs(.064,.045);
  for(let j=0;j<6;j++)ball(j%2?'#e2e1c9':'#dedbc2',[.038+j%3*.014,.008+Math.floor(j/3)*.016,-.014+j*.010],[.013,.012,.013]);
 }else if(id==='islandLeafInsect'){
  // Broad veined leaf silhouette and flattened leg lobes.
  const outline=new T.Shape();outline.moveTo(0,.148);outline.lineTo(.047,.103);outline.lineTo(.063,.071);outline.lineTo(.045,.019);outline.lineTo(.024,-.023);outline.lineTo(-.024,-.023);outline.lineTo(-.048,.026);outline.lineTo(-.061,.071);outline.lineTo(-.047,.102);outline.closePath();
  const leaf=mesh(own(new T.ExtrudeGeometry(outline,{depth:.012,steps:1,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:1})),color,[0,.050,0],[1,1,1]);leaf.rotation.x=Math.PI/2;
  ball('#7d9e52',[0,.052,-.038],[.033,.026,.036]);head('#769150',-.072,.027,.055);
  chain('#9eb66d',.003,[0,.054,.001],[0,.055,.077],[0,.053,.139]);
  for(const side of [-1,1]){
   for(let j=0;j<3;j++){
    chain('#9db770',.0027,[0,.053,.042+j*.022],[side*.034,.054,.057+j*.020]);
    ball('#8cac67',[side*.064,.029,.005+j*.034],[.021,.008,.022]);
    chain('#769051',.005,[side*.025,.046,.003+j*.034],[side*.067,.027,.004+j*.036],[side*.086,.014,.025+j*.038]);
   }
   chain('#829864',.003,[side*.012,.061,-.090],[side*.033,.080,-.116],[side*.051,.074,-.143]);
  }
 }else if(id==='islandWaterStrider'){
  // Two rear pairs make an X on the water; the short front feet face forward.
  ball(color,[0,.052,.021],[.022,.023,.061]);head('#514750',-.052,.022,.046);
  for(const i of [-1,1]){
   chain('#524650',.004,[i*.014,.049,-.027],[i*.043,.027,-.058],[i*.070,.012,-.084]);
   chain('#5d5550',.004,[i*.015,.048,.005],[i*.069,.023,-.027],[i*.123,.012,-.044],[i*.136,.011,-.054]);
   chain('#5d5550',.004,[i*.014,.046,.047],[i*.060,.023,.078],[i*.116,.013,.107]);
   chain('#695b57',.003,[i*.011,.066,-.072],[i*.024,.077,-.097],[i*.035,.068,-.107]);
  }
 }else if(id==='islandWhirligig'){
  // Compact, smooth shell; below the short eye stalks sit the second eye pair.
  ball(color,[0,.047,.033],[.043,.029,.072]);ball('#637181',[0,.064,.033],[.039,.019,.064]);
  ball('#504753',[0,.042,-.039],[.038,.023,.036]);
  for(const i of [-1,1]){
   const top=ball('#364049',[i*.039,.061,-.053],[.010,.011,.015]);top.rotation.z=.2*i;
   ball('#32313c',[i*.038,.035,-.057],[.010,.010,.013]);
   ball('#ac996c',[i*.053,.023,-.011],[.018,.007,.017]).rotation.y=i*.24;
   ball('#9d906c',[i*.053,.019,.029],[.02,.007,.015]).rotation.y=-i*.43;
   chain('#867d64',.004,[i*.020,.039,-.063],[i*.043,.029,-.082],[i*.051,.014,-.105]);
  }
 }else if(id==='islandCaddisLarva'){
  // The larva protrudes from a portable case built out of individual pebbles.
  const tube=mesh(own(new T.CylinderGeometry(.038,.027,.142,9)),color,[0,.044,.047],[1,1,1]);tube.rotation.x=Math.PI/2;
  for(let j=0;j<16;j++){
   const a=j*2.399;ball(['#968570','#a59275','#776c60','#c0aa84'][j%4],
   [.031*Math.cos(a),.043+.031*Math.sin(a),-.013+j*.007],[.012+(j%3)*.004,.012,.013]);
  }
  ball('#c2ac79',[0,.048,-.039],[.020,.018,.037]);head('#674f44',-.071,.018,.045);
  for(const i of [-1,1])for(let j=0;j<3;j++)chain('#887054',.003,[i*.015,.046,-.047+j*.012],[i*.034,.032,-.054+j*.012],[i*.043,.012,-.064+j*.011]);
 }else if(id==='islandOrchidMantis'){
  // Four broad legs mimic petals; the front hooked pair has no petal lobes.
  ball(color,[0,.073,.050],[.037,.032,.066]);ball('#d9ada1',[0,.081,-.022],[.023,.020,.045]);head('#e1b1ab',-.074,.026,.100);
  for(const i of [-1,1]){
   for(let j=0;j<2;j++){
    chain('#a87d84',.006,[i*.026,.074,.016+j*.046],[i*.064,.046,.026+j*.044],[i*.091,.013,.011+j*.044]);
    const l=ball('#efd1bf',[i*.067,.045,.033+j*.042],[.026,.012,.037]);l.rotation.y=i*.36;
   }
   chain('#b68d92',.006,[i*.021,.091,-.045],[i*.049,.115,-.083],[i*.072,.079,-.117],[i*.049,.059,-.096]);
   chain('#845f69',.003,[i*.013,.121,-.096],[i*.035,.135,-.118],[i*.047,.131,-.147]);
  }
 }else if(id==='islandDamselfly'){
  // Long segmented abdomen; narrow wing pairs lie folded close to the body.
  ball('#526781',[0,.064,-.043],[.026,.026,.043]);head(color,-.081,.028,.069);
  for(let j=0;j<7;j++){const r=.014-j*.001;ball(j%2?'#4e6c80':color,[0,.054,.006+j*.018],[r,r,.021]);}
  legs(.050,.040);
  for(const i of [-1,1]){
   const g=wing(i,.017,'#8fa6a5',[[.010,.007],[.039,-.025],[.043,-.101],[.029,-.138],[.018,-.110],[.006,-.031]]);
   ball('#60737c',[i*.028,.004,.115],[.010,.004,.017],g);
   const h=wing(i,-.008,'#a8b5a5',[[.006,0],[.031,-.031],[.033,-.083],[.026,-.119],[.014,-.090],[.005,-.043]]);
   h.position.y-=.007;
  }
 }else if(id==='islandMantidfly'){
  // Raised shoulder and bent grabbing legs distinguish it from a lacewing.
  ball(color,[0,.048,.040],[.027,.025,.071]);ball('#a77954',[0,.069,-.027],[.020,.022,.047]);head('#94734e',-.064,.022,.091);
  for(const i of [-1,1]){
   chain('#a88159',.005,[i*.014,.080,-.042],[i*.045,.114,-.067],[i*.073,.083,-.098],[i*.055,.051,-.083]);
   for(let j=0;j<2;j++)chain('#765e50',.004,[i*.014,.048,.019+j*.042],[i*.052,.041,.032+j*.042],[i*.067,.013,.036+j*.042]);
   const g=wing(i,-.015,'#c1a883',[[.008,.006],[.067,-.019],[.085,-.056],[.063,-.095],[.035,-.078],[.012,-.042]]);
   chain('#8f795d',.002,[i*.020,.082,.002],[i*.044,.081,.028],[i*.046,.078,.073]);
   ball('#aa7e64',[i*.062,.005,.056],[.010,.003,.016],g);
   chain('#73614e',.003,[i*.009,.108,-.086],[i*.028,.124,-.110],[i*.041,.119,-.132]);
  }
 }else if(id==='islandCottonyScale'){
  // The ridged white egg sac is larger than the attached orange-brown adult.
  ball(color,[0,.038,-.049],[.035,.025,.045]);head('#955c4d',-.077,.022,.035);
  ball('#dcd2b8',[0,.038,.039],[.040,.030,.071]);
  for(let j=0;j<8;j++){
   const a=j*Math.PI/7;ball(j%2?'#eae0cc':'#f5eddb',[.034*Math.cos(a),.039+.023*Math.sin(a),.039],[.008,.008,.072]);
  }
  for(const i of [-1,1])for(let j=0;j<3;j++)chain('#92664f',.003,[i*.019,.039,-.060+j*.015],[i*.043,.014,-.073+j*.016]);
 }else if(id==='islandDobsonfly'){
  // Broad paired mandibles and four long wings held over the back.
  ball('#605549',[0,.055,.047],[.036,.029,.093]);ball(color,[0,.064,-.039],[.032,.030,.052]);head('#73634f',-.076,.033,.065);
  for(const i of [-1,1]){
   chain('#5d4d45',.009,[i*.017,.061,-.097],[i*.043,.062,-.139],[i*.035,.059,-.174],[i*.014,.054,-.187]);
   chain('#6c5949',.003,[i*.024,.074,-.095],[i*.051,.084,-.136],[i*.057,.078,-.153]);
   const g=wing(i,.002,'#9b947c',[[.014,.019],[.049,-.012],[.068,-.101],[.051,-.152],[.035,-.165],[.024,-.129],[.009,-.067]]);
   const h=wing(i,-.011,'#857963',[[.008,.005],[.031,-.026],[.053,-.083],[.042,-.127],[.027,-.117],[.015,-.038]]);h.position.y-=.007;
   ball('#d3c6a5',[i*.048,.005,.080],[.012,.004,.032],g);
  }
  legs(.065,.045);
 }else if(id==='islandShoreBug'){
  // Speckled wings lie flat above long running legs; large eyes face outward.
  ball(color,[0,.046,.024],[.036,.024,.064]);head('#6b5e50',-.052,.030,.052);
  for(const i of [-1,1]){
   ball('#4e4644',[i*.029,.055,-.053],[.013,.014,.015]);
   const panel=ball('#776b56',[i*.017,.060,.023],[.022,.013,.055]);panel.rotation.y=i*.15;
   for(let j=0;j<4;j++)ball('#c6a67d',[i*(.016+j%2*.009),.070-j*.002,-.005+j*.017],[.005,.003,.006]);
   for(let j=0;j<3;j++)chain('#695e51',.004,[i*.019,.044,-.028+j*.031],[i*.045,.044,-.020+j*.031],[i*(.064+j*.010),.012,-.035+j*.051]);
   chain('#766b5f',.003,[i*.014,.063,-.071],[i*.034,.085,-.100],[i*.046,.081,-.121]);
  }
 }else if(id==='islandWaterScorpion'){
  ball(color,[0,.051,.023],[.025,.024,.118]);head('#5e4b42',-.109,.019,.051);
  chain('#554b41',.004,[0,.048,.132],[0,.057,.191],[0,.061,.212]);
  for(const i of [-1,1]){
   chain('#7f6b50',.004,[i*.011,.049,-.106],[i*.047,.047,-.138],[i*.069,.028,-.162],[i*.043,.014,-.147]);
   for(let j=0;j<2;j++)chain('#66574b',.004,[i*.013,.046,-.011+j*.062],[i*.046,.032,-.004+j*.060],[i*.061,.012,.028+j*.055]);
   ball('#917c58',[i*.008,.065,.019],[.014,.008,.10]);
  }
 }else if(id==='islandWaterPenny'){
  const coin=mesh(own(new T.CylinderGeometry(.073,.069,.019,14)),color,[0,.028,.020],[1,1,1.10]);
  coin.rotation.y=.12;
  ball('#b7966d',[0,.039,.014],[.043,.013,.063]);head('#82604d',-.045,.023,.036);
  for(const i of [-1,1])for(let j=0;j<5;j++){
   const z=-.030+j*.025,x=Math.sqrt(Math.max(0,.072**2-(z-.013)**2));
   chain('#ccaa7b',.0025,[i*.020,.047,z],[i*x*.67,.040,z+.001],[i*x*.93,.033,z+.007]);
  }
 }else if(id==='islandPaperWasp'){
  ball('#755642',[0,.059,-.035],[.033,.031,.041]);head('#9e744d',-.078,.028,.061);
  chain('#7b6049',.007,[0,.056,.003],[0,.057,.029],[0,.060,.048]);
  for(let j=0;j<4;j++){const w=.026-Math.abs(1.5-j)*.003;ball(j%2?'#745346':color,[0,.062,.045+j*.020],[w,w,.022]);}
  for(const i of [-1,1]){
   wing(i,-.012,'#a88a71',[[.006,.01],[.043,-.011],[.073,-.043],[.065,-.066],[.034,-.057],[.010,-.024]]);
   for(let j=0;j<3;j++)chain('#b18350',.004,[i*.017,.053,-.05+j*.033],[i*.044,.044,-.036+j*.040],[i*.059,.018,.012+j*.040],[i*.070,.012,.047+j*.037]);
   chain('#735642',.003,[i*.013,.075,-.099],[i*.030,.083,-.133],[i*.044,.078,-.147]);
  }
 }else if(id==='islandVineHawkLarva'){
  for(let j=0;j<7;j++){const r=.026+Math.sin((j+1)*.39)*.010,z=-.074+j*.027;
   ball(j%2?'#65554c':color,[0,.043,z],[r,r,.027]);
   for(const i of [-1,1]){
    ball('#b38452',[i*(r-.004),.050,z],[.006,.009,.010]);
    ball('#5c4349',[i*(r+.001),.050,z],[.003,.004,.005]);
    if(j!==3)ball('#806853',[i*.015,.016,z-.004],[.008,.009,.009]);
   }
  }
  head('#81664f',-.091,.023,.041);
  chain('#ba8662',.007,[0,.052,.103],[0,.093,.124],[0,.107,.137]);
 }else if(id==='islandWoolCarder'){
  ball('#5a4d4d',[0,.051,-.026],[.040,.039,.042]);head('#55494b',-.066,.032,.054);
  ball(color,[0,.053,.037],[.056,.034,.072]);
  for(const i of [-1,1]){
   wing(i,-.006,'#a09382',[[.007,.009],[.069,-.016],[.085,-.047],[.054,-.068],[.027,-.045],[.009,-.020]]);
   for(let j=0;j<4;j++)ball('#e3b460',[i*(.047-(j===3?.010:0)),.067,.008+j*.021],[.010,.005,.009]);
   chain('#664e4c',.003,[i*.015,.072,-.087],[i*.038,.083,-.111],[i*.054,.069,-.129]);
  }
  legs(.066,.039);
  for(let j=0;j<5;j++)ball('#e6dbc2',[.070+(j%2)*.009,.019+Math.floor(j/3)*.010,.031+j*.010],[.012,.011,.011]);
 }else if(id==='islandBarklouse'){
  ball(color,[0,.051,.033],[.038,.027,.063]);head('#9b7456',-.040,.036,.072);
  for(const i of [-1,1]){
   const g=wing(i,.003,'#bfb497',[[.005,.008],[.036,-.006],[.054,-.047],[.042,-.085],[.028,-.098],[.013,-.069],[.007,-.031]]);
   g.rotation.z=-i*.49;
   chain('#8d755d',.003,[i*.011,.085,-.058],[i*.033,.102,-.082],[i*.063,.103,-.121]);
  }
  legs(.063,.042);
 }else if(id==='islandClickBeetle'){
  ball(color,[0,.050,.042],[.034,.027,.089]);head('#594846',-.069,.023,.045);
  const shape=new T.Shape();shape.moveTo(0,-.072);shape.lineTo(.025,-.063);shape.lineTo(.040,-.010);shape.lineTo(.025,-.019);shape.lineTo(-.025,-.019);shape.lineTo(-.040,-.010);shape.lineTo(-.025,-.063);shape.closePath();
  const shield=mesh(own(new T.ExtrudeGeometry(shape,{depth:.009,steps:1,bevelEnabled:false})), '#947163',[0,.061,0],[1,1,1]);shield.rotation.x=Math.PI/2;
  for(const i of [-1,1]){
   ball('#74564e',[i*.015,.062,.053],[.016,.013,.071]);
   chain('#947464',.002,[i*.021,.070,.005],[i*.021,.067,.055],[i*.019,.064,.108]);
   chain('#6c514a',.003,[i*.011,.059,-.084],[i*.030,.070,-.107],[i*.046,.062,-.124]);
  }
  legs(.060,.041);
 }else if(id==='islandBackswimmer'){
  // A pale underside sits uppermost; broad paddle fringes sweep out on either side.
  ball(color,[0,.057,.023],[.044,.032,.084]);ball('#c4b59c',[0,.077,.019],[.031,.018,.067]);
  head('#7e6658',-.063,.030,.054);
  for(const i of [-1,1]){
   chain('#584f55',.005,[i*.025,.060,.020],[i*.076,.060,.053],[i*.117,.047,.080]);
   for(let j=0;j<5;j++)chain('#9b8468',.002,[i*(.080+j*.009),.050,.053+j*.006],[i*(.085+j*.011),.047,.031+j*.004]);
   for(let j=0;j<2;j++)chain('#8c7964',.004,[i*.018,.050,-.034+j*.025],[i*.050,.026,-.046+j*.028],[i*.068,.016,-.058+j*.030]);
  }
 }else if(id==='islandScavengerLarva'){
  // Tapered ring segments ending in a noticeably broad jaw-bearing head.
  for(let j=0;j<8;j++){
   const w=.031-j*.0017;
   ball(j%2?color:'#856651',[0,.042,.005+j*.018],[w,.024-j*.0016,.023]);
   if(j<3)for(const i of [-1,1])chain('#765e50',.004,[i*.019,.035,.003+j*.028],[i*.045,.024,-.012+j*.026],[i*.052,.011,-.018+j*.028]);
  }
  head('#745444',-.040,.035,.049);
  for(const i of [-1,1])chain('#6a5046',.008,[i*.019,.047,-.064],[i*.038,.051,-.088],[i*.030,.045,-.113],[i*.012,.041,-.121]);
 }else if(id==='islandWinglessRoach'){
  // Broad adult with a rounded pronotum and visible armor plates instead of wings.
  ball(color,[0,.047,-.032],[.051,.028,.056]);head('#523f42',-.067,.026,.039);
  const rim=ball('#86695a',[0,.067,-.030],[.050,.013,.045]);rim.rotation.x=.18;
  for(let j=0;j<6;j++){const w=.052-Math.abs(j-2)*.006;ball(j%2?'#78594a':'#654c47',[0,.044,.012+j*.022],[w,.027,.025]);}
  legs(.074,.043);
  for(const i of [-1,1])chain('#7f6359',.003,[i*.019,.057,-.088],[i*.054,.072,-.109],[i*.087,.077,-.145]);
 }else if(id==='islandGrassSkipper'){
  // The two rooflike forewings retain a halfway-up rest angle.
  ball('#826754',[0,.059,.028],[.023,.019,.072]);head('#655553',-.060,.025,.061);
  for(const i of [-1,1]){
   const f=wing(i,-.010,color,[[.008,.014],[.067,.005],[.115,-.053],[.096,-.064],[.045,-.037],[.011,-.006]]);
   f.rotation.z=i*.65;
   const h=wing(i,.013,'#8a715e',[[.006,.009],[.057,.020],[.085,-.012],[.066,-.060],[.039,-.061],[.010,-.030]]);
   for(let j=0;j<3;j++)ball('#e6d5ae',[i*(.027+j*.014),.008,.024+j*.008],[.006,.003,.008],h);
   chain('#655653',.003,[i*.010,.080,-.080],[i*.028,.099,-.103],[i*.046,.094,-.120]);
   ball('#796657',[i*.046,.094,-.120],[.006,.005,.006]);
  }
 }else if(id==='islandStripedBlister'){
  // Slim neck and long stripe-bearing elytra keep it visually far from the oil beetle.
  head('#9f805b',-.091,.032,.064);ball('#6a5042',[0,.063,-.052],[.021,.022,.036]);
  ball(color,[0,.054,.043],[.031,.026,.098]);
  for(const i of [-1,1]){
   ball('#745749',[i*.013,.062,.045],[.017,.020,.098]);
   chain('#c09968',.003,[i*.019,.079,-.034],[i*.019,.081,.029],[i*.018,.078,.095],[i*.015,.066,.125]);
   chain('#7b624e',.003,[i*.015,.073,-.107],[i*.038,.087,-.130],[i*.056,.091,-.154]);
  }
  legs(.065,.048);
 }else if(id==='islandCruciferBug'){
  const outline=new T.Shape();outline.moveTo(0,-.067);outline.lineTo(.041,-.039);outline.lineTo(.042,.041);outline.lineTo(.024,.071);outline.lineTo(-.024,.071);outline.lineTo(-.042,.041);outline.lineTo(-.041,-.039);outline.closePath();
  const cover=mesh(own(new T.ExtrudeGeometry(outline,{depth:.012,steps:1,bevelEnabled:true,bevelThickness:.006,bevelSize:.004,bevelSegments:1})),color,[0,.058,.034],[1,1,1]);cover.rotation.x=Math.PI/2;
  head('#926459',-.048,.024,.058);
  for(const i of [-1,1]){
   chain('#4f4246',.006,[i*.025,.061,.010],[0,.065,.041],[-i*.022,.063,.072]);
   chain('#7a5651',.003,[i*.009,.069,-.064],[i*.024,.084,-.094],[i*.044,.082,-.116]);
  }
  legs(.058,.039);
 }else if(id==='islandFeatherwing'){
  ball('#7b6559',[0,.044,.033],[.027,.023,.056]);head(color,-.041,.023,.046);
  for(const i of [-1,1]){
   ball('#846f5c',[i*.017,.058,.028],[.016,.016,.042]);
   const w=wing(i,-.012,'#ac9680',[[.011,.006],[.053,-.011],[.100,-.029],[.105,-.045],[.064,-.037],[.015,-.015]]);
   for(let j=0;j<7;j++){
    const x=.042+j*.009,z=.011+j*.0045;
    beam('#b7a082',[i*x,.007,z],[i*(x+.008),.007,z+.023],.0016,w);
   }
   chain('#7e6d65',.003,[i*.012,.058,-.058],[i*.028,.075,-.083],[i*.038,.071,-.106]);
  }
  legs(.057,.041);
 }else if(id==='islandSapBeetle'){
  ball('#725656',[0,.044,.035],[.046,.027,.077]);head('#51454b',-.057,.026,.052);
  for(const i of [-1,1]){
   ball(color,[i*.018,.059,.019],[.024,.025,.056]);
   for(let j=0;j<2;j++)ball('#d1a37d',[i*(.025+j*.004),.079-j*.006,.013+j*.030],[.009,.004,.011]);
   for(let j=0;j<3;j++)chain('#6b5154',.005,[i*.022,.045,-.031+j*.029],[i*.048,.029,-.040+j*.034],[i*.060,.012,-.028+j*.043]);
   chain('#69585b',.003,[i*.011,.064,-.081],[i*.026,.070,-.096],[i*.038,.069,-.115]);
   ball('#80686a',[i*.038,.069,-.115],[.006,.005,.006]);
  }
  for(let j=0;j<3;j++)ball('#826963',[0,.043,.074+j*.010],[.033-j*.006,.011,.014]);
 }else if(id==='islandDivingBeetle'){
  // Rounded front, tapered shell and broad hind paddles.
  ball(color,[0,.045,.031],[.051,.031,.087]);head('#526557',-.052,.029,.043);
  for(const i of [-1,1]){
   ball('#51685e',[i*.022,.057,.028],[.031,.022,.073]);
   chain('#b5ac73',.003,[i*.042,.056,-.022],[i*.050,.053,.026],[i*.039,.048,.074]);
   chain('#7f8167',.005,[i*.022,.044,.040],[i*.053,.030,.065],[i*.074,.017,.101]);
   ball('#8c8b6d',[i*.070,.016,.090],[.011,.006,.028]).rotation.y=i*.43;
   for(let j=0;j<2;j++)chain('#657059',.004,[i*.021,.044,-.030+j*.031],[i*.049,.027,-.038+j*.036],[i*.061,.016,-.045+j*.042]);
   chain('#6a725f',.003,[i*.011,.054,-.075],[i*.028,.070,-.103],[i*.039,.063,-.116]);
  }
 }else if(id==='islandMosquitoLarva'){
  // The delicate surface hoop is part of the specimen, not room furniture.
  const ring=mesh(own(new T.TorusGeometry(.047,.004,6,18)),'#8ab2b6',[0,.129,.012],[1,1,1]);ring.rotation.x=Math.PI/2;
  chain('#8b7961',.005,[.005,.131,.016],[.002,.105,.019],[-.004,.093,.021]);
  for(let j=0;j<7;j++){
   const a=j*.34,b=.008+.012*j;
   ball(j%2?'#947868':color,[-.006+Math.sin(a)*.039,.097-b,.022-j*.014],[.013,.011,.013]);
  }
  head('#806259',-.080,.017,.024);
  for(const i of [-1,1])chain('#997864',.002,[i*.007,.025,-.094],[i*.020,.034,-.111]);
 }else if(id==='islandTumblingBeetle'){
  ball('#654e43',[0,.052,.011],[.039,.039,.071]);head('#906950',-.056,.026,.052);
  for(const i of [-1,1]){
   const elytron=ball(color,[i*.015,.067,.027],[.028,.026,.069]);elytron.rotation.x=-.20;
   chain('#775346',.004,[i*.011,.063,-.074],[i*.028,.078,-.103],[i*.042,.071,-.126]);
   chain('#75564a',.006,[i*.023,.045,.040],[i*.055,.024,.074],[i*.062,.012,.101]);
  }
  const tip=mesh(own(new T.ConeGeometry(.015,.082,8)),'#5f4750',[0,.036,.102],[1,1,1]);tip.rotation.x=Math.PI/2;
  legs(.055,.043);
 }else if(id==='islandHandmaidenMoth'){
  ball(color,[0,.055,.024],[.026,.028,.068]);head('#675060',-.051,.026,.053);
  for(let j=0;j<2;j++)ball('#bf935b',[0,.061,.022+j*.035],[.025,.025,.008]);
  for(const i of [-1,1]){
   const g=wing(i,.009,'#5f546c',[[.002,.003],[.071,.024],[.112,.003],[.109,-.025],[.067,-.058],[.028,-.059],[.009,-.033]]);
   for(const [x,z,w] of [[.046,.034,.013],[.071,.012,.014],[.091,-.005,.010],[.028,.020,.010]])ball('#d7d5bc',[i*x,.006,z],[w,.004,w*.72],g);
   chain('#715261',.003,[i*.012,.070,-.066],[i*.031,.086,-.094],[i*.049,.091,-.111]);
  }
 }else if(id==='islandCaseLeafBeetle'){
  // Barrel profile, a tucked head, and blunt instead of tapered abdominal end.
  const roll=mesh(own(new T.CylinderGeometry(.044,.040,.104,12)),color,[0,.054,.029],[1,1,.98]);roll.rotation.x=Math.PI/2;
  ball('#b78259',[0,.052,.072],[.042,.038,.032]);head('#795846',-.032,.027,.042);
  for(const i of [-1,1]){
   chain('#83664f',.003,[i*.011,.055,-.055],[i*.031,.069,-.080],[i*.045,.065,-.094]);
   ball('#b98b58',[i*.022,.082,.031],[.011,.008,.048]);
  }
  chain('#8e644c',.0025,[0,.095,-.014],[0,.097,.042],[0,.084,.075]);legs(.061,.039);
 }else if(id==='islandBarkBeetle'){
  // A miniature bark cross-section carries the hand-carved branching gallery.
  const bark=mesh(own(new T.BoxGeometry(.139,.022,.123)),'#80644e',[0,.018,.040],[1,1,1]);bark.rotation.y=.17;
  chain('#d3b182',.004,[0,.031,.044],[.008,.031,.001],[.019,.031,-.011]);
  for(const i of [-1,1])for(let j=0;j<3;j++)chain('#d8b38c',.003,[i*.003,.031,.015+j*.013],[i*.025,.031,.030+j*.014],[i*.047,.031,.028+j*.014]);
  ball(color,[0,.063,-.033],[.036,.024,.065]);ball('#65504b',[0,.070,-.070],[.028,.025,.038]);
  head('#79594d',-.092,.020,.057);
  for(const i of [-1,1]){
   ball('#9b7157',[i*.013,.081,-.021],[.014,.008,.039]);
   chain('#69564c',.003,[i*.009,.068,-.104],[i*.029,.076,-.116],[i*.035,.071,-.131]);
  }
  legs(.052,.046);
 }else if(id==='islandGiantWaterBug'){
  // Flattened shield and a visibly hinged pair of prehensile front legs.
  ball(color,[0,.049,.026],[.061,.032,.091]);head('#65584e',-.056,.033,.054);
  for(const i of [-1,1]){
   const cover=ball('#847459',[i*.022,.062,.032],[.035,.017,.081]);cover.rotation.y=i*.19;
   chain('#614f53',.010,[i*.026,.054,-.040],[i*.062,.059,-.078],[i*.080,.029,-.106],[i*.044,.016,-.106]);
   chain('#795f51',.004,[i*.052,.029,-.099],[i*.036,.023,-.082],[i*.041,.019,-.078]);
   for(let j=0;j<2;j++)chain('#786650',.005,[i*.028,.044,.013+j*.044],[i*.060,.029,.037+j*.039],[i*.082,.016,.041+j*.041]);
  }
 }else if(id==='islandPygmyBoatman'){
  // Compact segmented oar carrier, pale transverse zigzags rather than broad paddles.
  ball(color,[0,.041,.023],[.043,.025,.063]);head('#867253',-.043,.030,.046);
  for(let j=0;j<5;j++){
   const z=-.010+j*.019,w=.031-j*.002;
   chain('#d3b284',.002,[-w,.057,z],[0,.066,z+.006],[w,.057,z]);
  }
  for(const i of [-1,1]){
   chain('#786757',.004,[i*.015,.039,.021],[i*.064,.025,.039],[i*.090,.015,.025]);
   for(let j=0;j<2;j++)chain('#a88762',.003,[i*.017,.039,-.028+j*.024],[i*.046,.022,-.047+j*.025],[i*.059,.015,-.060+j*.027]);
  }
 }else if(id==='islandGreenBottle'){
  // Metallic-looking rounded abdomen under a single pair of wings; oversized red compound eyes.
  ball(color,[0,.053,.044],[.048,.034,.067]);ball('#76b099',[0,.071,.038],[.037,.021,.045]);
  ball('#42766c',[0,.053,-.027],[.040,.030,.047]);
  ball('#596655',[0,.060,-.066],[.037,.030,.031]);
  for(const i of [-1,1]){
   const eye=ball('#965d55',[i*.028,.066,-.080],[.020,.025,.023]);eye.rotation.y=-i*.28;
   const w=wing(i,-.012,'#b7b8a2',[[.003,.017],[.047,.012],[.090,-.025],[.076,-.066],[.041,-.074],[.015,-.042]]);
   beam('#909583',[i*.018,.004,0],[i*.065,.004,.045],.002,w);
  }
  legs(.064,.044);
 }else if(id==='islandChalcidWasp'){
  // Dark, raised abdomen and dramatically thick rear femora with golden shins.
  ball(color,[0,.067,.043],[.030,.029,.062]);ball('#5d484e',[0,.057,-.032],[.031,.027,.040]);
  head('#614b55',-.071,.027,.058);chain('#9b744c',.005,[0,.055,.001],[0,.063,.026]);
  for(const i of [-1,1]){
   const femur=ball('#b38a56',[i*.047,.041,.049],[.026,.022,.040]);femur.rotation.y=i*.44;
   chain('#795f50',.005,[i*.055,.035,.074],[i*.076,.016,.094],[i*.066,.013,.112]);
   for(let j=0;j<2;j++)chain('#8d6c51',.004,[i*.015,.045,-.042+j*.033],[i*.041,.033,-.051+j*.034],[i*.051,.017,-.034+j*.040]);
   wing(i,-.013,'#ad9b82',[[.006,.008],[.054,-.003],[.094,-.028],[.070,-.047],[.039,-.044],[.010,-.022]]);
   chain('#775849',.003,[i*.011,.070,-.090],[i*.029,.085,-.115],[i*.041,.074,-.130]);
  }
 }else if(id==='islandHorntail'){
  // The barrel remains the same width through the waist, ending in a solid short tail horn.
  ball(color,[0,.051,.032],[.034,.029,.098]);ball('#826a51',[0,.058,-.049],[.037,.031,.043]);head('#704e46',-.079,.026,.059);
  const horn=mesh(own(new T.ConeGeometry(.012,.044,7)),'#634c4a',[0,.052,.133],[1,1,1]);horn.rotation.x=Math.PI/2;
  for(let j=0;j<3;j++)ball(j%2?'#7a5d51':'#b18b56',[0,.058,.016+j*.031],[.035,.028,.010]);
  for(const i of [-1,1]){
   const a=wing(i,-.012,'#a89a7f',[[.006,.008],[.052,-.008],[.084,-.038],[.065,-.074],[.042,-.064],[.014,-.041]]);
   const b=wing(i,.008,'#9e8b77',[[.006,.006],[.041,-.010],[.070,-.043],[.055,-.058],[.030,-.044],[.009,-.023]]);
   b.position.y-=.007;a.rotation.z=i*.17;
   chain('#70564a',.003,[i*.014,.070,-.097],[i*.037,.092,-.119],[i*.050,.088,-.151]);
  }
  legs(.065,.042);
 }else if(id==='islandCicadaMothLarva'){
  // Fine white fibers radiate around a low larva instead of the plain egg sac of a scale.
  for(let j=0;j<6;j++){
   const z=-.047+j*.022,w=.024-Math.abs(j-2)*.002;
   ball(j%2?'#ad9980':color,[0,.037,z],[w,.020,.024]);
   for(const i of [-1,1]){
    ball('#ddd1b5',[i*.020,.050,z],[.013,.011,.017]);
    chain('#eee8d5',.002,[i*.018,.054,z],[i*.040,.058,z+.003],[i*(.054+j*.002),.045,z+.016]);
    chain('#f3ebd4',.0018,[i*.017,.049,z],[i*.040,.047,z-.012],[i*.051,.035,z-.017]);
   }
  }
  head('#8c7360',-.065,.020,.035);
 }
 return {root,wings,tail:undefined,fronds};
}
