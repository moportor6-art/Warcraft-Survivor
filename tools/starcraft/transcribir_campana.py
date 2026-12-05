# Transcribe los diálogos de campaña en español del Remastered (para elegir líneas reales en las cinemáticas)
import os, sys, json, subprocess, numpy as np
from faster_whisper import WhisperModel
R = sys.argv[1]; SAL = sys.argv[2]
m = WhisperModel('base', device='cpu', compute_type='int8', cpu_threads=2)
out = json.load(open(SAL)) if os.path.exists(SAL) else {}
fs = sorted(os.path.relpath(os.path.join(d, f), R) for d, _, l in os.walk(R) for f in l if f.endswith('.ogg'))
for f in fs:
    if f in out: continue
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', os.path.join(R, f), '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    seg, _ = m.transcribe(a, beam_size=2, language='es')
    out[f] = [' '.join(s.text.strip() for s in seg), round(len(a) / 16000, 2)]
    if len(out) % 20 == 0: json.dump(out, open(SAL, 'w'), ensure_ascii=False, indent=0)
json.dump(out, open(SAL, 'w'), ensure_ascii=False, indent=0)
print('listo', len(out))
