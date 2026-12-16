import numpy as np
from scipy.signal import fftconvolve
import subprocess, pathlib, concurrent.futures, json, sys
def measure(path):
 fs=12000;n=480;tmax=185
 y=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(path),'-ac','1','-ar',str(fs),'-f','f32le','-']), dtype='<f4').astype(float)
 rms=np.sqrt(np.mean(y*y)); vals=[]; local=[]
 for a in range(0,len(y)-n-tmax,120):
  b=y[a:a+n+tmax]; x=b[:n]
  if np.std(x)<max(.004,rms*.38):continue
  integral=np.r_[0,np.cumsum(b*b)]
  diff=np.maximum(np.dot(x,x)+integral[n:]-integral[:tmax+1]-2*fftconvolve(b,x[::-1],mode='valid'),0)
  vals2=diff[1:]*np.arange(1,tmax+1)/np.maximum(np.cumsum(diff[1:]),1e-10)
  peaks=np.flatnonzero((vals2[1:-1]<vals2[:-2]) & (vals2[1:-1]<vals2[2:]))+2
  peaks=peaks[(peaks>=18)&(vals2[peaks-1]<.23)]
  if peaks.size: vals.append(fs/int(peaks[0]))
 return {'pitch':round(float(np.median(vals))) if vals else 0,'voiced':len(vals),'rms':round(float(rms),4),'peak':round(float(np.max(np.abs(y))),4),'seconds':round(len(y)/fs,3)}
if __name__=='__main__':
 paths=[p for f in sys.argv[1:] for p in sorted(pathlib.Path(f).glob('*.ogg'))]
 with concurrent.futures.ThreadPoolExecutor(8) as e:
  print(json.dumps(dict(zip(map(str,paths),e.map(measure,paths))),indent=2))
