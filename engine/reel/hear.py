# python hear.py <wav>: writes down what a listener would hear, to compare with voice.json.
import sys
from faster_whisper import WhisperModel
import soundfile as sf,scipy.signal as g
x,r=sf.read(sys.argv[1],dtype='float32');x=x.mean(1) if x.ndim>1 else x
m=WhisperModel('base.en',compute_type='int8')
for s in m.transcribe(g.resample_poly(x,16000,r).astype('float32'))[0]: print(round(s.start,2),round(s.end,2),s.text)
