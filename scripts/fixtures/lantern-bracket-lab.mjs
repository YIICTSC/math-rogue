export const rooms=[
  {
    "name": "じゅんびしつ",
    "en": "Atrium",
    "cap": 1,
    "c": [
      1,
      2
    ],
    "rows": [
      "#.....#",
      ".......",
      "..*L...",
      ".......",
      ".Lg....",
      "#.....#"
    ]
  },
  {
    "name": "ほしのまど",
    "en": "Star Window",
    "cap": 1,
    "c": [
      3,
      3
    ],
    "rows": [
      ".......",
      ".....L.",
      "....*..",
      "....*L.",
      "...g...",
      "...L..."
    ]
  },
  {
    "name": "ひるのろうか",
    "en": "Day Corridor",
    "cap": 2,
    "c": [
      1,
      2
    ],
    "rows": [
      "#...#..",
      "..L....",
      "..*L...",
      ".......",
      "..g*L..",
      "#...#.."
    ]
  },
  {
    "name": "あめのまど",
    "en": "Rain Window",
    "cap": 2,
    "c": [
      2,
      2
    ],
    "rows": [
      ".L.*L..",
      ".L.g.L.",
      "...*...",
      "g#.....",
      "...g...",
      "..##.L."
    ]
  },
  {
    "name": "えほんのへや",
    "en": "Reading Room",
    "cap": 2,
    "c": [
      1,
      3
    ],
    "rows": [
      ".......",
      "..L.*L.",
      "...*...",
      "..gL...",
      "...*...",
      "....L.."
    ]
  },
  {
    "name": "ゆきのとびら",
    "en": "Frost Door",
    "cap": 2,
    "c": [
      2,
      3
    ],
    "rows": [
      ".gg..gg",
      ".#....#",
      "....L#L",
      "*g...g#",
      ".**g...",
      "..#LL.g"
    ]
  },
  {
    "name": "つきのかべ",
    "en": "Moon Alcove",
    "cap": 2,
    "c": [
      2,
      3
    ],
    "rows": [
      ".g..g..",
      ".g.g...",
      "..L..#.",
      ".L.gg.g",
      ".*...L.",
      "g.**..g"
    ]
  },
  {
    "name": "あさのてんじ",
    "en": "Dawn Gallery",
    "cap": 3,
    "c": [
      1,
      3
    ],
    "rows": [
      "..L.L..",
      "..*.*..",
      "..*.*..",
      "..gL...",
      ".....*.",
      "....L.."
    ]
  },
  {
    "name": "おためし",
    "en": "Trial",
    "cap": 2,
    "c": [
      1,
      2
    ],
    "rows": [
      "#Lgg..#",
      ".......",
      "..*L...",
      ".......",
      "..*L...",
      "#.....#"
    ]
  }
];

export function seed(s){return [...s.rows.join('')].map(c=>c==='#'?3:c==='L'?2:c==='.'?0:1)}
export function reach(b,i){
 if (b[i]!==0)return [];
 const a=[];
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
  const line=[];let x=i%7+dx,y=Math.floor(i/7)+dy;
  while(x>=0&&x<7&&y>=0&&y<6){
   const j=x+7*y;
   if(b[j]===2){if(line.length)a.push(...line);break}
   if(b[j]!==1)break;
   line.push(j);x+=dx;y+=dy;
  }
 }
 return a;
}
export function solve(s){
 const b=seed(s),gs=[...s.rows.join('')].flatMap((c,i)=>c==='*'?[i]:[]),stats={wins:[],dead:[]};
 const go=(a,t)=>{
  if(gs.every(i=>a[i]===2)){stats.wins.push(t);return}
  if(t.length===s.cap){stats.dead.push(t);return}
  a.forEach((c,i)=>{const capt=reach(a,i);if(!capt.length)return;const d=[...a];[i,...capt].forEach(j=>d[j]=2);go(d,[...t,i]);})
 };
 go(b,[]);return stats;
}
