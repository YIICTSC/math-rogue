import {dragonOpen,cityOpen,forestOpen,mineOpen,snowOpen,starsOpen,travel,volcanoOpen,waterOpen,type Region,type Save} from './biology'

type Cell=Readonly<{x:number;y:number}>
export type OpenFieldRouteId='school-to-forest'|'forest-to-school'|'forest-to-water'|'water-to-forest'|'water-to-mine'|'mine-to-water'|'mine-to-city'|'city-to-mine'|'city-to-volcano'|'volcano-to-city'|'volcano-to-snow'|'snow-to-volcano'|'snow-to-stars'|'stars-to-snow'|'stars-to-dragon'|'dragon-to-stars'
export type OpenFieldRoute=Readonly<{
 id:OpenFieldRouteId;from:Region;to:Region;exit:Cell;arrival:Cell;ja:string;en:string
}>
const routes:readonly OpenFieldRoute[]=[
 {id:'school-to-forest',from:'school',to:'forest',exit:{x:14,y:5},arrival:{x:2,y:5},ja:'森へ続く道',en:'Path to Jade Forest'},
 {id:'forest-to-school',from:'forest',to:'school',exit:{x:1,y:5},arrival:{x:13,y:5},ja:'学園へ戻る道',en:'Path back to school'},
 {id:'forest-to-water',from:'forest',to:'water',exit:{x:14,y:5},arrival:{x:2,y:5},ja:'水鏡学園へ続く道',en:'Path to Mikagami'},
 {id:'water-to-forest',from:'water',to:'forest',exit:{x:1,y:5},arrival:{x:13,y:5},ja:'森へ戻る道',en:'Path back to Jade Forest'},
 {id:'water-to-mine',from:'water',to:'mine',exit:{x:14,y:5},arrival:{x:2,y:5},ja:'岩峰工科学園へ続く道',en:'Path to Iwamine'},
 {id:'mine-to-water',from:'mine',to:'water',exit:{x:1,y:5},arrival:{x:13,y:5},ja:'水鏡学園へ戻る道',en:'Path back to Mikagami'},
 {id:'mine-to-city',from:'mine',to:'city',exit:{x:14,y:5},arrival:{x:2,y:5},ja:'雷明科学学園へ続く道',en:'Path to Raimei'},
 {id:'city-to-mine',from:'city',to:'mine',exit:{x:1,y:5},arrival:{x:13,y:5},ja:'岩峰工科学園へ戻る道',en:'Path back to Iwamine'},
 {id:'city-to-volcano',from:'city',to:'volcano',exit:{x:14,y:5},arrival:{x:2,y:5},ja:'紅蓮学園へ続く道',en:'Path to Guren'},
 {id:'volcano-to-city',from:'volcano',to:'city',exit:{x:1,y:5},arrival:{x:13,y:5},ja:'雷明科学学園へ戻る道',en:'Path back to Raimei'},
 {id:'volcano-to-snow',from:'volcano',to:'snow',exit:{x:14,y:5},arrival:{x:2,y:5},ja:'白銀学園へ続く道',en:'Path to Shirogane'},
 {id:'snow-to-volcano',from:'snow',to:'volcano',exit:{x:1,y:5},arrival:{x:13,y:5},ja:'紅蓮学園へ戻る道',en:'Path back to Guren'},
 {id:'snow-to-stars',from:'snow',to:'stars',exit:{x:14,y:5},arrival:{x:2,y:5},ja:'星詠み魔法学園へ続く道',en:'Path to Hoshiyomi'},
 {id:'stars-to-snow',from:'stars',to:'snow',exit:{x:1,y:5},arrival:{x:13,y:5},ja:'白銀学園へ戻る道',en:'Path back to Shirogane'},
 {id:'stars-to-dragon',from:'stars',to:'dragon',exit:{x:14,y:5},arrival:{x:2,y:5},ja:'竜星総合学園へ続く道',en:'Path to Ryusei'},
 {id:'dragon-to-stars',from:'dragon',to:'stars',exit:{x:1,y:5},arrival:{x:13,y:5},ja:'星詠み魔法学園へ戻る道',en:'Path back to Hoshiyomi'},
]
export function openFieldRoutes(region:Region):readonly OpenFieldRoute[]{
 return routes.filter(r=>r.from===region)
}
export function fieldRouteOpen(s:Save,link:OpenFieldRoute):boolean{
 if(s.region!==link.from)return false
 if(link.to==='dragon')return dragonOpen(s)
 if(link.to==='stars')return starsOpen(s)
 if(link.to==='snow')return snowOpen(s)
 if(link.to==='volcano')return volcanoOpen(s)
 if(link.to==='city')return cityOpen(s)
 if(link.to==='mine')return mineOpen(s)
 if(link.from==='water'||link.to==='water')return waterOpen(s)
 return forestOpen(s)
}
export function openFieldRouteAt(s:Save,x:number,y:number):OpenFieldRoute|undefined{
 return openFieldRoutes(s.region).find(r=>r.exit.x===x&&r.exit.y===y&&fieldRouteOpen(s,r))
}

