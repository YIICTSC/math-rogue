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
  assert.equal((await notes()).length,3,'Touch notes wait for intent so a pinch cannot start playback');
  await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>window.performanceNotes.length===5);
  assert((await notes()).slice(3).every(n=>n.octave===1));
  const touched=(await notes()).slice(3);
  assert(touched.find(n=>n.pitch===3).velocity>touched.find(n=>n.pitch===0).velocity);
  await p.waitForFunction(()=>document.querySelectorAll('.ms-performance-key[data-active=true]').length===0);
  assert.equal((await notes()).length,5,'Touch click does not replay a pointer attack');
  const rail=p.locator('.ms-performance-viewport');
  assert.equal(await p.locator('[data-key-color=black]').count(),5);
  async function pinch(from,to){
    const bounds=await rail.boundingBox();
    const points=(spread)=>[-1,1].map((sign,i)=>({id:i+3,x:bounds.x+bounds.width*.55+sign*spread,y:bounds.y+bounds.height*.43}));
    await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(from)});
    await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(to)});
    await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await pinch(34,77);
  assert(Number(await rail.getAttribute('data-performance-scale'))>1.6);
  assert(await rail.evaluate(e=>e.scrollLeft)>20,'Pinch anchor scrolls towards focus instead of snapping to the first key');
  await pinch(70,34);
  assert(Number(await rail.getAttribute('data-performance-scale'))<1.4);
  for(const [width,height] of [[390,844],[844,390]]){
    await p.setViewportSize({width,height});
    await button('鍵盤を等倍に戻す').click();
    await pinch(34,77);
    assert(Number(await rail.getAttribute('data-performance-scale'))>1.6,'Two-finger keyboard pinch at '+width+'×'+height);
  }
  await p.setViewportSize({width:320,height:568});
  assert.equal((await notes()).length,5,'No notes while pinching either direction');
  await button('鍵盤を等倍に戻す').click();
  await button('ド♯ · W').tap();
  await p.keyboard.press('e');
  await button('ファ♯ · T').click();
  assert.deepEqual((await notes()).slice(5).map(n=>n.pitch),[8,9,10],'Touch, PC shortcut and mouse play different true sharp pitch IDs');
  await button('MIDIを接続').tap();
  await p.getByRole('status').getByText(/MIDI入力：1台/).waitFor();
  await p.evaluate(()=>{
    window.testMidi(0x90,60,50);window.testMidi(0x90,60,90);window.testMidi(0x90,61,110);
    window.testMidi(0x90,60,0);window.testMidi(0x90,60,90);
  });
  assert.deepEqual((await notes()).slice(8).map(n=>[n.pitch,n.octave]),[[0,0],[8,0],[0,0]],'MIDI includes sharp notes and filters duplicate note-ons');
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
  assert.equal((await notes()).length,13,'Locked input stops all note triggers');
  await button('Toggle panel').click();
  await p.evaluate(()=>window.testMidi(0x99,38,100));
  assert.equal((await notes()).length,13,'Unmount removes MIDI handlers');
  await button('Toggle panel').click();
  await button('Toggle input').click();
  await p.evaluate(()=>Object.defineProperty(navigator,'requestMIDIAccess',{configurable:true,value:undefined}));
  await button('MIDIを接続').click();
  await p.getByRole('status').getByText(/使えません/).waitFor();
  await button('スネア · S').click();
  assert.equal((await notes()).length,14,'No Web MIDI still plays on normal mouse click without duplicate');
  const rendered=await p.evaluate(async()=>{
    const {makeProject,makeTrack}=await import('/src/music-creator/project.ts');
    const {renderProject,toWav}=await import('/src/music-creator/audio.ts');
    const {exportMidiData}=await import('/src/music-creator/dawFiles.ts');
    const run=async(instrument,pitch,length)=>{
      const t=makeTrack(instrument,'Pitch proof');
      t.notes=[{step:0,pitch,length}];
      const project={...makeProject('Chromatic proof','Keys'),bars:1,bpm:120,tracks:[t]};
      const wav=toWav(await renderProject(project,0,1,{masterCompression:false}));
      const pcm=new DataView(await wav.arrayBuffer()), rate=pcm.getUint32(24,true);
      const at=i=>pcm.getInt16(44+i*4,true)/32768;
      function power(freq){
        let re=0,im=0;
        const acoustic=instrument==='acousticPiano';
        const offset=Math.round((acoustic?.055:.0)*rate);
        const size=Math.floor((acoustic?.34:Math.min(.105,length*.115))*rate);
        for(let i=0;i<size;i++){
          const x=at(offset+i)*(.5-.5*Math.cos(2*Math.PI*i/size)),phase=2*Math.PI*freq*i/rate;
          re+=x*Math.cos(phase);im+=x*Math.sin(phase);
        }
        return re*re+im*im;
      }
      const midi=60+(pitch===8?1:0), nominal=440*2**((midi-69)/12);
      const options=Array.from({length:85},(_,i)=>nominal+i-42);
      const best=options.reduce((a,b)=>power(b)>power(a)?b:a);
      let tail=0;
      for(let i=0;i<(pcm.byteLength-44)/4;i++)if(Math.abs(at(i))>.0003)tail=i/rate;
      return {best,tail,midi:Array.from(exportMidiData(project)).slice(-12)};
    };
    return {
      white:await run('keys',0,1.25),
      sharp:await run('keys',8,1.25),
      held:await run('keys',8,7.25),
      acousticWhite:await run('acousticPiano',0,6.25),
      acousticSharp:await run('acousticPiano',8,6.25),
    };
  });
  assert(Math.abs(rendered.white.best-261.63)<3);
  assert(Math.abs(rendered.sharp.best-277.18)<3);
  assert(Math.abs(rendered.acousticWhite.best-261.63)<3);
  assert(Math.abs(rendered.acousticSharp.best-277.18)<3);
  assert(rendered.held.tail-rendered.sharp.tail>.50,'Longer fractional note lasts longer in the decoded exported WAV');
  assert.deepEqual(rendered.sharp.midi.slice(-9),[129,22,128,61,0,0,255,47,0],'MIDI holds C-sharp for exactly 150 ticks');
  console.log(JSON.stringify(rendered));
  assert.deepEqual(errors,[]);
  console.log('PASS hardware-style virtual MIDI, real Web Audio, keyboard chords and guarding, simultaneous touch and pressure, drum pads, compact layout and cleanup');
}finally{await browser?.close();await server?.close();}
