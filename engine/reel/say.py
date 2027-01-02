# The voice. python say.py <reel folder> <work folder>: reads voice.json, writes voice.wav, and beats.json in the reel folder.
# voice.json: beats, each a list of [words, speed, pause after in seconds], and sounds: [name, beat, seconds after it starts].
import json,sys,os,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
REEL,WORK=sys.argv[1:3];TOOLS=os.path.dirname(WORK)
k=Kokoro(TOOLS+'/model.onnx',TOOLS+'/voices.npz'); sr=24000
S=json.load(open(REEL+'/voice.json'))['beats']
def trim(a):
    i=np.where(np.abs(a)>.008)[0];return a[max(0,i[0]-300):i[-1]+1000]
t=.12;out=[np.zeros(int(t*sr))];b=[]
for beat in S:
    b.append(t)
    for x,sp,pa in beat:
        a=trim(k.create(x,voice='mix',speed=sp,lang='en-us')[0]);out+=[a,np.zeros(int(pa*sr))];t+=len(a)/sr+int(pa*sr)/sr
b.append(t);sf.write(WORK+'/voice.wav',np.concatenate(out),sr);json.dump([round(x,2) for x in b],open(REEL+'/beats.json','w'));print([round(x,2) for x in b],[round(b[i+1]-b[i],2) for i in range(len(S))])
