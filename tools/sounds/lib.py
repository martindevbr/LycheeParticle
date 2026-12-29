import subprocess, numpy as np
R=44100
def read(p,ss=None,t=None):
    a=['ffmpeg','-v','error']+(['-ss',str(ss)] if ss is not None else [])+(['-t',str(t)] if t else [])+['-i',p,'-ac','1','-ar',str(R),'-f','f32le','-']
    return np.frombuffer(subprocess.run(a,capture_output=True).stdout,np.float32).astype(np.float64)
def onset(x,part=0.08):
    m=np.abs(x).max() if len(x) else 0
    return 0 if m<=0 else int(np.argmax(np.abs(x)>m*part))
def facts(x):
    i=onset(x); y=x[i:i+R]; 
    if len(y)<400: return None
    F=np.abs(np.fft.rfft(y,R))**2; f=np.arange(len(F)); T=F.sum()+1e-20
    env=mean(np.abs(y),220); pk=env.argmax(); q=np.where(env[pk:]<env[pk]*0.1)[0]
    return dict(centre=int((F*f).sum()/T),harsh=round(100*F[4000:].sum()/T,1),low=round(100*F[:200].sum()/T),fade=int(1000*(q[0] if len(q) else len(y)-pk)/R),rise=int(1000*pk/R),len=round(len(x)/R,2))

def mean(x,w):
    c=np.concatenate([[0.0],np.cumsum(x)]); i=np.arange(len(x)); a=np.clip(i-w//2,0,len(x)); b=np.clip(i-w//2+w,0,len(x)); return (c[b]-c[a])/w
