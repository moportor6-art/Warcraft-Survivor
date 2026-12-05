import sys,subprocess,numpy as np,json
from faster_whisper import WhisperModel
m=WhisperModel('base',device='cpu',compute_type='int8')
out={}
base='/home/claude/warcraft-survivor/app/src/main/assets/www/assets/audio/'
for f in open('/tmp/voces.txt').read().split():
    raw=subprocess.run(['ffmpeg','-v','quiet','-i',base+f,'-f','s16le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    a=np.frombuffer(raw,np.int16).astype(np.float32)/32768
    seg,info=m.transcribe(a,beam_size=3,language='es')
    out[f]=[' '.join(s.text.strip() for s in seg), round(len(a)/16000,2)]
    print(f,out[f],flush=True); json.dump(out,open('/home/claude/sctools/transcripciones.json','w'),ensure_ascii=False,indent=0)
json.dump(out,open('/home/claude/sctools/transcripciones.json','w'),ensure_ascii=False,indent=0)
