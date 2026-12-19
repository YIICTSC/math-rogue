from array import array
from pathlib import Path
import math
import os
import subprocess
import tempfile
import wave

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public'/'sfx'/'rush-pocket'
OUT.mkdir(parents=True,exist_ok=True)
RATE=22050
def make(name, length, notes):
    samples=[0.0]*int(length*RATE)
    for at,span,freq,weight in notes:
        start=int(at*RATE)
        for i in range(int(span*RATE)):
            t=i/RATE
            envelope=min(1,t/.008)*math.sin(math.pi*t/span)**1.8*math.exp(-2*t/span)
            samples[start+i]+=weight*envelope*(math.sin(2*math.pi*freq*t)+.23*math.sin(2*math.pi*2.013*freq*t))
    data=array('h',(int(max(-1,min(1,v))*32767) for v in samples))
    if os.sys.byteorder!='little':
        data.byteswap()
    with tempfile.TemporaryDirectory() as directory:
        wav=Path(directory)/'cue.wav'
        with wave.open(str(wav),'wb') as raw:
            raw.setnchannels(1);raw.setsampwidth(2);raw.setframerate(RATE);raw.writeframes(data.tobytes())
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-codec:a','libmp3lame','-b:a','48k',str(OUT/(name+'.mp3'))],check=True)

make('twin-signal-clear',.43,[(0,.19,493.883,.34),(.10,.26,659.255,.36),(.17,.24,987.767,.23)])
make('comet-ink-clear',.51,[(0,.14,587.330,.30),(.08,.17,783.991,.31),(.18,.31,1174.659,.22),(.25,.23,1567.982,.13)])

