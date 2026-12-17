import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createShortPcmWave} from './shortPcmWave.ts'
test('native short PCM WAV has correct lengths and pre-applies the chosen SFX level',()=>{
 const b=Buffer.from(createShortPcmWave(Float32Array.of(-1,-.5,0,.5,1,NaN),24000,.4))
 assert.equal(b.toString('ascii',0,4),'RIFF')
 assert.equal(b.readUInt32LE(4),b.length-8)
 assert.equal(b.toString('ascii',8,16),'WAVEfmt ')
 assert.equal(b.readUInt16LE(20),1)
 assert.equal(b.readUInt16LE(22),1)
 assert.equal(b.readUInt32LE(24),24000)
 assert.equal(b.readUInt32LE(28),48000)
 assert.equal(b.readUInt16LE(32),2)
 assert.equal(b.readUInt16LE(34),16)
 assert.equal(b.toString('ascii',36,40),'data')
 assert.equal(b.readUInt32LE(40),12)
 assert.deepEqual([44,46,48,50,52,54].map(i=>b.readInt16LE(i)),[-13107,-6554,0,6553,13107,0])
})
