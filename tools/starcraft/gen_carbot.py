# Skins "Cartooned" (Carbot) del Remastered para los personajes jugables de StarCraft: assets/sprites/<look>_cb
# uso: SC_HD=<datos> SC_SKIN=Carbot python3 gen_carbot.py
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
import hacer_sc as H, looks_sc as L
JUG = ['sc_marine', 'sc_murcielago', 'sc_medico', 'sc_buitre', 'sc_fantasma', 'sc_goliat', 'sc_zergling', 'sc_hidralisco', 'sc_ultralisco', 'sc_mutalisco', 'sc_merodeador', 'sc_plaga',
       'sc_fanatico', 'sc_dragon', 'sc_alto_templario', 'sc_tetrico', 'sc_arconte', 'sc_corsario', 'raynor', 'raynor_buitre', 'kerrigan', 'reina_espadas', 'sc_fenix', 'fenix_dragon',
       'tassadar', 'tassadar_arconte', 'zeratul', 'aldaris', 'artanis', 'raszagal', 'stukov', 'stukov_inf', 'duran', 'duran_plagado', 'duke', 'duke_asedio', 'mengsk', 'dugalle',
       'cazador_asesino', 'torrasque', 'kukulza', 'sc_tanque', 'sc_tanque_asedio', 'sc_espectro', 'sc_valkiria', 'sc_crucero', 'sc_nave_ciencia',
       'sc_guardian', 'sc_devorador', 'sc_reina', 'sc_profanador', 'sc_portanaves', 'sc_atracador', 'sc_explorador', 'sc_arbitro', 'sc_arconte_oscuro']
fp = '/home/claude/sctools/sprites_carbot.json'
out = json.load(open(fp)) if os.path.exists(fp) else {}
for k in JUG:
    if k + '_cb' in out: continue
    try: out[k + '_cb'] = H.hacer(k + '_cb', L.LOOKS[k])
    except Exception as e: print('ERROR', k, e, flush=True); continue
    json.dump(out, open(fp, 'w')); print(k, flush=True)
