/** A compact, deterministic puppet blueprint shared by WebGL and the 2D fallback. */
export type Body='bird'|'quadruped'|'insect'|'plant'|'fish'|'amphibian'|'reptile'|'shell'|'spirit'|'fungus'|'mineral'|'machine'|'dragon'
export type Traits={readonly family:string;readonly body:Body;readonly palette:readonly [number,number,number];readonly stage:1|2|3;readonly habitat?:string;readonly element?:string}
export type Point=[number,number,number]
export type Part={shape:'oval'|'box'|'facet'|'cone'|'ring';p:Point;r:Point;c:number;rotation:Point;role:'body'|'face'|'left'|'right'|'tail'}
const ink=0x191e35, milk=0xfff3df
const hash=(s:string)=>[...s].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261)
const scaleShade=(c:number,n:number)=>[16,8,0].reduce((s,k)=>s|(Math.min(255,Math.round(((c>>k)&255)*n))<<k),0)
const toPoint=(a:Point,n:number):Point=>[a[0]*n,a[1]*n,a[2]*n]
export const expansionHex=(n:number)=>'#'+n.toString(16).padStart(6,'0')

/**
 * The recipes vary their skeletal layout by real habitat/body plan, and carry
 * a stable family ornament/feature combination through the full evolution line.
 * The final stage has a new silhouette, not merely a different material.
 */
