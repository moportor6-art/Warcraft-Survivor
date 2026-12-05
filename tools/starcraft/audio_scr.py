"""StarCraft Remastered: cambia los audios de assets/audio/sc por los del Remastered.
Voces: solo español (locales/esMX). Efectos sin voz: sound/ del Remastered (mejor calidad). Si no hay versión nueva, queda el de la 1.16.
uso: python3 tools/starcraft/audio_scr.py <scrdata> <www>
"""
import os, sys, subprocess
from concurrent.futures import ThreadPoolExecutor
R, WWW = sys.argv[1:3]
idx = {}
for base, prio in [(os.path.join(R, 'locales/esMX/Assets/sound'), 0), (os.path.join(R, 'sound'), 1), (os.path.join(R, 'SD/sound'), 2)]:
    for d, _, fs in os.walk(base):
        for f in fs:
            p = os.path.join(d, f); k = os.path.relpath(p, base).lower().replace('/', '_').rsplit('.', 1)[0]
            if k not in idx or idx[k][1] > prio: idx[k] = (p, prio)
dst = os.path.join(WWW, 'assets/audio/sc')
cnt = {0: 0, 1: 0, 2: 0, None: 0}
trabajos = []
for f in sorted(os.listdir(dst)):
    k = f.rsplit('.', 1)[0]
    if k in idx:
        p, pr = idx[k]; cnt[pr] += 1; trabajos.append((p, os.path.join(dst, f)))
    else: cnt[None] += 1
def conv(t):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t[0], '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', t[1]])
with ThreadPoolExecutor(4) as ex: list(ex.map(conv, trabajos))
print('voces es-MX', cnt[0], '· efectos Remastered', cnt[1], '· SD', cnt[2], '· sin cambio', cnt[None])
# música: los 23 temas originales a opus 64k
mus = os.path.join(WWW, 'assets/audio/musica/sc'); os.makedirs(mus, exist_ok=True)
with ThreadPoolExecutor(2) as ex:
    list(ex.map(lambda f: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(R, 'music', f), '-c:a', 'libopus', '-b:a', '64k', os.path.join(mus, f)]), sorted(os.listdir(os.path.join(R, 'music')))))
