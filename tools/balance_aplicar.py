# Calcula un multiplicador de daño por personaje a partir de /tmp/balance.json (tools/balance.cjs 0 …) y escribe js/balance-datos.js.
# Índice de poder = media de (daño a un objetivo / mediana) y (daño a una horda / mediana). Se corrige solo una parte
# de la diferencia (exponente 0.6) para que cada personaje conserve su estilo, con tope 0.45–2.4.
import json, statistics as S, sys, os, re
d = json.load(open('/tmp/balance.json'))
www = os.path.join(os.path.dirname(__file__), '../app/src/main/assets/www')
prev = {}
f = os.path.join(www, 'js/balance-datos.js')
if os.path.exists(f) and '--de-nuevo' not in sys.argv:
    prev = json.loads(re.search(r'= (\{.*\});', open(f).read()).group(1))
tipos = json.loads(sys.stdin.read())   # {id: objetivo}
mu = S.median(v['uno'] for v in d.values()); mh = S.median(v['horda'] for v in d.values())
out = {}
for k, v in d.items():
    if k not in tipos: continue
    P = max(0.05, 0.5 * v['uno'] / mu + 0.5 * v['horda'] / mh)
    f0 = prev.get(k, 1)
    base = P / f0   # poder sin el ajuste anterior
    fac = (tipos[k] / base) ** 0.75
    out[k] = round(min(2.6, max(0.25, fac)), 2)
MAN = {'sc_tetrico': 1.6, 'zeratul': 1.5, 'sacerdote': 1.6, 'sc_medico': 1.6}   # el simulador no los mide bien (se teletransportan o curan)
out.update(MAN)
open(f, 'w').write('// Generado por tools/balance_aplicar.py: multiplicador de daño de cada personaje (Fase 4: balance)\nconst BALANCE = ' + json.dumps(out, sort_keys=True) + ';\n')
print(len(out), 'ajustes', sorted(out.items(), key=lambda x: x[1])[:6], sorted(out.items(), key=lambda x: x[1])[-6:])
