// Geometry checks against the real React RegionExpedition view, including
// the full app shell in the guided journey tests.
import assert from 'node:assert/strict';

export async function assertFrontierRegionLayout(page) {
 const layout=await page.locator('.sa-region-view').evaluate(root=>{
  const rect=el=>{const {left,right,top,bottom,width,height}=el.getBoundingClientRect();return {left,right,top,bottom,width,height};};
  const stage=root.querySelector('.sa-region-board'),pad=root.querySelector('.sa-region-directions .sa-field-pad'),ret=root.querySelector('[data-region-return]');
  if(!stage||!pad||!ret)return null;
  return {root:rect(root),stage:rect(stage),pad:rect(pad),ret:rect(ret),count:pad.querySelectorAll('button').length,viewport:{width:innerWidth,height:innerHeight}};
 });
 assert.ok(layout,'full-width regional field and independent lower controls');
 const {root,stage,pad,ret,count,viewport}=layout;
 assert.equal(count,4,'four directions');
 assert.ok(stage.width>=root.width-18&&stage.height>=36,'field fills the available width and has real vertical space');
 assert.ok(pad.left>=root.left-1&&pad.left<=root.left+12&&pad.bottom>=root.bottom-17,'directional pad anchored at lower-left');
 assert.ok(ret.right<=root.right+1&&ret.right>=root.right-12&&ret.bottom>=root.bottom-17,'return anchored at lower-right');
 assert.ok(pad.right<=ret.left+1&&ret.right<=viewport.width+1&&ret.bottom<=viewport.height+1,'controls do not overlap or overflow');
}