export function expansionPuppet(t:Traits,variant=false):{parts:Part[];head:Point;floating:boolean}{
 const parts:Part[]=[]
 const key=hash(t.family), pattern=(key>>>6)%7, stage=t.stage, adv=stage-1
 const s=.79+adv*.15, broad=.88+((key>>>2)&7)*.031
 const [base,accent,shine]=variant?[t.palette[2],t.palette[1],t.palette[0]]:t.palette
 const shade=scaleShade(base,.77)
 const add=(shape:Part['shape'],c:number,p:Point,r:Point,rotation:Point=[0,0,0],role:Part['role']='body')=>{
  parts.push({shape,p:toPoint(p,s),r:toPoint(r,s),c,rotation,role})
 }
 const oval=(c:number,p:Point,r:Point,rotation:Point=[0,0,0],role:Part['role']='body')=>add('oval',c,p,r,rotation,role)
 const facet=(c:number,p:Point,r:Point,rotation:Point=[0,0,0],role:Part['role']='body')=>add('facet',c,p,r,rotation,role)
 const cone=(c:number,p:Point,r:Point,rotation:Point=[0,0,0],role:Part['role']='body')=>add('cone',c,p,r,rotation,role)
 const box=(c:number,p:Point,r:Point,rotation:Point=[0,0,0],role:Part['role']='body')=>add('box',c,p,r,rotation,role)
 let head:Point=[0,1.04,.40], floating=false, faceRadius=.35, eyeDepth=.28
 function face(now:Point,width=.32,height=.3,depth=.30){
  head=now; faceRadius=width; eyeDepth=depth
  oval(base,head,[width,height,depth],[0,0,0],'face')
  oval(accent,[0,head[1]-.12,head[2]+depth*.66],[width*.68,height*.37,depth*.36],[0,0,0],'face')
 }
 function eyes(){
  for(const side of [-1,1]){
   const px=side*faceRadius*.49, py=head[1]+.045, pz=head[2]+eyeDepth*.92
   oval(ink,[px,py,pz],[.048,.064,.026],[0,side*.2,0],'face')
   oval(milk,[px-.014,py+.022,pz+.022],[.017,.020,.01],[0,0,0],'face')
   if(pattern%2===0)oval(shine,[side*faceRadius*.72,py-.112,pz-.016],[.076,.029,.022],[0,0,0],'face')
  }
 }
 function foot(x:number,z:number,wide=.11){
  oval(shade,[x,.19,z],[wide,.17,.11])
  oval(accent,[x,.075,z+.045],[wide*1.07,.075,.145])
 }
 const wing=(side:number,height:number,length:number,z:number,pointed=false)=>{
  const role=side<0?'left':'right'
  oval(accent,[side*length*.70,height,z],[length*.66,.195,.18],[0,-side*.18,side*.26],role)
  for(let j=0;j<2+stage;j++){
   const x=side*(length*.53+j*.092), rise=height+(pointed?.045:-.04)*j
   oval(j%2===0?shine:base,[x,rise,z+.10],[.095,.16+adv*.025,.066],[.12,0,-side*(.28+j*.072)],role)
  }
 }
 switch(t.body){
  case 'bird':
   oval(base,[0,.62,0],[.35*broad,.45,.32])
   oval(accent,[0,.63,.23],[.26,.28,.14])
   for(const side of [-1,1]){foot(side*.14,.1,.084);wing(side,.74,.53+adv*.11,-.07)}
   face([0,1.12,.18],.34,.315,.29)
   oval(shine,[0,1.065,.464],[.105,.06,.108],[0,0,0],'face')
   for(let j=0;j<stage;j++)oval(accent,[0,.65+j*.06,-.34-j*.087],[.117,.09,.19+adv*.04],[-.24-j*.23,0,0],'tail')
   break
  case 'quadruped':
   oval(base,[0,.52,-.16],[.40*broad,.33,.57])
   for(const side of [-1,1])for(const z of [-.40,.30])foot(side*.235,z)
   face([0,.92,.35],.38,.32,.315)
   for(const side of [-1,1]){
    const x=side*(.24+(pattern%3)*.026)
    oval(shade,[x,1.18+adv*.035,.27],[.114,.22+(key%3)*.035,.09],[.11,0,-side*.32],'face')
    oval(shine,[x,1.20+adv*.035,.327],[.068,.135,.044],[.11,0,-side*.32],'face')
   }
   oval(accent,[.06,.64,-.63],[.13,.11,.27+adv*.03],[.50,0,.12],'tail')
   if(stage>1){for(const side of [-1,1])oval(shine,[side*.29,.51,-.05],[.13,.19,.36],[.2,0,side*.2])}
   break
  case 'insect':
   floating=pattern%2===0
   oval(shade,[0,.62,-.19],[.30,.31,.52])
   for(let j=0;j<stage+1;j++)oval(j%2===0?base:accent,[0,.63-j*.021,-.23-j*.115],[.31-j*.037,.29-j*.024,.17])
   for(const side of [-1,1]){
    for(let j=0;j<3;j++)oval(shade,[side*(.24+j*.028),.29,-.36+j*.19],[.16,.069,.06],[0,0,side*.58],side<0?'left':'right')
    wing(side,.91,.48+adv*.12,-.23,true)
    cone(shine,[side*.12,1.34,.28],[.072,.21,.07],[0,0,-side*.40],'face')
    oval(accent,[side*.18,1.52,.28],[.09,.09,.079],[0,0,0],'face')
   }
   face([0,.91,.28],.32,.27,.26)
   break
  case 'plant':
   oval(shade,[0,.21,0],[.41,.19,.39])
   oval(base,[0,.58,.02],[.34*broad,.38,.32])
   const petals=pattern%2===0?5+adv*2:4+adv*2
   for(let j=0;j<petals;j++){
    const a=(j/petals)*Math.PI*2
    oval(j%2===0?accent:shine,[Math.sin(a)*(.32+adv*.06),.98+(j%2)*.076,Math.cos(a)*(.31+adv*.07)],
     [.18,.20,.09],[-Math.cos(a)*.66,0,Math.sin(a)*.76])
   }
   face([0,.86,.30],.29,.275,.25)
   oval(shine,[0,1.14,.05],[.23,.12,.22])
   break
  case 'fish':
   floating=true
   oval(base,[0,.75,-.05],[.32*broad,.38,.49])
   oval(accent,[0,.58,.05],[.28,.17,.36])
   face([0,.83,.33],.30,.25,.28)
   for(const side of [-1,1]){
    oval(shine,[side*(.28+adv*.06),.66,-.035],[.21+adv*.044,.06,.24],[-.2,side*.24,side*.4],side<0?'left':'right')
    oval(accent,[side*.11,.73+side*(.11+adv*.055),-.61],[.11,.17+adv*.06,.21],[-side*.49,0,side*.3],'tail')
   }
   for(let j=0;j<stage+1;j++)cone(shine,[0,1.068-j*.025,-.16-j*.12],[.060,.12,.10],[-.36,0,0])
   break
  case 'amphibian':
   oval(base,[0,.36,-.14],[.48*broad,.29,.47])
   for(const side of [-1,1]){
    oval(accent,[side*.35,.23,-.23],[.20,.18,.24]);foot(side*.27,.32,.11)
    oval(base,[side*.23,.89,.24],[.17,.17,.19],[0,0,0],'face')
    oval(shine,[side*.18,.978,.214],[.09,.08,.12],[0,0,0],'face')
   }
   face([0,.655,.34],.43,.24,.28)
   oval(accent,[0,.46,.48],[.32,.09,.16],[0,0,0],'face')
   for(let j=0;j<2+stage;j++)oval(shine,[(j%2?-1:1)*(.22+(j%3)*.04),.55,-.12-j*.055],[.069,.048,.074])
   if(stage===3)oval(shade,[0,.27,-.63],[.155,.105,.27],[.38,0,0],'tail')
   break
  case 'reptile':
   oval(base,[0,.38,-.12],[.32,.31,.57])
   for(const side of [-1,1])for(const z of [-.4,.27])foot(side*.275,z,.085)
   for(let j=0;j<2+stage;j++)cone(shine,[0,.65+(j%2)*.07,-.46+j*.14],[.072,.17+adv*.044,.084],[.24,0,0])
   oval(shade,[.10,.26,-.66],[.10,.09,.31+adv*.06],[-.12,-.22,0],'tail')
   face([0,.70,.43],.36,.245,.30)
   oval(accent,[0,.632,.685],[.28,.1,.16],[0,0,0],'face')
   break
  case 'shell':
   oval(shade,[0,.30,0],[.49,.246,.45])
   oval(base,[0,.56,-.08],[.525*broad,.41,.51])
   for(const side of [-1,1]){
    for(let j=0;j<2;j++)foot(side*.34,-.35+j*.48,.083)
    if(stage>1)oval(shine,[side*.44,.56,.04],[.14,.13,.24],[0,0,side*.13])
   }
   for(let j=0;j<4+adv*2;j++){
    const a=j*Math.PI*2/(4+adv*2)
    facet(j%2===0?accent:shine,[Math.cos(a)*.28,.81,Math.sin(a)*.265-.07],[.135,.15+adv*.035,.132],[.15,a,Math.cos(a)*.2])
   }
   face([0,.42,.45],.27,.22,.255)
   break
  case 'spirit':
   floating=true
   oval(base,[0,.76,0],[.36*broad,.47,.34])
   face([0,.97,.18],.33,.285,.31)
   for(let j=0;j<stage+2;j++){
    const a=(j/(stage+2))*Math.PI*2
    oval(j%2===0?shine:accent,[Math.cos(a)*.41,.53-(j%2)*.10,Math.sin(a)*.29],[.13,.093,.23],[.42,a,.35],'tail')
   }
   for(const side of [-1,1])facet(shine,[side*(.40+adv*.055),.99,.02],[.102,.18,.096],[.2,0,side*.45],side<0?'left':'right')
   if(stage===3)add('ring',accent,[0,1.33,.06],[.46,.44,.28],[.85,0,0])
   break
  case 'fungus':
   oval(base,[0,.38,.03],[.29,.38,.285])
   for(const side of [-1,1])foot(side*.17,.07,.091)
   const cap=.44+adv*.095
   oval(shade,[0,.84,-.022],[cap,.17,.42])
   oval(accent,[0,.94,-.045],[cap,.25+adv*.022,.46])
   for(let j=0;j<4+adv*3;j++){
    const a=j*2.4, rad=.15+(j%3)*.07
    oval(shine,[Math.cos(a)*rad,1.10+(j%3===0?.055:0),Math.sin(a)*rad],[.073,.045,.076])
   }
   face([0,.58,.25],.27,.225,.255)
   if(stage>1)for(const side of [-1,1]){oval(base,[side*.38,.45,-.08],[.09,.19,.10]);oval(accent,[side*.39,.59,-.089],[.18,.10,.16])}
   break
  case 'mineral':
   facet(shade,[0,.46,0],[.56*broad,.46,.47],[.15,.12,.07])
   for(const side of [-1,1]){foot(side*.27,.19,.107);facet(base,[side*.41,.40,.01],[.19,.25,.16],[.24,0,-side*.23],side<0?'left':'right')}
   for(let j=0;j<3+adv;j++){
    const x=(j%2===0?1:-1)*(.05+j*.072)
    facet(j%2===0?accent:shine,[x,.83+(j%3)*.098,-.14+(j%3)*.061],[.13,.21+adv*.04,.15],[.06,.41,x])
   }
   face([0,.64,.31],.35,.28,.243)
   break
  case 'machine':
   box(shade,[0,.43,-.03],[.41*broad,.32,.39],[.11,.08,0])
   oval(base,[0,.59,.02],[.38,.275,.39])
   for(const side of [-1,1]){
    const role=side<0?'left':'right'
    add('ring',accent,[side*.38,.302,-.025],[.22,.22,.68],[0,Math.PI/2,0],role)
    oval(shine,[side*.38,.302,.02],[.09,.10,.10],[0,0,0],role)
    box(base,[side*.36,.71+adv*.075,.26],[.118,.205,.12],[0,0,side*.27],role)
   }
   face([0,.94,.21],.34,.245,.30)
   box(accent,[0,.87,.467],[.22,.107,.068],[0,0,0],'face')
   for(let j=0;j<stage;j++)box(shine,[(j-(stage-1)/2)*.15,1.19+j*.045,.095],[.05,.08+j*.022,.057],[0,0,.18],'face')
   break
  case 'dragon':
   floating=stage===3
   oval(base,[0,.59,-.07],[.39*broad,.42,.49])
   oval(accent,[0,.53,.29],[.30,.34,.21])
   for(const side of [-1,1]){
    foot(side*.20,.22,.127)
    wing(side,.89,.53+adv*.135,-.11,true)
    cone(shine,[side*.22,1.43+adv*.058,.26],[.08,.16+adv*.025,.08],[-.20,0,-side*.35],'face')
   }
   face([0,1.11,.35],.35,.32,.31)
   oval(accent,[0,1.005,.62],[.23,.115,.16],[0,0,0],'face')
   oval(shade,[.08,.325,-.60],[.15,.14,.35+adv*.05],[-.16,-.18,0],'tail')
   if(stage===3)facet(shine,[.11,.41,-.89],[.152,.155,.20],[0,.3,.17],'tail')
   break
 }

 // Every line has a habitat-inspired physical feature. These fixtures are
 // sculpted onto the rigs; even without colour each has a recognizable prop.
 const trim=(c:number,p:Point,r:Point,a:Point=[0,0,0])=>box(c,p,r,a)
 const loops=(c:number,p:Point,r:Point,a:Point=[0,0,0],part:Part['role']='body')=>add('ring',c,p,r,a,part)
 switch(t.family){
  case 'chalkfin':
   for(const d of [-1,1])for(let i=0;i<2+adv;i++)trim(milk,[d*(.273-i*.023),.76,-.23-i*.076],[.017,.024,.11],[0,d*.2,d*.04])
   if(stage===3)loops(milk,[0,.745,-.86],[.23,.25,.28],[0,0,.16],'tail')
   break
  case 'bellbeak':
   cone(accent,[0,1.43+adv*.058,.18],[.19+adv*.019,.145,.18],[0,0,0],'face')
   oval(shine,[0,1.29+adv*.058,.25],[.06,.076,.073],[0,0,0],'face')
   break
  case 'paperhide':
   for(const d of [-1,1])trim(accent,[d*.24,.79+adv*.06,-.23],[.27+adv*.09,.042,.32],[.17,0,d*.32])
   break
  case 'lintloom':
   for(let i=0;i<stage+2;i++)loops(shine,[0,.65-i*.023,-.23-i*.09],[.25-i*.031,.29-i*.026,.076],[0,0,.1])
   break
  case 'brickjaw':
   for(let i=0;i<stage+1;i++)for(const d of [-1,1])trim(i%2===0?accent:base,[d*(.33+i*.027),.36+i*.096,.155],[.14,.05,.20],[0,0,-d*.072])
   break
  case 'canopyfox':
   for(const d of [-1,1])for(let i=0;i<stage;i++)oval(shine,[d*(.28+i*.121),.85+i*.09,-.36],[.17,.051,.26],[.22,d*.31,d*.49])
   cone(accent,[.13,.73,-.69],[.064,.30,.08],[-.69,-.21,.39],'tail')
   break
  case 'mossbell':
   loops(shine,[0,.82,-.064],[.41+adv*.081,.40+adv*.081,.16],[1.57,0,0])
   for(const d of [-1,1])oval(accent,[d*.28,.54,.008],[.07,.17,.069])
   break
  case 'duskhopper':
   for(const d of [-1,1]){oval(shade,[d*.36,.24,-.39],[.063,.09,.32],[.44,d*.27,d*.27]);oval(shine,[d*.35,.34,-.46],[.081,.081,.09])}
   break
  case 'lichenlamp':
   for(let i=0;i<3+adv;i++)oval(shine,[(i%2-0.5)*.39,.46+i*.08,.28],[.05,.057,.036])
   if(stage===3)for(const d of [-1,1])oval(accent,[d*.50,1.00,-.054],[.27,.064,.14],[0,d*.22,d*.24])
   break
  case 'resinsnail':
   loops(shine,[0,.65,.444],[.249,.205,.139],[0,0,.22]);loops(milk,[0,.64,.469],[.13,.115,.086],[0,0,.22])
   for(const d of [-1,1])oval(accent,[d*.31,.43,.53],[.057,.17,.063],[0,0,d*.35])
   break
  case 'floodreed':
   oval(shine,[0,1.062,.54],[.067,.053,.18+adv*.051],[.06,0,0],'face')
   for(const d of [-1,1])trim(accent,[d*.14,.221,.13],[.034,.245,.041],[.06,0,d*.07])
   break
  case 'silttoad':
   for(const d of [-1,1])for(let i=0;i<stage;i++)oval(shine,[d*(.38+i*.058),.60-i*.043,.25-i*.11],[.092,.124,.07],[.43,0,d*.26])
   break
  case 'tidelily':
   oval(accent,[0,.184,-.09],[.55+adv*.105,.055,.51])
   for(const d of [-1,1])oval(shine,[d*.29,.204,.12],[.145,.032,.24],[0,d*.45,0])
   break
  case 'currentail':
   for(let i=0;i<3+adv;i++)facet(shine,[(i%2-.50)*.18,.86,.165-i*.235],[.104,.061,.14],[0,i*.41,0],'tail')
   break
  case 'rippleshell':
   for(let i=0;i<3+adv;i++)trim(accent,[0,.66+i*.077,-.11+i*.032],[.43-i*.043,.044,.37-i*.035],[.10,0,(i%2-.5)*.17])
   break
  case 'micaeater':
   for(const d of [-1,1])for(let i=0;i<1+stage;i++)trim(i%2?shine:accent,[d*(.33+i*.049),.71+i*.06,-.18],[.104,.039,.29-i*.021],[.03,0,d*.41])
   break
  case 'echomidge':
   for(const d of [-1,1])loops(shine,[d*(.49+adv*.09),.94,-.23],[.152+adv*.05,.166,.11],[.24,d*.46,0],d<0?'left':'right')
   break
  case 'strataroot':
   for(const d of [-1,1])for(let i=0;i<stage+1;i++)oval(i%2?shine:accent,[d*(.29+i*.038),.21-i*.015,i*.16-.215],[.21,.048,.10],[0,d*.24,d*.08])
   break
  case 'carbontorch':
   for(let i=0;i<stage+2;i++)oval(i%2?shine:0x322636,[(i%2-.5)*.35,1.26+i*.056,-.12-i*.043],[.12,.17,.10],[.24,.19,.30],'tail')
   break
  case 'copperclaw':
   for(const d of [-1,1])for(let i=0;i<2+adv;i++)cone(accent,[d*(.31+i*.073),.63-i*.022,.575],[.030,.127,.035],[-.15,0,-d*1.19],'face')
   break
  case 'wirejay':
   for(const d of [-1,1])for(let i=0;i<stage+1;i++)trim(shine,[d*(.29+i*.12),.76,.13],[.095,.022,.055],[0,d*.23,d*.30])
   break
  case 'cogslug':
   loops(shine,[0,.99,-.25],[.25+adv*.06,.25+adv*.06,.31],[.68,0,0])
   for(let i=0;i<6+adv*2;i++){const a=i*Math.PI*2/(6+adv*2);trim(accent,[Math.cos(a)*(.25+adv*.068),.99+Math.sin(a)*(.25+adv*.068),-.26],[.075,.065,.09],[.12,0,a])}
   break
  case 'stormkite':
   for(const d of [-1,1])facet(shine,[d*(.32+adv*.075),1.09,-.125],[.34+adv*.085,.27,.073],[.14,d*.33,d*.52],d<0?'left':'right')
   break
  case 'glassback':
   for(let i=0;i<2+stage;i++)facet(shine,[(i%2-.5)*.23,.73+i*.039,.06-i*.112],[.13,.14+adv*.043,.063],[.37,i*.52,-.21])
   break
  case 'roofivy':
   for(const d of [-1,1])for(let i=0;i<2+stage;i++)oval(accent,[d*(.28+i*.043),.87-i*.13,-.24+i*.067],[.12,.145,.052],[.35,0,d*.58])
   break
  case 'ashskink':
   for(const d of [-1,1])oval(shine,[d*.32,.58,.32],[.16+adv*.042,.068,.19],[.32,0,d*.42])
   break
  case 'lavaprawn':
   for(const d of [-1,1]){oval(shine,[d*.37,.31,.51],[.109,.115,.25],[.21,d*.29,0],d<0?'left':'right');cone(accent,[d*(.19+adv*.06),.53,.685],[.033,.16,.04],[.33,0,-d*.72],'face')}
   break
  case 'steamorchid':
   for(const d of [-1,1])for(let i=0;i<2+adv;i++)oval(shine,[d*(.30+i*.042),1.28+i*.095,-.15-i*.065],[.081+i*.014,.063,.087],[0,0,d*.30])
   break
  case 'cindergoat':
   for(const d of [-1,1]){loops(shine,[d*(.36+adv*.039),1.22,.24],[.13+adv*.028,.21+adv*.04,.20],[.30,d*.22,-d*.28],'face');facet(accent,[d*.15,.063,.405],[.11,.072,.09])}
   break
  case 'sulfurspore':
   for(let i=0;i<stage+2;i++)oval(i%2?shine:accent,[(i%2-.5)*.34,1.34+i*.084,-.12-i*.064],[.065+i*.014,.055,.073])
   break
  case 'snowgrouse':
   for(const d of [-1,1])for(let i=0;i<stage+1;i++)oval(milk,[d*(.18+i*.10),.30+i*.06,-.125-i*.09],[.154,.12,.11],[.09,0,d*.38])
   break
  case 'iceringseal':
   loops(shine,[0,.53,-.12],[.48,.37,.21],[.29,0,.18]);for(const d of [-1,1])oval(accent,[d*.40,.228,-.15],[.22,.056,.23],[.12,d*.42,d*.13])
   break
  case 'frostmoth':
   for(const d of [-1,1])for(let i=0;i<1+stage;i++)facet(milk,[d*(.34+i*.112),.95-i*.044,.078],[.069,.105,.049],[.21,d*.27,d*.31],d<0?'left':'right')
   break
  case 'pinecrystal':
   for(let i=0;i<2+stage;i++)cone(i%2?shine:accent,[0,.50+i*.18,-.239],[.39-i*.048,.19,.32-i*.038],[-.10,0,0])
   break
  case 'aurorapike':
   for(let i=0;i<2+stage;i++)oval(i%2?shine:accent,[0,1.07-i*.028,-.21-i*.124],[.043,.11+adv*.022,.125],[.45,0,0])
   break
  case 'starcradle':
   loops(shine,[0,.56,-.09],[.46+adv*.045,.435+adv*.044,.134],[.91,.30,.21]);facet(milk,[0,1.38,.21],[.13,.19,.083],[.13,.15,.28],'face')
   break
  case 'prismhart':
   for(const d of [-1,1]){facet(shine,[d*(.27+adv*.068),1.38,.075],[.101,.27+adv*.054,.086],[.08,d*.20,d*.59],'face');facet(accent,[d*.46,1.52,.025],[.072,.153,.065],[.09,0,d*.42],'face')}
   break
  case 'meteorbeetle':
   facet(shade,[0,1.06,-.30],[.24+adv*.05,.21,.235],[.27,.15,.32]);facet(shine,[.10,1.18,-.21],[.13,.12,.12],[.31,.13,.17])
   break
  case 'lunarspore':
   loops(shine,[0,1.14,-.04],[.33+adv*.06,.26+adv*.048,.059],[.75,.39,.22]);oval(milk,[.21,1.14,.025],[.083,.077,.061])
   break
  case 'orbitwing':
   loops(accent,[0,.72,-.27],[.54+adv*.081,.46+adv*.09,.075],[.66,.28,.32])
   for(const d of [-1,1])trim(shine,[d*(.49+adv*.108),.77,.025],[.21,.065,.055],[.18,d*.41,d*.46])
   break
  case 'ruinwyrm':
   for(const d of [-1,1])facet(shine,[d*(.34+adv*.066),1.10,-.19],[.22,.22,.155],[.21,d*.19,-d*.27])
   loops(accent,[0,1.25,-.11],[.31+adv*.05,.39+adv*.05,.17],[.35,.13,0])
   break
  case 'terracarapace':
   for(let i=0;i<3+adv;i++)trim(i%2?accent:shine,[0,.53+i*.118,-.23+i*.027],[.49-i*.074,.045,.42-i*.054],[.025,0,.055])
   break
  case 'windnek':
   for(const d of [-1,1])oval(shine,[d*.33,.74,.24],[.22+adv*.04,.056,.28],[.57,d*.22,d*.40],d<0?'left':'right')
   break
  case 'ancestralnewt':
   for(const d of [-1,1])for(let i=0;i<2+stage;i++)oval(shine,[d*(.33+i*.062),.72-i*.032,.32-i*.077],[.11,.044,.077],[.19,d*.31,d*.42])
   break
  case 'thunderspine':
   for(let i=0;i<stage+3;i++)cone(i%2?shine:accent,[0,1.05-i*.081,-.25-i*.103],[.053,.18+adv*.034,.086],[-.47,0,(i%2-.5)*.51])
   break
 }

 eyes()
 // Family accent patterns hold through evolutions; later stages branch and
 // become full crests, shoulder shields, external gems, whiskers or flowers.
 const y=head[1]+.235
 for(const side of [-1,1]){
  if(pattern===0) oval(shine,[side*(.12+adv*.048),y+adv*.061,head[2]-.06],[.062,.16+adv*.055,.07],[.23,0,-side*.58],'face')
  if(pattern===1) facet(shine,[side*(.16+adv*.053),y+adv*.045,head[2]-.09],[.084,.122+adv*.04,.076],[.2,side*.30,-side*.21],'face')
  if(pattern===2) oval(shine,[side*.29,head[1]-.09,head[2]+.19],[.13+adv*.031,.066,.06],[0,side*.16,side*.32],'face')
  if(pattern===3) for(let j=0;j<stage;j++)oval(j%2===0?shine:accent,[side*(.16+j*.065),y+.014+j*.069,head[2]-.05],[.085,.093,.061],[.3,0,-side*.30],'face')
  if(pattern===4) add('ring',shine,[side*(.32+adv*.051),head[1]+.04,head[2]-.04],[.094+adv*.019,.12+adv*.018,.14],[.18,0,side*.31],'face')
  if(pattern===5) cone(shine,[side*(.1+adv*.05),y+.03+adv*.05,head[2]+.025],[.052,.10+adv*.067,.058],[.10,0,-side*.43],'face')
  if(pattern===6) oval(shine,[side*(.35+adv*.042),head[1]-.12,head[2]+.10],[.05,.15+adv*.038,.045],[.14,0,side*.75],'face')
 }
 if(stage===3&&t.body!=='spirit')facet(shine,[0,head[1]+.16,head[2]+eyeDepth*.80],[.075,.098,.067],[0,.39,.13],'face')
 return {parts,head:toPoint([head[0],head[1],head[2]+eyeDepth*.38],s),floating}
}
