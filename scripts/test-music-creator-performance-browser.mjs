import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

let server,browser;
try{
  server=await createServer({configFile:false,appType:'custom',cacheDir:'node_modules/.vite-music-performance',
    server:{host:'127.0.0.1',port:5324,hmr:false,watch:null},logLevel:'error',optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
    plugins:[{name:'music-performance-qa',configureServer(s){s.middlewares.use('/performance-test',async(_req,res)=>{
      res.setHeader('Content-Type','text/html');
      res.end(await s.transformIndexHtml('/performance-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/music-performance.tsx"></script>'));
    });}}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  const ctx=await browser.newContext({hasTouch:true,viewport:{width:844,height:390}});
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  p.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});
  await p.addInitScript(()=>{
    const input=Object.assign(new EventTarget(),{id:'virtual-test-midi',state:'connected',connection:'closed',
      open(){this.connection='open';return Promise.resolve(this);},close(){this.connection='closed';return Promise.resolve(this);}});
    const access=Object.assign(new EventTarget(),{inputs:new Map([[input.id,input]])});
    window.testMidi=(status,note,velocity)=>{
      const event=new Event('midimessage');
      Object.defineProperty(event,'data',{value:new Uint8Array([status,note,velocity])});
      input.dispatchEvent(event);
    };
    window.testMidiDevice=(state)=>{input.state=state;access.dispatchEvent(new Event('statechange'));};
    Object.defineProperty(navigator,'requestMIDIAccess',{configurable:true,value:async()=>access});
  });
  await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/performance-test',{waitUntil:'commit'});
  const button=name=>p.getByRole('button',{name,exact:true});
  const notes=()=>p.evaluate(()=>window.performanceNotes);
  await p.getByLabel('オクターブ',{exact:true}).selectOption('1');
  const velocity=p.getByLabel('演奏の強さ',{exact:true});
  await velocity.press('Home');
  for(let i=0;i<8;i++)await velocity.press('ArrowRight');
  await button('ド · A').focus();
  await p.keyboard.down('a');
  await p.keyboard.down('a');
  await p.keyboard.down('g');
  assert.equal((await notes()).length,2,'Held keyboard and auto-repeat do not duplicate attacks');
  assert.deepEqual((await notes()).map(n=>[n.pitch,n.velocity,n.octave]),[[0,.55,1],[4,.55,1]]);
  assert.equal(await button('ド · A').getAttribute('data-active'),'true');
  assert.equal(await button('ソ · G').getAttribute('data-active'),'true');
  await p.waitForFunction(()=>window.performanceIsAudible());
  await p.keyboard.up('a');
  await p.keyboard.up('g');
  assert.equal(await button('ド · A').getAttribute('data-active'),'false');
  await p.getByRole('textbox',{name:'Text entry'}).fill('hello');
  await p.keyboard.press('s');
  assert.equal(await p.getByRole('textbox',{name:'Text entry'}).inputValue(),'hellos');
  assert.equal((await notes()).length,2,'Typing into an input never plays a note');
  await button('ミ · D').focus();
  await p.keyboard.press('Enter');
  assert.equal((await notes()).length,3,'Native key button activation works separately');
  await p.setViewportSize({width:320,height:568});
  if(process.env.MUSIC_PERFORMANCE_SCREENSHOT_DIR){
    const dir=process.env.MUSIC_PERFORMANCE_SCREENSHOT_DIR;
    await fs.mkdir(dir,{recursive:true});
    await p.locator('.ms-performance').screenshot({path:dir+'/piano-320.png'});
  }
  const box1=await button('ド · A').boundingBox(),box2=await button('ファ · F').boundingBox();
  assert(box1.width>=24&&box2.width>=24&&box2.x+box2.width<320);
  const cd=await ctx.newCDPSession(p);
  const point=(box,id,force)=>({x:box.x+box.width*.5,y:box.y+box.height*.5,id,force});
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(box1,1,.4),point(box2,2,.9)]});
  await p.waitForFunction(()=>window.performanceNotes.length===5);
  assert.equal(await button('ド · A').getAttribute('data-active'),'true');
  assert.equal(await button('ファ · F').getAttribute('data-active'),'true');
  assert((await notes()).slice(3).every(n=>n.octave===1));
  const touched=(await notes()).slice(3);
  assert(touched.find(n=>n.pitch===3).velocity>touched.find(n=>n.pitch===0).velocity);
  await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>document.querySelectorAll('.ms-performance-key[data-active=true]').length===0);
  assert.equal((await notes()).length,5,'Touch click does not replay a pointer attack');
  await button('MIDIを接続').tap();
  await p.getByRole('status').getByText(/MIDI入力：1台/).waitFor();
  await p.evaluate(()=>{
    window.testMidi(0x90,60,50);window.testMidi(0x90,60,90);window.testMidi(0x90,61,110);
    window.testMidi(0x90,60,0);window.testMidi(0x90,60,90);
  });
  assert.deepEqual((await notes()).slice(5).map(n=>[n.pitch,n.octave]),[[0,0],[0,0]],'MIDI uses absolute white-key notes and filters duplicate note-ons');
  await p.evaluate(()=>window.testMidiDevice('disconnected'));
  await p.getByRole('status').getByText(/MIDI機器が見つかりません/).waitFor();
  assert.equal(await button('ド · A').getAttribute('data-active'),'false');
  await p.getByLabel('Voice under test').selectOption('acoustic-kit');
  assert.equal(await p.locator('.ms-performance-key').count(),4);
  await button('キック · A').focus();
  await p.keyboard.press('a');
  assert.equal((await notes()).at(-1).instrument,'acoustic-kit');
  assert.equal((await notes()).at(-1).octave,0);
  await p.evaluate(()=>{window.testMidiDevice('connected');window.testMidi(0x99,42,100);});
  assert.equal((await notes()).at(-1).pitch,2,'GM cymbal MIDI maps to the correct pad');
  await button('Toggle input').click();
  await p.keyboard.press('s');
  assert.equal((await notes()).length,9,'Locked input stops all note triggers');
  await button('Toggle panel').click();
  await p.evaluate(()=>window.testMidi(0x99,38,100));
  assert.equal((await notes()).length,9,'Unmount removes MIDI handlers');
  await button('Toggle panel').click();
  await button('Toggle input').click();
  await p.evaluate(()=>Object.defineProperty(navigator,'requestMIDIAccess',{configurable:true,value:undefined}));
  await button('MIDIを接続').click();
  await p.getByRole('status').getByText(/使えません/).waitFor();
  await button('スネア · S').click();
  assert.equal((await notes()).length,10,'No Web MIDI still plays on normal mouse click without duplicate');
  assert.deepEqual(errors,[]);
  console.log('PASS hardware-style virtual MIDI, real Web Audio, keyboard chords and guarding, simultaneous touch and pressure, drum pads, compact layout and cleanup');
}finally{await browser?.close();await server?.close();}
