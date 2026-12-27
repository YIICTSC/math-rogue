import assert from 'node:assert/strict';
import { join } from 'node:path';

const stripSelector = '.asr-title-strip';
const trackSelector = '.asr-title-strip-track';

// Read the browser's real layout/animation. This intentionally tests positions,
// not just non-"none" animationName: the former stepped portrait reel did not
// move at all between individual page jumps.
const state = page => page.locator('.asr-rush-home').evaluate(home => {
  const rect = e => {
    const { x, y, width, height } = e.getBoundingClientRect();
    return [x, y, width, height];
  };
  const strips = [...home.querySelectorAll('.asr-title-strip')].map(strip => {
    const track = strip.querySelector('.asr-title-strip-track');
    const style = getComputedStyle(track);
    const viewport = strip.getBoundingClientRect();
    const reel = track.getBoundingClientRect();
    const cards = [...track.querySelectorAll('figure')].map(card => {
      const { left, right, width, height } = card.getBoundingClientRect();
      const image = card.querySelector('img');
      const label = card.querySelector('figcaption');
      return {
        id: card.dataset.rushTitleShot,
        left: left - viewport.left, right: right - viewport.left, width, height,
        image: rect(image), captionHeight: label.getBoundingClientRect().height,
        ready: image.complete && image.naturalWidth > 0,
        src: image.getAttribute('src'),
      };
    });
    return {
      position: reel.left - viewport.left, width: viewport.width,
      reelWidth: reel.width, direction: style.animationDirection,
      timing: style.animationTimingFunction, name: style.animationName,
      duration: parseFloat(style.animationDuration) * 1000, cards,
      box: rect(strip),
    };
  });
  const stable = [...home.querySelectorAll('.asr-title-strip,.asr-rush-illustration,.asr-rush-sidebar,.asr-rush-menu button,.asr-rush-credit')].map(rect);
  const root = home.closest('.asr-root');
  return { strips, stable, horizontalOverflow: Math.max(document.documentElement.scrollWidth - innerWidth, root.scrollWidth - root.clientWidth), scroll: root.scrollTop };
});
const ids = s => s.strips.flatMap(r => r.cards.map(c => c.id));
const nearly = (actual, expected, message) => assert(Math.abs(actual - expected) < 2, message + ': ' + actual + ' versus ' + expected);
function assertStable(a,b) {
  assert.equal(a.stable.length,b.stable.length);
  a.stable.forEach((box,i)=>box.forEach((n,k)=>nearly(n,b.stable[i][k],'title layout must not move as reel slides')));
  nearly(a.scroll,b.scroll,'title scroll stays steady');
}
async function atTime(page,time) {
  await page.locator(trackSelector).evaluateAll((tracks,time) => {
    for (const track of tracks) {
      const animation = track.getAnimations()[0];
      if (!animation) throw Error('No actual reel animation');
      animation.pause();
      animation.currentTime = time;
    }
  },time);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  return state(page);
}
async function visibleImagesDecode(page) {
  const result = await page.locator(stripSelector).evaluateAll(async rows => Promise.all(rows.map(async strip => {
    const box = strip.getBoundingClientRect();
    const visible = [...strip.querySelectorAll('img')].filter(img => {
      const r = img.getBoundingClientRect();
      return r.left < box.right-2 && r.right > box.left+2 && r.top < innerHeight-2 && r.bottom > 2;
    });
    // The browser still lazily loads the real slices as they enter the strip.
    for (const img of visible) img.loading='eager';
    await Promise.all(visible.map(img=>img.decode()));
    return visible.map(img => [img.naturalWidth, img.naturalHeight]);
  })));
  assert(result.flat().length>=2,'at least one strip is visibly in the viewport');
  for (const row of result) assert(row.every(([w,h])=>w===2*h && w>0),'visible images are actual decoded 2:1 gameplay shots');
}
function assertCovers(s) {
  for (const r of s.strips) {
    assert(r.reelWidth>r.width, 'reel extends beyond the clipped window');
    assert(r.cards[0].left<=2 && r.cards.at(-1).right>=r.width-10,'no empty strip at either end or during sliding');
    assert(r.cards.every(c => /\/gameplay-thumbs\/[^/]+\.webp$/.test(c.src)), 'only existing gameplay thumbs');
    assert(r.cards.every(c=>Math.abs(c.image[2]-2*c.image[3])<2.5),'every displayed frame is 2:1');
  }
  assert(s.horizontalOverflow<=1,'decorative reel cannot create horizontal page overflow');
}
async function verifyButtons(page) {
  const menu = page.locator('.asr-rush-menu button');
  assert.equal(await menu.count(),3);
  for (const button of await menu.all()) {
    await button.scrollIntoViewIfNeeded();
    const info = await button.evaluate(e => {
      const r = e.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      const root = e.closest('.asr-root');
      const styles = getComputedStyle(root);
      return {
        w:r.width,h:r.height,x:r.x,y:r.y,right:r.right,bottom:r.bottom,
        hit: e.contains(hit),
        scrollW:e.scrollWidth,clientW:e.clientWidth,scrollH:e.scrollHeight,clientH:e.clientHeight,
        safeL:parseFloat(styles.paddingLeft),safeR:parseFloat(styles.paddingRight),
      };
    });
    assert(info.w>=44&&info.h>=44&&info.hit,'each existing menu control is reachable at touch size');
    assert(info.scrollW<=info.clientW+1&&info.scrollH<=info.clientH+1,'menu label cannot clip');
    assert(info.x>=info.safeL-1 && info.right<=await page.evaluate(()=>innerWidth)-info.safeR+1,'controls stay between safe side gutters');
    assert(info.y>=-1 && info.bottom<=await page.evaluate(()=>innerHeight)+1,'controls can scroll fully into viewport');
  }
}
export async function verifyRushTitleReel(page,{width,height,output,label,full=false}) {
  const home=page.locator('.asr-rush-home');
  await home.waitFor();
  const portrait=width<height;
  if (full&&width<961) {
    // Exercise the same fallback insets Native WKWebView uses. This is scoped to
    // a test context, not a change to the device's actual safe-area settings.
    await home.evaluate((el,portrait)=>{
      const root=el.closest('.asr-root');
      for (const [side,value] of Object.entries(portrait?{top:47,right:0,bottom:34,left:0}:{top:0,right:21,bottom:21,left:47}))root.style.setProperty('--asr-safe-'+side,value+'px');
    },portrait);
  }
  await page.locator('.asr-rush-illustration img').evaluate(img=>img.decode());
  const before=await state(page), drawn=ids(before);
  assert.equal(drawn.length,32);
  assert.equal(new Set(drawn).size,32);
  assert.deepEqual(before.strips.map(s=>[s.direction,s.timing,s.name,s.duration]),[['alternate','linear','asr-title-reel',36000],['alternate-reverse','linear','asr-title-reel',36000]]);
  assertCovers(before);
  if (portrait) {
    for (const r of before.strips) {
      nearly(r.cards[0].width*4+15,r.width,'four portrait cards fill each strip');
      assert(r.cards.every(c=>Math.abs(c.captionHeight-r.cards[0].captionHeight)<1),'fixed caption heights');
    }
  }
  // Sample genuinely different positions inside a second, not only at page
  // boundaries. Then prove the turnarounds and full repeat remain covered.
  const a=await atTime(page,0),b=await atTime(page,900),c=await atTime(page,1800);
  for(const sample of [a,b,c]){assertCovers(sample);assertStable(a,sample);assert.deepEqual(ids(sample),drawn);}
  assert(a.strips[0].position>b.strips[0].position+2&&b.strips[0].position>c.strips[0].position+2,'top strip continuously slides left');
  assert(a.strips[1].position<b.strips[1].position-2&&b.strips[1].position<c.strips[1].position-2,'bottom strip continuously slides right');
  await visibleImagesDecode(page);
  if (output) await page.screenshot({ path:join(output,label+'-slide.png') });
  if(full) {
    for (const time of [18000,36000,54000,72000]) {
      const s=await atTime(page,time); assertCovers(s);assertStable(a,s);
      const direction=time===36000?1:time===72000?0:.5;
      for(let idx=0;idx<2;idx++){
        const r=s.strips[idx],expected=-(r.reelWidth-r.width)*(idx===0?direction:1-direction);
        nearly(r.position,expected,'alternate endpoints preserve a fully occupied viewport');
      }
    }
    await page.locator(trackSelector).evaluateAll(tracks=>tracks.forEach(t=>{const a=t.getAnimations()[0];a.currentTime=6000;a.play();}));
    const running=await state(page);
    await page.waitForTimeout(350);
    const moved=await state(page);
    assert(running.strips[0].position>moved.strips[0].position+1&&running.strips[1].position<moved.strips[1].position-1,'natural browser clock advances both reels smoothly');
    assertStable(running,moved);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  const still=await state(page);
  assert(still.strips.every(r=>r.name==='none'),'reduced motion disables the animation');
  await page.waitForTimeout(100);
  const still2=await state(page);
  for(let i=0;i<2;i++)nearly(still.strips[i].position,still2.strips[i].position,'reduced motion keeps a stable reel');
  assert.deepEqual(ids(still2),drawn);
  await page.emulateMedia({reducedMotion:'no-preference'});
  if(full && width<961) {
    await page.setViewportSize({width:height,height:width});
    await home.evaluate((el,portrait)=>{
      const root=el.closest('.asr-root');
      for(const [side,value] of Object.entries(portrait?{top:47,right:0,bottom:34,left:0}:{top:0,right:21,bottom:21,left:47}))root.style.setProperty('--asr-safe-'+side,value+'px');
    },!portrait);
    const rotated=await atTime(page,4500);
    assertCovers(rotated);assert.deepEqual(ids(rotated),drawn,'orientation keeps the randomized deck');
    await page.locator('.asr-rush-illustration img').evaluate(img=>img.decode());
    assert.match(await page.locator('.asr-rush-illustration img').evaluate(img=>img.currentSrc),new RegExp('arduboy-title-'+(portrait?'landscape':'portrait')+'\\.webp$'));
    await visibleImagesDecode(page);
    await verifyButtons(page);
    if(output)await page.screenshot({path:join(output,label+'-rotated.png')});
    await page.setViewportSize({width,height});
    await home.evaluate((el,portrait)=>{
      const root=el.closest('.asr-root');
      for(const [side,value] of Object.entries(portrait?{top:47,right:0,bottom:34,left:0}:{top:0,right:21,bottom:21,left:47}))root.style.setProperty('--asr-safe-'+side,value+'px');
    },portrait);
    const restored=await atTime(page,5000);
    assertCovers(restored);assert.deepEqual(ids(restored),drawn);
  }
  await verifyButtons(page);
  if(full&&portrait){
    const end=page.locator('.asr-rush-scroll-end');
    await end.scrollIntoViewIfNeeded();
    assert(await home.evaluate(el=>{
      const root=el.closest('.asr-root'),last=el.querySelectorAll('.asr-title-strip')[1].getBoundingClientRect();
      return last.bottom<=innerHeight-34+1 && root.scrollLeft===0;
    }),'home indicator does not obscure the bottom animated strip');
    await visibleImagesDecode(page);
    if(output)await page.screenshot({path:join(output,label+'-safe-bottom.png')});
    await home.evaluate(el=>{el.closest('.asr-root').scrollTop=0});
  }
  await page.locator(trackSelector).evaluateAll(tracks=>tracks.forEach(t=>t.getAnimations()[0]?.play()));
  return drawn.join('|');
}
