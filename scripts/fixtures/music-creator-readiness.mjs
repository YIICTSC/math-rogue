import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

// Cold Vite/browser startup is distinct from the normal interaction budget.
// A full load event includes unrelated launcher artwork; the test contract is
// the actual mounted card, then the actual studio after the caller's click/tap.
export const MUSIC_FIXTURE_START_TIMEOUT=90000;
const navigation={waitUntil:'domcontentloaded',timeout:MUSIC_FIXTURE_START_TIMEOUT};
export function musicFixtureCache(name){
  const dir=mkdtempSync(join(tmpdir(),'music-fixture-'+name+'-'));
  process.once('exit',()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}
async function waitForVisible(page,selector,label,timeout=MUSIC_FIXTURE_START_TIMEOUT){
  const locator=page.locator(selector);
  try{await locator.waitFor({state:'visible',timeout});}
  catch(error){
    console.error('Music fixture readiness failed: '+label+' at '+page.url());
    throw error;
  }
}
export const waitForMusicFixture=(page,timeout)=>waitForVisible(page,'[data-mini-game-id="MUSIC_CREATOR"]','real launcher',timeout);
export const waitForMusicStudio=(page,timeout)=>waitForVisible(page,'.music-studio','real studio',timeout);
export async function goMusicFixture(page,url){
  await page.goto(url,navigation);
  await waitForMusicFixture(page);
}
export async function reloadMusicFixture(page){
  await page.reload(navigation);
  await waitForMusicFixture(page);
}
