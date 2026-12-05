import sys,json,os,time
sys.path.insert(0,os.path.dirname(__file__))
import hacer_sc as H, looks_sc as L
fp=os.environ.get('SC_JSON','/home/claude/sctools/sprites_sc.json')
out=json.load(open(fp)) if os.path.exists(fp) else {}
sel=sys.argv[1:]
for k,spec in L.LOOKS.items():
    if sel and k not in sel: continue
    if not sel and k in out: continue
    try:
        out[k]=H.hacer(k,spec)
    except Exception as e:
        print('ERROR',k,e,flush=True); continue
    json.dump(out,open(fp,'w'))
    print(k,{n:a['n'] for n,a in out[k]['anims'].items()},flush=True)
