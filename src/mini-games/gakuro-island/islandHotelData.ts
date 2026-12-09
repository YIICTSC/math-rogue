import {readHotelTasting,type HotelTastingLedger} from './islandHotelCafeTastingData';
import type {HotelParkLedger} from './islandHotelParkTour';
import {hotelCareRating,readHotelCare,type HotelCare} from './islandHotelCare';
export const HOTEL_THEMES={
 sea:{label:['波音の客室','Seaside room','なみおとの へや'],icon:'◈',color:'#21989a'},
 wood:{label:['木もれ日の客室','Woodland room','こもれびの へや'],icon:'♣',color:'#60834a'},
 star:{label:['星空の客室','Starlight room','ほしぞらの へや'],icon:'✦',color:'#7966a4'},
} as const;
export type HotelTheme=keyof typeof HOTEL_THEMES;
export const HOTEL_THEME_IDS=Object.keys(HOTEL_THEMES) as HotelTheme[];
export const HOTEL_STAFF={
 guide:{label:['観光係・なぎさ','Nagisa · tour guide','なぎさ・あんない'],icon:'⚑'},
 porter:{label:['サービス係・みお','Mio · guest services','みお・サービス'],icon:'✿'},
} as const;
export type HotelStaff=keyof typeof HOTEL_STAFF;
export const HOTEL_STAFF_IDS=Object.keys(HOTEL_STAFF) as HotelStaff[];
export const HOTEL_GUESTS=[
 {name:['ソラ','Sora','ソラ'],theme:'sea',staff:'guide',clue:['波の音を聞いて、展望テラスを巡りたいな。','I’d love to hear the waves and tour the terrace.','なみのおとを きいて、テラスを めぐりたいな。']},
 {name:['カエデ','Kaede','カエデ'],theme:'wood',staff:'porter',clue:['木の香りのする部屋で、ゆっくり休みたいな。','I’d like a wooden room and time to rest.','きの かおりがする へやで、ゆっくり やすみたいな。']},
 {name:['ヒカル','Hikaru','ヒカル'],theme:'star',staff:'guide',clue:['部屋から星を眺めて、島を散歩したいな。','I’d like to stargaze from my room and explore.','へやから ほしを ながめて、しまを さんぽしたいな。']},
] as const;
export const HOTEL_GOODS={
 charm:{label:['海のチャーム','Ocean charm','うみの チャーム'],reward:86},
 tomisatoWatermelon:{label:['富里すいか','Tomisato watermelon','とみさと すいか'],reward:70},
 shell:{label:['貝がら','Seashell','かいがら'],reward:34},
} as const;
export type HotelGoods=keyof typeof HOTEL_GOODS;
export const HOTEL_GOODS_IDS=Object.keys(HOTEL_GOODS) as HotelGoods[];
export const HOTEL_UPGRADE={coins:130,wood:4,stone:3,minStays:2,minStars:4} as const;

