# Cleans the voice and adds a soft beat and sound effects, all generated here, so no song is used.
# python mix.py <reel folder> <work folder>: writes raw.wav (48 kHz stereo), a whole number of 2.4 s bars long.
import json,sys,math,numpy as np,soundfile as sf,scipy.signal as g
REEL,WORK=sys.argv[1:3];b=json.load(open(REEL+'/beats.json'));BARS=math.ceil((b[-1]-.05)/2.4)
sr=48000;n=round(BARS*2.4*sr);rng=np.random.default_rng(4)
v,_=sf.read(WORK+'/voice.wav');v=g.resample_poly(v,2,1);v=np.pad(v,(0,max(0,n-len(v))))[:n]
v=g.sosfilt(g.butter(2,75,'hp',fs=sr,output='sos'),v)
env=np.sqrt(g.sosfiltfilt(g.butter(1,12,fs=sr,output='sos'),v**2).clip(1e-9)); gain=np.minimum(1,(.09/np.maximum(env,.001))**.35); v=v*gain
v+=.22*g.sosfilt(g.butter(1,[130,260],'bp',fs=sr,output='sos'),v)          # a little chest warmth
ir=rng.normal(size=(int(.16*sr),2))*np.exp(-np.arange(int(.16*sr))/(.03*sr))[:,None]; ir/=np.sqrt((ir**2).sum(0))
room=np.stack([g.fftconvolve(v,ir[:,c])[:n] for c in(0,1)],1); V=v[:,None]+.05*room; V/=np.abs(V).max()/.8
B=np.zeros((n,2))
def put(x,t,a,pan=0):
    i=int(t*sr)%n;idx=(i+np.arange(len(x)))%n   # wraps, so the loop is seamless
    B[idx,0]+=x*a*(1-pan);B[idx,1]+=x*a*(1+pan)
def note(f,d,dec,h=(1,.35,.12)):
    t=np.arange(int(d*sr))/sr;return sum(a*np.sin(2*np.pi*f*(i+1)*t)*np.exp(-dec*(1+.6*i)*t) for i,a in enumerate(h))*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.02)
m=lambda k:440*2**((k-69)/12); beat=.6
t_=np.arange(int(.22*sr))/sr;kick=np.sin(2*np.pi*(48*t_+32*(1-np.exp(-t_*28))/28*2))*np.exp(-t_*16)
hat=g.sosfilt(g.butter(2,7000,'hp',fs=sr,output='sos'),rng.normal(size=int(.06*sr)))*np.exp(-np.arange(int(.06*sr))/(.012*sr))
CH=[(45,[64,67,72]),(41,[64,69,72]),(48,[64,67,71]),(43,[62,67,71])]
for bar,c in enumerate([i%4 for i in range(BARS-1)]+[3]):
    bass,ch=CH[c];t0=bar*2.4
    for q in(0,1.5,2.5):put(note(m(bass),.5,5,(1,.5,.2)),t0+q*beat,.20)
    for q in(0,2):put(kick,t0+q*beat,.34)
    for e in range(8):put(hat,t0+(e+.5*0)*.3,.05 if e%2 else .022,.3)
    for j,e in enumerate([0,3,4,6,7]):put(note(m(ch[j%3]+12*(j==3)),.5,9),t0+e*.3+.006,.055,(-1)**j*.45)
duck=np.sqrt(g.sosfiltfilt(g.butter(1,2.5,fs=sr,output='sos'),v**2).clip(0));duck=1/(1+7*duck/duck.max()*.35)
B*=duck[:,None]*.62
def woosh(d=.5):
    t=np.arange(int(d*sr))/sr;return g.sosfilt(g.butter(1,[500,2600],'bp',fs=sr,output='sos'),rng.normal(size=len(t)))*np.sin(np.pi*t/d)**2
for name,beat_no,after in json.load(open(REEL+'/voice.json'))['sounds']:
    t=b[beat_no]+after
    if name=='whoosh':put(woosh(),t-.28,.16)
    elif name=='ping':put(note(620,.14,28),t,.13)
    elif name=='pong':put(note(470,.16,26),t,.13)
    elif name=='warn':
        for d in(0,.17):put(note(233,.25,12,(1,.5,.3)),t+d,.12)
    else:sys.exit('Unknown sound: '+name)
X=V+B;sf.write(WORK+'/raw.wav',X/np.abs(X).max()*.9,sr)
f=np.sqrt((V**2).mean())/np.sqrt((B**2).mean());print('voice over bed dB',round(20*np.log10(f),1))
