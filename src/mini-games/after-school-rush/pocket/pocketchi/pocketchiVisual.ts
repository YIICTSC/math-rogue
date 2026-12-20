import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {PetPhase,PetResult,type PetPalette,type PetScreen} from './pocketchiCore';

const mono={night:'#151515',far:'#303030',panel:'#242424',line:'#747474',light:'#e9e9e9',white:'#fafafa',pet:'#d3d3d3',trim:'#747474',enemy:'#a3a3a3',shade:'#101010'};
const color={night:'#142428',far:'#334f45',panel:'#1b3433',line:'#729184',light:'#dae5b8',white:'#fff0c5',pet:'#d4d593',trim:'#bc706b',enemy:'#8fb4aa',shade:'#172333'};
const ascii:Readonly<Record<string,readonly number[]>>={
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[7,4,5,5,7],H:[5,5,7,5,5],
 I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[6,5,6,4,4],
 Q:[7,5,5,7,1],R:[6,5,6,5,5],S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '/':[1,1,2,4,4],'+':[0,2,7,2,0],'!':[2,2,2,0,2],'?':[7,1,3,0,2],':':[0,2,0,2,0],' ':[],
};
const own:Readonly<Record<string,readonly string[]>>={
 'ポ':['0001001','0001010','1111111','0001000','0101001','1001010','0011000'],
 'ケ':['0010000','0011111','0100100','1000100','0000100','0001000','0110000'],
 'ッ':['0000000','0000000','0100100','0100101','0000001','0000010','0001100'],
 'チ':['0000010','0011100','0001000','1111111','0001000','0010000','1100000'],
 'ご':['0011111','0000101','0000000','0000000','0100000','1000000','0111110'],
 'げ':['0100101','0101000','0111111','0101000','0101000','0001000','0110000'],
 'き':['0010000','1111100','0001000','1111110','0001000','0100000','0011100'],
 'ヒ':['0100000','0100010','0111100','0100000','0100000','0100000','0011110'],
 'ミ':['1111000','0000110','0110000','0001100','1100000','0011100','0000011'],
 'か':['0100000','0111010','1101010','0101001','1001001','1001000','0011000'],
 'は':['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 'け':['0100100','0100100','0111111','0100100','0100100','0001000','0110000'],
 'や':['0101000','0101110','1110001','0010001','0010110','0010000','0001000'],
};
const labels={
 title:['POCKETCHI','ポケットチ'],level:['LEVEL','レベル'],life:['LIFE','げんき'],route:['LEFT','のこり'],feed:['A FOOD','A ごはん'],duel:['B DUEL','B たいせん'],
 new:['A NEW','A はじめる'],resume:['B START','B つづき'],save:['SAVE','ほぞん'],start:['READY','よーい'],stop:['A / B STOP','A / B とめる'],
 hit:['HIT','ヒット'],miss:['MISS','ミス'],win:['NICE!','クリア'],grow:['LEVEL UP','レベルアップ'],meal:['FOOD +1','ごはん'],
 rest:['A / B HELP','A / B てあて'],worn:['REST','やすむ'],med:['RECOVER','てあて'],finish:['JOURNEY CLEAR','ぜんぶ クリア'],
 again:['KEEP GOING','つづける'],replace:['NEW PET?','はじめから?'],confirm:['A NEW  B BACK','A はじめる  B もどる'],
} as const;
const more:Readonly<Record<string,readonly string[]>>={
 'づ':['0000101','0111110','1000001','0000001','0000010','0000100','0011000'],
 'と':['0100000','0100000','0010000','0001000','0010000','0100001','0011110'],
 'む':['0100000','1111001','0100010','1110000','1110001','0100001','0011110'],
 'ほ':['0101111','0100100','0101111','0100100','0100111','0101010','0100111'],
 'ぞ':['0010101','0001000','0010000','1111110','0011000','0100000','0011100'],
 'プ':['1111101','0000101','0000010','0000010','0000100','0001000','0110000'],
 'ぜ':['0000101','0100100','1111110','0100100','0101000','0100000','0011110'],
 'ぶ':['0010101','0000000','0001000','0100101','1001001','1001001','0011000'],
 'ら':['0011100','0000000','0100000','0111100','1000010','0000010','0111100'],
};
function isAscii(k:string){return Object.hasOwn(ascii,k);}
export const pocketchiKanaComplete=()=>Object.values(labels).every(([,s])=>[...s].every(ch=>isAscii(ch)||Object.hasOwn(own,ch)||Object.hasOwn(more,ch)||hasLcdKana(ch)));
const width=(s:string,k=1)=>Math.max(0,[...s].reduce((l,v)=>l+(isAscii(v)?4:8),0)-1)*k;
const rabbit=[
 '.....pp.......pp.....', '....pppt.....tppp....','...pppppt...tppppp...','...pppppt...tppppp...',
 '...pppppp...pppppp...', '....pppppp.pppppp....','.....ppppppppppp.....','....ppppppppppppp....',
 '...ppppppppppppppp...','..ppppp.sppps.ppppp..','..ppppp.sspss.ppppp..','..ppppppppppppppppp..',
 '...ppppp.ppr.ppppp...','....pppprrrrppppp....','....pppprrrrppppp....','....ppppprrpppppp....',
 '...rpppppppppppppr...','...rrrrrrrrrrrrrrr...','....ppppp...ppppp....','...ppppp.....ppppp...',
];
const scout=[
 '........ee........','.......eeee.......','......eeeeee......','....eee....eee....',
 '...eeeeeeeeeeee...','..eeeeeeeeeeeeee..','..eeee.eeee.eeee..','..eeee.eeee.eeee..',
 '...eeeeeeeeeeee...','...eeeeeeeeeeee...','....eeeeeeeeee....','.....eee..eee.....','....ee......ee....',
];
export function renderPocketchi(ctx:CanvasRenderingContext2D,s:PetScreen,palette:PetPalette,jp:boolean,trial:boolean){
 const v=palette==='pocket'?color:mono;
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{
   if(w<1||h<1)return;ctx.fillStyle=c;ctx.fillRect(x,y,w,h);
 };
 const text=(phrase:string,x:number,y:number,c=v.light,k=1)=>{
   for(const ch of phrase){
     if(isAscii(ch)){ascii[ch].forEach((bits,yy)=>{for(let xx=0;xx<3;xx++)if(bits&(4>>xx))rect(x+xx*k,y+yy*k,k,k,c);});x+=k*4;continue;}
     const custom=own[ch]??more[ch];
     if(custom)custom.forEach((r,yy)=>{for(let xx=0;xx<7;xx++)if(r[xx]==='1')rect(x+xx*k,y+yy*k,k,k,c);});
     else drawLcdKana(ctx,ch,x,y,c,k);
     x+=k*8;
   }
 };
 const L=(k:keyof typeof labels)=>labels[k][jp?1:0];
 const center=(str:string,y:number,k=1,c=v.light)=>text(str,(128-width(str,k))>>1,y,c,k);
 const badge=(n:number,x:number,y:number,invert=false)=>{
   for(let i=0;i<7;i++)rect(x+(invert?-i:i)*5,y,4,3,i<n?v.light:v.far);
 };
 const sky=()=>{
   for(let i=0;i<11;i++){const x=(i*61+3)%127,y=12+(i*47)%28;rect(x,y,1,1,v.far);}
   rect(0,57,128,1,v.line);rect(0,58,128,6,v.panel);
   for(let i=0;i<19;i++)rect((i*11+3)%127,60+(i%4),1,1,v.far);
 };
 const sprite=(data:readonly string[],x:number,y:number,k=1,flip=false)=>{
   for(let dy=0;dy<data.length;dy++)for(let dx=0;dx<data[dy].length;dx++){
     const ink=({p:v.pet,e:v.enemy,r:v.trim,t:v.trim,s:v.shade} as Record<string,string>)[data[dy][dx]];
     if(ink)rect(x+(flip?data[dy].length-1-dx:dx)*k,y+dy*k,k,k,ink);
   }
 };
 rect(0,0,128,64,v.night);sky();
 if(s.phase===PetPhase.Title||s.phase===PetPhase.Confirm||s.phase===PetPhase.Journey){
   const ending=s.phase===PetPhase.Journey,config=s.phase===PetPhase.Confirm;
   sprite(rabbit,55,27);
   center(config?L('replace'):ending?L('finish'):L('title'),5,!jp&&!ending&&!config?2:1,v.white);
   center(config?L('confirm'):ending?L('again'):L('resume'),51);
   if(!config&&!ending&&s.hasSave)text(L('new'),4,16,v.line);
   return;
 }
 text(L('level')+' '+s.level,3,1);
 const trail=L('route')+' '+s.distance;text(trail,126-width(trail),1);
 if(s.phase===PetPhase.Home){
   const dx=((Math.floor(s.time/8)%9)-4)*4,up=s.time%30<15?1:0;
   sprite(rabbit,54+dx,35-up,1,dx<0);
   text(L('feed'),3,47);const d=L('duel');text(d,125-width(d),47);
   badge(s.hp,3,11);
   if(s.info){text(L('life')+' '+s.hp+'/'+s.cap,3,20);if(!trial)text(L('save'),101-width(L('save')),13,v.line);}
   return;
 }
 badge(s.hp,120,11,true);
 if(s.phase!==PetPhase.Meal&&s.phase!==PetPhase.Rest)badge(s.enemyHp,3,11);
 sprite(rabbit,s.phase===PetPhase.Meal?56:88,35);
 if([PetPhase.Approach,PetPhase.Aim,PetPhase.Feedback,PetPhase.Clash].includes(s.phase))sprite(scout,19,43,1,true);
 if(s.phase===PetPhase.Aim||s.phase===PetPhase.Feedback){
   for(let j=0;j<14;j++){
      const x=8+j*8,y=25,lit=!!(s.targets&(1<<j));rect(x,y,7,8,lit?v.line:v.panel);
      if(lit){for(let dy=0;dy<5;dy++){const pull=Math.abs(2-dy);rect(x+1+pull,y+1+dy,5-2*pull,1,v.white);}}else rect(x+2,y+3,3,2,v.far);
      if(j===s.cursor){rect(x+1,y-5,5,1,v.white);rect(x+2,y-4,3,1,v.white);rect(x+3,y-3,1,2,v.white);}
   }
   center(L(s.phase===PetPhase.Aim?'stop':s.result===PetResult.Hit?'hit':'miss'),38,1,v.white);return;
 }
 if(s.phase===PetPhase.Approach){center(L('start'),24,1,v.white);return;}
 if(s.phase===PetPhase.Clash){
   const x=s.result===PetResult.Hit?32:89;
   for(const [dx,dy] of [[0,-9],[4,-4],[10,0],[4,5],[-3,5],[-8,0],[-3,-4]])rect(x+dx,38+dy,2,2,v.white);
   center(L(s.result===PetResult.Hit?'hit':'miss'),24,1,v.white);return;
 }
 if(s.phase===PetPhase.Meal){
   rect(43,51,11,2,v.line);rect(45,48,7,3,v.light);
   center(L('meal'),25,1,v.white);return;
 }
 if(s.phase===PetPhase.Rest){center(L(s.medicine?'med':s.frames?'worn':'rest'),25,1,v.white);return;}
 center(L(s.result===PetResult.Grew?'grow':s.result===PetResult.Fed?'meal':'win'),25,1,v.white);
}
