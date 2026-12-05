# Íconos de StarCraft (cmdicons.grp) coloreados como en el juego → assets/iconos/sc/<n>.webp
import sys,os,json
sys.path.insert(0,os.path.dirname(__file__))
import scdat as S
from PIL import Image
WWW='/home/claude/warcraft-survivor/app/src/main/assets/www'
SAL=os.path.join(WWW,'assets/iconos/sc'); os.makedirs(SAL,exist_ok=True)
W,H,fr=S.grp(S.leer('unit/cmdbtns/cmdicons.grp'))
P=S.wpe('jungle')
def color(v):  # rampa amarilla de los botones de StarCraft
    t=v/255
    if t<0.5: k=t/0.5; return (int(40+k*(210-40)),int(30+k*(170-30)),int(0+k*10))
    k=(t-0.5)/0.5; return (int(210+k*45),int(170+k*85),int(10+k*150))
HAB={'gauss':0,'estimulantes':237,'escudo_combate':292,'obuses_u238':238,'lanzallamas':32,'napalm':288,'bengala':373,'curar_medico':365,'restablecer':366,'rayo_medico':34,
 'granada_frag':2,'minas_arana':243,'propulsores':287,'c10':1,'camuflaje':252,'bloqueo':240,'nuclear':14,'canones_gemelos':3,'hellfire':289,'blindaje_vehiculo':293,
 'canon_arclite':5,'modo_asedio':245,'laseres_ats':12,'matriz':247,'yamato':251,'chapado_naves':291,'flota':8,'gauss_raynor':20,'bombardeo':28,'asaltantes':19,
 'onda_psi':241,'garras_kerrigan':51,'tormenta_psi':275,'enjambre_reina':37,'regen_zerg':297,'tactica_ued':249,'infestar':50,'traicion':99,'garras_zergling':37,
 'glandulas':264,'carga_metabolica':263,'espinas_aguja':38,'aumento_muscular':266,'puas_estriadas':268,'kaiser':39,'blindaje_quitinoso':379,'sintesis_anabolica':378,
 'glave':43,'caparazon_volador':298,'puas_subterraneas':103,'madriguera':259,'explosion_infestada':54,'carne_infestada':296,'renacer_torrasque':48,'ensnare':267,
 'enjambre_tetrico':270,'cuchillas_psi':65,'carga_fanatico':307,'mejora_piernas':307,'escudos_plasma':310,'disruptor':66,'carga_singularidad':281,'rayo_psionico':67,
 'alucinacion':277,'retroalimentacion':372,'amuleto_khaydarin':318,'cuchillas_warp':61,'camuflaje_tetrico':74,'sombra_tetrica':280,'onda_arconte':68,'escudos_arconte':303,
 'canon_neutrones':60,'red_disruptora':369,'vuelo_protoss':316,'fotones':70,'antimateria':306,'furia_khala':77,'golpe_psi':79,'sacrificio':76,'energia_tetrica':63,
 'campo_estasis':278,'juicio':87,'flota_protoss':72,'control_mental':371,'vortice':381,
 # 0.12: unidades nuevas (íconos de unidad de cmdicons = id de la unidad)
 'asedio_tanque':245,'laser_rafaga':8,'misiles_gemini':287,'cohetes_halo':58,'irradiar':9,'espora_acida':44,'esporas_dev':62,'crias_reina':40,'parasito':45,
 'plaga':46,'consumir':47,'interceptores':73,'escarabajo':85,'capacidad_esc':83,'rayo_arbitro':71,'campo_camuflaje':74,'maelstrom':63}
hechos=set();out={'hab':{},'otros':{}}
for h,n in HAB.items():
    if n not in hechos:
        xo,yo,w,hh,img,m=fr[n]
        im=Image.new('RGBA',(W,H),(6,6,4,255))
        for y in range(hh):
            for x in range(w):
                if m[y*w+x]:
                    r,g,b=P[img[y*w+x]]; im.putpixel((xo+x,yo+y),color(max(r,g,b))+(255,))
        im.resize((W*2,H*2),Image.NEAREST).save(os.path.join(SAL,f'{n}.webp'),lossless=True)
        hechos.add(n)
    out['hab'][h]=f'sc/{n}'
# ícono de los minerales (para las cartas): sprite del trozo de mineral
sp=Image.open(os.path.join(WWW,'assets/sprites/pk_mineral/a0.webp')).convert('RGBA')
c=Image.new('RGBA',(64,64),(6,10,16,255)); s=sp.resize((sp.width*2,sp.height*2),Image.NEAREST); c.alpha_composite(s,((64-s.width)//2,(64-s.height)//2)); c.save(os.path.join(SAL,'mineral.webp'),lossless=True)
out['otros']['oro_sc']='sc/mineral'
json.dump(out,open('/home/claude/sctools/iconos_sc.json','w'))
print(len(out['hab']),len(hechos))