// Call on an accepted step; recheck exact current tile and story state.
// Arrival never coincides with the reciprocal exit so crossing cannot bounce.
export function followOpenFieldRoute(s:Save,id:OpenFieldRouteId):boolean{
 const route=openFieldRouteAt(s,s.x,s.y)
 if(!route||route.id!==id)return false
 travel(s,route.to)
 if(s.region!==route.to)return false
 s.x=route.arrival.x
 s.y=route.arrival.y
 return true
}

/** Display the tasks already enforced by the progression checks. Returning
 * through a route remains governed by the existing route and save rules. */
const boundaryTask:Partial<Record<OpenFieldRouteId,Readonly<{ja:string;en:string}>>>={
 'school-to-forest':{ja:'朝露の調査を報告し、若葉部長に勝つ',en:'Report the dew study and defeat the Wakaba captain'},
 'forest-to-water':{ja:'コモレッコとキノコモリを観察する',en:'Observe Glint and Spore'},
 'water-to-mine':{ja:'水鏡学園の課題を進め、水鏡部長に勝つ',en:'Complete Mikagami’s fieldwork and defeat its captain'},
 'mine-to-city':{ja:'岩峰工科学園の課題を進め、岩峰部長に勝つ',en:'Complete Iwamine’s fieldwork and defeat its captain'},
 'city-to-volcano':{ja:'雷明科学学園の課題を進め、雷明部長に勝つ',en:'Complete Raimei’s fieldwork and defeat its captain'},
 'volcano-to-snow':{ja:'紅蓮学園の課題を進め、紅蓮部長に勝つ',en:'Complete Guren’s fieldwork and defeat its captain'},
 'snow-to-stars':{ja:'白銀学園の課題を進め、白銀部長に勝つ',en:'Complete Shirogane’s fieldwork and defeat its captain'},
 'stars-to-dragon':{ja:'星詠み魔法学園の課題を進め、星詠み部長に勝つ',en:'Complete Hoshiyomi’s fieldwork and defeat its captain'},
}
export type FieldBoundary=Readonly<{route:OpenFieldRoute;locked:boolean;task:Readonly<{ja:string;en:string}>}>
export function fieldBoundary(s:Save):FieldBoundary|undefined{
 if(s.forestArea||s.volcanoArea)return undefined
 for(const route of openFieldRoutes(s.region)){
  const task=boundaryTask[route.id]
  if(task)return {route,locked:!fieldRouteOpen(s,route),task}
 }
 return undefined
}
export function fieldBoundaryBlocks(s:Save,x:number,y:number){
 const gate=fieldBoundary(s)
 return !!gate?.locked&&gate.route.exit.x===x&&gate.route.exit.y===y
}
