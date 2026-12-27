import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const expected=[["nap","ナップ","Napoleon"],["fipsen","フィプセン","Fipsen"],["500","ファイブハンドレッド","Five Hundred"],["bridge","コントラクト・ブリッジ","Contract Bridge"],["hombre","オンブル","Hombre"],["solow","ソロホイスト","Solo Whist"],["vira","ビラ","Vira"],["piquet","ピケット","Piquet"],["put","プット","Put"],["sheepshead","シープスヘッド","Sheepshead"],["skat2","スカート","Skat"],["schnapsen","シュナプセン","Schnapsen"],["ulti","ウルティ","Ulti"],["spady","シュパーディ","Spady"],["belote","ブロット","Belote"],["coinche","ブロットクワンシェ","Belote Coinchee"],["mittlere","ミットレール・ヤス","Mittlere Jass"],["botifarra","ボティファーラ","Botifarra"],["pitch","ピッチ","Pitch"],["heart2","ハート","Heart"],["cansellation","キャンセレーション・ブラックレディー","Cansellation Black Lady"],["99","ナインティーナイン","Ninety-Nine"],["mizerka","ミゼルカ","Mizerka"],["spar","スパー","Spar"],["cribbage","クリベッジ","Cribbage"],["ginrummy","ジンラミー","Gin Rummy"],["jamaicankaluki","ジャマイカン・カルーキ","Jamaican Kalooki"],["500rummy","ファイブハンドレッド・ラミー","Five Hundred Rummy"],["canasta","カナスタ","Canasta"],["scopone","スコポーネ","Scopone"],["cuarenta","クアレンタ","Cuarenta"],["daihinmin","大貧民・大富豪","President"],["doudizhu","闘地主","Dou Dizhu"],["newmarket","ニューマーケット","Newmarket"],["poker","ポーカー","Poker"],["pontoon","ポントゥーン","Pontoon"],["speculation","スペキュレーション","Spaculation"],["golf","ゴルフ","Golf"],["eleusis","エリウシス","Eleusis"],["blacklady","ブラックレディー","Black Lady"],["yaniv","ヤニブ","Yaniv"],["royalcassino","ロイヤルカシノ","Royal Casino"]];
// Immutable title table above is intentionally kept in its previous curriculum order.
const genreOrder=["spar","put","heart2","blacklady","cansellation","nap","fipsen","pitch","500","solow","99","mizerka","schnapsen","sheepshead","mittlere","piquet","spady","belote","coinche","botifarra","hombre","skat2","ulti","bridge","vira","scopone","cuarenta","royalcassino","ginrummy","500rummy","jamaicankaluki","canasta","yaniv","newmarket","daihinmin","doudizhu","cribbage","poker","golf","eleusis","pontoon","speculation"];
assert.equal(expected.length,42);assert.equal(new Set(expected.map(x=>x[0])).size,42);assert.equal(new Set(genreOrder).size,42);assert.deepEqual([...genreOrder].sort(),expected.map(x=>x[0]).sort());
const titleRows=genreOrder.map(id=>expected.find(x=>x[0]===id));
const route='/__card-club-title-proof';
let server,browser;
try{
 server=await createServer({optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'card-club-title-proof',configureServer(s){s.middlewares.use(route,async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(route,`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module">import React from 'react';import {createRoot} from 'react-dom/client';import CardClub from '/src/mini-games/card-club/CardClub.tsx';import{audioService}from'/src/services/audioService.ts';audioService.playBGM=async()=>{};audioService.playCardClubVoice=async()=>false;audioService.playCardClubScoreVoice=async()=>false;createRoot(document.getElementById('root')).render(React.createElement(CardClub,{languageMode:new URLSearchParams(location.search).get('lang'),onBack:()=>{}}));</script>`));});}}],logLevel:'error'});
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({args:['--no-sandbox']});
 for(const mode of ['JAPANESE','ENGLISH']){
  const page=await browser.newPage({viewport:{width:390,height:844},locale:mode==='JAPANESE'?'ja-JP':'en-US'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+route+'?lang='+mode);
  const en=mode==='ENGLISH',cpu=en?'Play with CPU':'CPUと遊ぶ';
  await page.getByRole('button',{name:cpu,exact:true}).click();
  await page.getByRole('button',{name:en?/Choose a game with this character/:/このキャラクターでゲーム選択/}).click();
  const all=page.locator('.cc-games>button');const filter=page.locator('.cc-recommended-filter button');assert.equal(await filter.getAttribute('aria-pressed'),'true');assert.equal(await all.count(),42);
  await filter.click();assert.equal(await all.count(),104);await filter.click();
  const rows=await all.evaluateAll(xs=>xs.map(x=>[x.dataset.gameId,x.querySelector('h2').textContent]));
  assert.deepEqual(rows,titleRows.map(x=>[x[0],x[en?2:1]]),mode+' exact 42 titles, beginner-first genre order, original 39 plus 3 unchanged members and names');
  const title=en?'Dou Dizhu':'闘地主';
  const tile=page.locator('[data-game-id=doudizhu]');assert.equal(await tile.locator('h2').innerText(),title);
  await tile.click();assert.equal(await page.locator('.cc-connection h1').innerText(),title);
  await page.getByRole('button',{name:cpu,exact:true}).click();await page.getByRole('button',{name:en?'Start this table':'このメンバーで開始',exact:true}).click();
  await page.locator('[data-club-game=doudizhu]').waitFor();assert.equal(await page.locator('.cc-compact-title h1').innerText(),title);assert.equal(await page.locator('[data-recommended-table]').count(),1);
  assert.deepEqual(errors,[]);console.log('PASS '+mode+' all 42 recommended titles, 104 total, Dou Dizhu catalogue/connection/actual table title',title);
  await page.close();
 }
}finally{await browser?.close();await server?.close();}
