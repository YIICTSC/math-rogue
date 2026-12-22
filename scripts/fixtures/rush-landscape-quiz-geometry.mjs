import assert from 'node:assert/strict';
export const optionSelector='button[data-gamepad-zone="challenge-options"]';
export const sizedCases=[
 {name:'wide-landscape',w:1536,h:710,safe:[0,0,0,0]},
 {name:'phone-landscape-844',w:844,h:390,safe:[0,0,21,47]},
 {name:'phone-landscape-932',w:932,h:430,safe:[0,59,21,0]},
 {name:'small-landscape',w:568,h:320,safe:[0,0,12,30]},
 {name:'phone-portrait',w:390,h:844,safe:[54,0,34,0]},
];
export async function useQuizViewport(page,{w,h,safe},native){
 await page.setViewportSize({width:w,height:h});
 await page.evaluate(({safe,native})=>{
  document.documentElement.classList.toggle('app-platform-ios',native);
  for(const [i,n] of safe.entries()){
   const edge=['top','right','bottom','left'][i];
   document.documentElement.style.setProperty('--asr-safe-'+edge,n+'px');
   if(native)document.documentElement.style.setProperty('--ios-ui-safe-'+edge,n+'px');
   else document.documentElement.style.removeProperty('--ios-ui-safe-'+edge);
  }
 },{safe,native});
}
export async function measureQuiz(page,scope='[data-asr-quiz]'){
 return page.locator(scope+' > [data-gamepad-question-screen]').evaluate(el=>{
  const box=node=>{const r=node?.getBoundingClientRect();return r?{x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom}:null;};
  const visible=node=>!!node.getClientRects().length;
  const tap=(n,r)=>r&&r.w&&r.h&&n.contains(document.elementFromPoint(r.x+r.w/2,r.y+r.h/2));
  const layout=el.querySelector(':scope > :is(.basic-challenge-layout,.general-challenge-layout)');
  const question=layout?.querySelector(':scope > :is(.basic-challenge-question,.general-challenge-question)');
  const controls=layout?.querySelector(':scope > :is(.basic-challenge-options,.general-challenge-options,.basic-challenge-input,.general-challenge-input,.kanji-handwriting-input)');
  const banner=el.querySelector(':scope > .reward-hint-banner');
  const answers=[...layout.querySelectorAll('button[data-gamepad-zone="challenge-options"]')].filter(visible).map(b=>({...box(b),hit:!!tap(b,box(b)),text:b.innerText.trim()}));
  const formTargets=[...controls.querySelectorAll('input:not([type=hidden]),textarea,button[type=submit],canvas')].filter(visible).map(b=>({...box(b),tag:b.tagName,hit:!!tap(b,box(b))}));
  const help=el.querySelector(':scope > .unit-board-open-button');
  const prompt=question.querySelector('h3'),glyph=prompt?.querySelector('span')||prompt;
  const textBounds=prompt&&document.createRange();if(textBounds)textBounds.selectNodeContents(prompt);
  const promptMeasure=prompt?{font:parseFloat(getComputedStyle(prompt).fontSize),long:prompt.classList.contains('kanji-question-6-plus'),lines:Array.from(textBounds.getClientRects()).map(x=>({y:x.y,x:x.x,r:x.right,b:x.bottom}))}:null;
  const bannerBox=box(banner),layoutBox=box(layout),questionBox=box(question);
  const intersects=(a,b)=>a&&b&&Math.max(a.x,b.x)<Math.min(a.r,b.r)-1&&Math.max(a.y,b.y)<Math.min(a.b,b.b)-1;
  return {title:question.innerText.trim(),promptMeasure,type:el.getAttribute('data-gamepad-initial-scope'),height:innerHeight,width:innerWidth,screen:box(el),banner:bannerBox,layout:layoutBox,question:questionBox,controls:box(controls),help:box(help),overlay:answers.some(r=>intersects(bannerBox,r)),optionCount:answers.length,answers,formTargets,
   layoutClass:layout.className,bannerPosition:getComputedStyle(banner).position,
   stack:String(getComputedStyle(layout).gridTemplateColumns),contentH:el.scrollHeight,scrollY:el.scrollTop};
 });
}
export function checkRushLayout(r,v,{mode='CHOICE',center=true}={}){
 const [top,right,bottom,left]=v.safe;
 const within=box=>box&&box.x>=left-1&&box.r<=v.w-right+1&&box.y>=top-1&&box.b<=v.h-bottom+1;
 assert.equal(r.width,v.w);assert.equal(r.height,v.h);
 assert(within(r.banner),'banner inside safe viewport '+JSON.stringify(r));
 if(mode==='CHOICE'){
  assert.equal(r.optionCount,4);
  const minimum=v.w>v.h?43.99:32; // Existing portrait choices can be naturally smaller; this fix does not restyle them.
  assert(r.answers.every(b=>within(b)&&b.h>=minimum&&b.hit),'all four answers visible and hittable '+JSON.stringify(r));
  assert(!r.overlay,'banner does not cover an answer');
 }else{
  assert(r.formTargets.length,'real type-in or writing control present');
  assert(r.formTargets.every(b=>within(b)&&b.hit),'entry controls reachable '+JSON.stringify(r));
 }
 if(r.help)assert(within(r.help)&&r.help.w>=43.99&&r.help.h>=43.99,'44px help under cutout');
 if(v.w>v.h&&center){
  assert.equal(r.bannerPosition,'relative','banner participates in layout');
  assert(r.banner.b+3<=r.layout.y,'banner stays above both columns');
  assert(r.question.r+4<=r.controls.x,'match standard quiz: prompt on left, answers on right');
  if(r.promptMeasure?.long){
   const p=r.promptMeasure;assert(p.font>=16&&p.lines.every(l=>l.x>=r.question.x-1&&l.r<=r.question.r+1),'long Kanji prompt remains legible and contained '+JSON.stringify(p));
  }
  const excess=Math.abs((r.banner.y+r.layout.b)/2-(v.h+top-bottom)/2);
  assert(excess<18,'lesson group centered in usable height: '+excess+' '+JSON.stringify(r));
 }
}