export type HotelStay=Readonly<{guest:number;room:number;stars:number;reward:number}>;
export type IslandHotel=Readonly<{
 version:1; day:number; rooms:readonly HotelTheme[]; staff:HotelStaff; stays:readonly HotelStay[];
 guests:number; stars:number; shipments:number; shipped:boolean; care?:HotelCare; park?:HotelParkLedger; tasting?:HotelTastingLedger;
}>;
export function emptyIslandHotel(day:number):IslandHotel {
 return {version:1,day,rooms:['sea'],staff:'guide',stays:[],guests:0,stars:0,shipments:0,shipped:false};
}
export const islandHotelRating=(h:IslandHotel)=>hotelCareRating(h.stars+(h.park?.bonus??0)+(h.tasting?.bonus??0),h.guests,h.care);
export const hotelStayReward=(stars:number)=>18+stars*9;
export function readIslandHotel(raw:unknown):IslandHotel|undefined {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const d=raw as IslandHotel,care=readHotelCare(d.care),park=d.park,tasting=readHotelTasting(d.tasting);
 if(Object.keys(raw).length!==9+Number(!!care)+Number(!!park)+Number(!!tasting)||d.care!==undefined&&!care||d.tasting!==undefined&&!tasting)return;
 if(park&&(typeof park!=='object'||Array.isArray(park)||Object.keys(park).length!==5+Number(park.lastBonus!==undefined)||
   park.version!==1||!Number.isSafeInteger(park.day)||park.day<1||park.day>d.day||
   (park.guest!==0&&park.guest!==1&&park.guest!==2)||!Number.isSafeInteger(park.visits)||park.visits<1||park.visits>park.day||
   !Number.isSafeInteger(park.bonus)||park.bonus<0||park.bonus>park.visits||park.lastBonus!==undefined&&(park.lastBonus!==0&&park.lastBonus!==1||park.lastBonus>park.bonus||park.bonus-park.lastBonus>park.visits-1)||!care||park.visits>care.visits))return;
 const range=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
 if(d.version!==1||!range(d.day,1,1e7)||!Array.isArray(d.rooms)||d.rooms.length<1||d.rooms.length>2||
   !d.rooms.every(room=>HOTEL_THEME_IDS.includes(room))||!HOTEL_STAFF_IDS.includes(d.staff)||
   !range(d.guests,0,d.day*2)||!range(d.stars,d.guests*2,d.guests*5)||
   !range(d.shipments,0,Math.min(d.day,d.guests))||typeof d.shipped!=='boolean'||
   !Array.isArray(d.stays)||d.stays.length>Math.min(d.rooms.length,d.guests)||d.shipped&&(!d.stays.length||!d.shipments)||
   care&&(care.day>d.day||care.visits>d.guests||care.bonus+(park?.bonus??0)+(tasting?.bonus??0)>d.guests*5-d.stars))return;
 const guests=new Set<number>(),rooms=new Set<number>();let total=0;
 for(const stay of d.stays){
  if(!stay||typeof stay!=='object'||Array.isArray(stay)||Object.keys(stay).length!==4||
   !range(stay.guest,0,HOTEL_GUESTS.length-1)||!range(stay.room,0,d.rooms.length-1)||
   !range(stay.stars,2,5)||stay.reward!==hotelStayReward(stay.stars)||guests.has(stay.guest)||rooms.has(stay.room))return;
  guests.add(stay.guest);rooms.add(stay.room);total+=stay.stars;
 }
 if(care?.day===d.day&&care.guests.some(v=>!guests.has(v.guest)||v.bonus>0&&d.stays.some(b=>b.guest===v.guest&&b.stars>=5)))return;
 if(park?.day===d.day&&(care?.day!==d.day||!care.guests.some(c=>c.guest===park.guest&&c.state==='completed')||!guests.has(park.guest)))return;
 if(tasting&&(tasting.day>d.day||tasting.visits>d.guests||(tasting.day===d.day&&!guests.has(tasting.guest))))return;
 if(d.stars+(care?.bonus??0)+(park?.bonus??0)+(tasting?.bonus??0)>d.guests*5)return;
 if(d.stays.some(stay=>{
  const c=care?.day===d.day?care.guests.find(g=>g.guest===stay.guest)?.bonus??0:0;
  const p=park?.day===d.day&&park.guest===stay.guest?park.lastBonus??0:0;
  const t=tasting?.day===d.day&&tasting.guest===stay.guest?tasting.lastBonus:0;
  return stay.stars+c+p+t>5;
 }))return;
 const previousGuests=d.guests-d.stays.length;
 if(!range(d.stars-total,previousGuests*2,previousGuests*5))return;
 return {version:1,day:d.day,rooms:[...d.rooms],staff:d.staff,stays:d.stays.map(({guest,room,stars,reward})=>({guest,room,stars,reward})),guests:d.guests,stars:d.stars,shipments:d.shipments,shipped:d.shipped,...(care?{care}:{}),...(park?{park:{version:1,day:park.day,guest:park.guest,visits:park.visits,bonus:park.bonus,...(park.lastBonus!==undefined?{lastBonus:park.lastBonus}:{})}}:{}),...(tasting?{tasting}:{})};
}
export const sameIslandHotel=(a:IslandHotel|undefined,b:IslandHotel|undefined)=>a===b||JSON.stringify(a)===JSON.stringify(b);
