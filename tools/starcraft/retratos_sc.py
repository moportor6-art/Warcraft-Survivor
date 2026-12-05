# Retratos animados de StarCraft (.smk) → assets/cine/sc/<id>.webp (tira de cuadros: primero "quieto", luego "hablando")
import sys,os,json,subprocess,glob,tempfile
sys.path.insert(0,os.path.dirname(__file__))
import scdat as S
from PIL import Image
WWW='/home/claude/warcraft-survivor/app/src/main/assets/www'
SAL=os.path.join(WWW,'assets/cine/sc'); os.makedirs(SAL,exist_ok=True)
RET={'raynor':'ujim','kerrigan':'ukerr','reina_espadas':'uikerr','sc_fenix':'ufenzeal','fenix_dragon':'ufendrag','tassadar':'utassadar','tassadar_arconte':'parchon',
 'zeratul':'uzeratul','aldaris':'ptemplar','artanis':'partanis','raszagal':'praz','stukov':'talex','stukov_inf':'talex','duran':'tsam','duran_plagado':'tsam',
 'duke':'uduke','mengsk':'umengsk','dugalle':'tdugal','cazador_asesino':'zhydra','torrasque':'zultra','kukulza':'zmutalid','zasz':'uzasz','daggoth':'udagg',
 'consejero_t':'tadvisor','consejero_z':'zadvisor','consejero_p':'padvisor','sc_marine':'tmarine','sc_zergling':'zzergl','sc_fanatico':'pzealot','supermente':'zadvisor'}
def frames(path):
    d=tempfile.mkdtemp()
    subprocess.run(['ffmpeg','-v','error','-y','-i',path,os.path.join(d,'f%03d.png')])
    return [Image.open(f).convert('RGB') for f in sorted(glob.glob(d+'/*.png'))]
meta={}
for k,carp in RET.items():
    fid=[];tlk=[]
    for n in range(4):
        p=None
        for a in ['BrooDat','StarDat','Patch_Rt']:
            g=glob.glob(f'/home/claude/scdata/{a}/portrait/{carp}/*fid0{n}.smk')
            if g: p=g[0];break
        if p and n==0: fid+=frames(p)
    for n in range(3):
        for a in ['BrooDat','StarDat','Patch_Rt']:
            g=glob.glob(f'/home/claude/scdata/{a}/portrait/{carp}/*tlk0{n}.smk')
            if g: tlk+=frames(g[0]);break
    if not fid: print('falta',k,carp);continue
    todo=fid+tlk
    w,h=todo[0].size
    hoja=Image.new('RGB',(w*len(todo),h))
    for i,f in enumerate(todo): hoja.paste(f,(i*w,0))
    hoja.save(os.path.join(SAL,k+'.webp'),quality=90)
    meta[k]={'w':w,'h':h,'f':len(fid),'t':len(tlk)}
json.dump(meta,open('/home/claude/sctools/retratos_sc.json','w'))
print(meta)
