import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [out, baseline = 'public/arcade'] = process.argv.slice(2);
if (!out) throw new Error('Usage: node scripts/test-rush-untimed-legacy-native.mjs <rebuilt-flat-directory> [pre-change arcade directory]');
async function load(path) {
  const { instance } = await WebAssembly.instantiate(await readFile(path));
  return instance.exports;
}
const cases = [
  { id:'ardu-racer', start:'ar_start', step:'ar_step', get:'ar_get', fields:23 },
  { id:'reverse-mermaid-hockey', start:'rh_start', step:'rh_step', get:'rh_get', fields:20 },
  { id:'stellar-impact', start:'st_start', step:'st_tick', get:'st_get', fields:24 },
  { id:'poop-panic-puddle-park', start:'cp_begin', step:'cp_tick', get:'cp_get', fields:24 },
];
function start(c, w, mode) { w[c.start](0, mode, 3); }
function step(c, w, mask) { w[c.step](mask, 30); }
for (const c of cases) {
  const shipped = await load(join(baseline,c.id,'core.wasm'));
  const rebuilt = await load(join(out,c.id+'.wasm'));
  assert.deepEqual(Object.keys(rebuilt).sort(),Object.keys(shipped).sort(),c.id+' ABI');
  for (const mode of [0,1]) {
    for (const tape of [i=>0,i=>[0,1,2,4,8,16,32,6,24,40][Math.floor(i/11)%10]]) {
      start(c, shipped, mode); start(c, rebuilt, mode);
      for (let i=0;i<4100;++i) {
        step(c,shipped,tape(i)); step(c,rebuilt,tape(i));
        for(let j=0;j<c.fields;++j) assert.equal(rebuilt[c.get](j),shipped[c.get](j),c.id+' default mode '+mode+' frame '+i+' field '+j);
      }
    }
  }
  start(c,rebuilt,2);
  switch(c.id) {
    case 'ardu-racer': {
      for(let n=0;n<4200;++n)step(c,rebuilt,0);
      assert.equal(rebuilt.ar_get(5),120000);
      assert.equal(rebuilt.ar_get(7),0,'Untimed Rally remains in drive after native deadline');
      break;
    }
    case 'stellar-impact': {
      for(let n=0;n<900;++n)step(c,rebuilt,0);
      assert.equal(rebuilt.st_get(3),900);
      assert.equal(rebuilt.st_get(2),0);
      assert.ok(rebuilt.st_get(7)>0);
      break;
    }
    case 'reverse-mermaid-hockey': {
      // Deliberately keep the puck in play; a goal by the rival may still end the trial.
      let stayed=false, rivalLoss=false;
      for(let offset=-10;offset<=10;++offset) {
        start(c,rebuilt,2);
        for(let n=0;n<490;++n) {
          const dy=rebuilt.rh_get(5)+3+offset-12-rebuilt.rh_get(9);
          const keys=(n===0?32:0)|2|(dy>=2?8:dy<=-2?4:0);
          step(c,rebuilt,keys);
          if(rebuilt.rh_get(2)>=3) break;
        }
        stayed ||= rebuilt.rh_get(3)>450&&rebuilt.rh_get(2)===1;
        rivalLoss ||= rebuilt.rh_get(2)===4&&rebuilt.rh_get(12)===1;
      }
      start(c,rebuilt,2);
      for(let n=0;n<600&&rebuilt.rh_get(2)<3;++n) step(c,rebuilt,4);
      rivalLoss ||= rebuilt.rh_get(2)===4&&rebuilt.rh_get(12)===1;
      assert.ok(stayed,'Puck was kept alive past old ceiling');
      assert.ok(rivalLoss,'Opponent goal still triggers loss');
      break;
    }
    case 'poop-panic-puddle-park': {
      const follow = (maxClean, toTick) => {
        while(rebuilt.cp_get(0)===0&&rebuilt.cp_get(3)<toTick) {
          let mask=0;
          if(rebuilt.cp_get(9)<maxClean) {
            const n=rebuilt.cp_get(7);
            for(let j=0;j<n;++j) if(rebuilt.cp_item(j,3)===1) {
              const dx=rebuilt.cp_item(j,0)-rebuilt.cp_get(1),dy=rebuilt.cp_item(j,1)-rebuilt.cp_get(2);
              mask=(dx<0?1:dx>0?2:0)|(dy<0?4:dy>0?8:0);
              break;
            }
          }
          step(c,rebuilt,mask);
        }
      };
      follow(4,620);
      assert.equal(rebuilt.cp_get(3),620);
      assert.equal(rebuilt.cp_get(0),0);
      assert.equal(rebuilt.cp_get(4),0);
      assert.equal(rebuilt.cp_get(9),4);
      follow(7,950);
      assert.equal(rebuilt.cp_get(0),1);
      assert.ok(rebuilt.cp_get(9)>=7);
      start(c,rebuilt,2);
      follow(0,700);
      assert.equal(rebuilt.cp_get(0),2,'Crowd remains a genuine loss');
      break;
    }
  }
  console.log(c.id+': same WASM exports, mode 0/1 parity, requested mode 2 conditions passed');
}
