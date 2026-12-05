# Qué unidad de StarCraft dibuja cada "look" del juego
T='azul'; Z='morado'; P='amarillo'; EZ='rojo'; ET='naranja'; EP='turquesa'
LOOKS={
 # ── jugables: Terran ──
 'sc_marine':{'u':0,'color':T}, 'sc_murcielago':{'u':32,'color':T}, 'sc_medico':{'u':34,'color':T}, 'sc_buitre':{'u':2,'color':T},
 'sc_fantasma':{'u':1,'color':T}, 'sc_goliat':{'u':3,'sub':4,'color':T},
 # ── jugables: Zerg ──
 'sc_zergling':{'u':37,'color':Z}, 'sc_hidralisco':{'u':38,'color':Z}, 'sc_ultralisco':{'u':39,'color':Z}, 'sc_mutalisco':{'u':43,'color':Z,'aire':True},
 'sc_merodeador':{'u':103,'color':Z}, 'sc_plaga':{'u':50,'color':Z},
 # ── jugables: Protoss ──
 'sc_fanatico':{'u':65,'color':P}, 'sc_dragon':{'u':66,'color':P}, 'sc_alto_templario':{'u':67,'color':P}, 'sc_tetrico':{'u':61,'color':P},
 'sc_arconte':{'u':68,'color':P,'over':[135,136],'anims':{'Stand':['Walking'],'Walk':['Walking'],'Attack':['GndAttkRpt']}}, 'sc_corsario':{'u':60,'color':P,'aire':True},
 # ── 0.12: más unidades jugables ──
 'sc_tanque':{'u':5,'sub':6,'color':T}, 'sc_tanque_asedio':{'u':30,'sub':31,'color':T}, 'sc_espectro':{'u':8,'color':T,'aire':True}, 'sc_valkiria':{'u':58,'color':T,'aire':True},
 'sc_crucero':{'u':12,'color':T,'aire':True}, 'sc_nave_ciencia':{'u':9,'color':T,'aire':True},
 'sc_guardian':{'u':44,'color':Z,'aire':True}, 'sc_devorador':{'u':62,'color':Z,'aire':True}, 'sc_reina':{'u':45,'color':Z,'aire':True}, 'sc_profanador':{'u':46,'color':Z},
 'sc_portanaves':{'u':72,'color':P,'aire':True}, 'sc_interceptor':{'u':73,'color':P,'aire':True}, 'sc_atracador':{'u':83,'color':P}, 'sc_explorador':{'u':70,'color':P,'aire':True},
 'sc_arbitro':{'u':71,'color':P,'aire':True}, 'sc_arconte_oscuro':{'u':63,'color':P},
 # ── 0.12: más unidades jugables ──
 'sc_tanque':{'u':5,'sub':6,'color':T}, 'sc_espectro':{'u':8,'color':T,'aire':True}, 'sc_valkiria':{'u':58,'color':T,'aire':True},
 'sc_crucero':{'u':12,'color':T,'aire':True}, 'sc_nave_ciencia':{'u':9,'color':T,'aire':True},
 'sc_reina':{'u':45,'color':Z,'aire':True}, 'sc_guardian':{'u':44,'color':Z,'aire':True}, 'sc_devorador':{'u':62,'color':Z,'aire':True}, 'sc_profanador':{'u':46,'color':Z}, 'sc_tanque_asedio':{'u':30,'sub':31,'color':T},
 'sc_explorador':{'u':70,'color':P,'aire':True}, 'sc_atracador':{'u':83,'color':P}, 'sc_portanaves':{'u':72,'color':P,'aire':True}, 'sc_arbitro':{'u':71,'color':P,'aire':True},
 'sc_arconte_oscuro':{'u':63,'color':P,'over':[926,927],'anims':{'Stand':['Walking'],'Walk':['Walking'],'Attack':['GndAttkRpt'],'Spell':['CastSpell']}},
 'sc_interceptor':{'u':73,'color':P,'aire':True}, 'sc_plaga_aerea':{'u':47,'color':Z,'aire':True},
 # ── héroes ──
 'raynor':{'u':20,'color':'azul'}, 'raynor_buitre':{'u':19,'color':'azul'},
 'kerrigan':{'u':16,'color':'turquesa'}, 'reina_espadas':{'u':51,'color':'morado'},
 'sc_fenix':{'u':77,'color':P}, 'fenix_dragon':{'u':78,'color':P},
 'tassadar':{'u':79,'color':P}, 'tassadar_arconte':{'u':76,'color':P,'over':[135,136],'anims':{'Stand':['Walking'],'Walk':['Walking'],'Attack':['GndAttkRpt']}},
 'zeratul':{'u':75,'color':'morado'}, 'aldaris':{'u':87,'color':'amarillo'}, 'artanis':{'u':88,'color':'amarillo','aire':True}, 'raszagal':{'u':98,'color':'morado','aire':True},
 'stukov':{'u':100,'color':'blanco'}, 'stukov_inf':{'u':100,'color':'morado','tinte':(150,210,90,0.45)},
 'duran':{'u':99,'color':'amarillo'}, 'duran_plagado':{'u':104,'color':'morado','tinte':(170,120,220,0.35)},
 'duke':{'u':23,'sub':24,'color':'cafe'}, 'duke_asedio':{'u':25,'sub':26,'color':'cafe'},
 'mengsk':{'u':27,'color':'rojo','aire':True}, 'dugalle':{'u':102,'color':'blanco','aire':True},
 'cazador_asesino':{'u':53,'color':'naranja'}, 'torrasque':{'u':48,'color':'naranja'}, 'kukulza':{'u':55,'color':'naranja','aire':True},
 # ── enemigos: Zerg ──
 'z_zergling':{'u':37,'color':EZ}, 'z_hidra':{'u':38,'color':EZ}, 'z_ultra':{'u':39,'color':EZ}, 'z_cria':{'u':40,'color':EZ},
 'z_muta':{'u':43,'color':EZ,'aire':True}, 'z_guardian':{'u':44,'color':EZ,'aire':True}, 'z_reina':{'u':45,'color':EZ,'aire':True},
 'z_corruptor':{'u':46,'color':EZ}, 'z_plaga':{'u':50,'color':EZ}, 'z_merodeador':{'u':103,'color':EZ}, 'z_devorador':{'u':62,'color':EZ,'aire':True},
 'z_superamo':{'u':42,'color':EZ,'aire':True}, 'z_zangano':{'u':41,'color':EZ},
 # ── enemigos: Terran ──
 't_marine':{'u':0,'color':ET}, 't_murcielago':{'u':32,'color':ET}, 't_fantasma':{'u':1,'color':ET}, 't_buitre':{'u':2,'color':ET},
 't_goliat':{'u':3,'sub':4,'color':ET}, 't_espectro':{'u':8,'color':ET,'aire':True}, 't_valkiria':{'u':58,'color':ET,'aire':True},
 't_medico':{'u':34,'color':ET}, 't_tanque':{'u':5,'sub':6,'color':ET}, 't_vce':{'u':7,'color':ET}, 't_crucero':{'u':12,'color':ET,'aire':True},
 # ── enemigos: Protoss ──
 'p_fanatico':{'u':65,'color':EP}, 'p_dragon':{'u':66,'color':EP}, 'p_templario':{'u':67,'color':EP}, 'p_tetrico':{'u':61,'color':EP},
 'p_arconte':{'u':68,'color':EP,'over':[135,136],'anims':{'Stand':['Walking'],'Walk':['Walking'],'Attack':['GndAttkRpt']}},
 'p_explorador':{'u':70,'color':EP,'aire':True}, 'p_reaver':{'u':83,'color':EP}, 'p_corsario':{'u':60,'color':EP,'aire':True}, 'p_sonda':{'u':64,'color':EP},
 'p_arbitro':{'u':71,'color':EP,'aire':True}, 'p_transporte':{'u':72,'color':EP,'aire':True},
 # ── jefes (los que no son ya un look) ──
 'el_devorador':{'u':54,'color':'naranja'}, 'alan_schezar':{'u':17,'sub':18,'color':'naranja'}, 'tom_kazansky':{'u':21,'color':'naranja','aire':True},
 'yggdrasill':{'u':57,'color':'rojo','aire':True}, 'mojo':{'u':80,'color':'turquesa','aire':True}, 'gantrithor':{'u':82,'color':'amarillo','aire':True},
 'matriarca':{'u':49,'color':'rojo','aire':True}, 'warbringer':{'u':81,'color':'turquesa'}, 'danimoth':{'u':86,'color':'turquesa','aire':True},
 'gui_montag':{'u':10,'color':'naranja'}, 'norad':{'u':29,'color':'rojo','aire':True}, 'hyperion':{'u':28,'color':'azul','aire':True},
 'cerebrado':{'u':151,'color':'rojo','ancla':0}, 'daggoth':{'u':152,'color':'morado','ancla':0},
 'supermente':{'u':147,'color':'rojo','ancla':0,'anims':{'Stand':['Built','Init']}},
 'crisalida':{'u':150,'color':'rojo','ancla':0},
 # ── invocaciones ──
 'mina_arana':{'u':13,'color':T}, 'sc_interceptor':{'u':73,'color':P,'aire':True}, 'sc_scarab':{'u':85,'color':P},
 # ── fauna (ovejas de StarCraft) ──
 'rhynadon':{'u':89,'color':None}, 'bengalas':{'u':90,'color':None}, 'ragnasaurio':{'u':95,'color':None}, 'kakaru':{'u':94,'color':None,'aire':True},
 'ursadon':{'u':96,'color':None}, 'scantid':{'u':93,'color':None},
}
# ── efectos y proyectiles (una animación "Stand") ──
FX={
 'scm_granada':532,'scm_misil':529,'scm_gemini':528,'scm_dragon':523,'scm_glave':511,'scm_hks':521,'scm_yamato':541,'scm_fotones':524,
 'scm_acido':509,'scm_puke':962,'scm_parasito':516,'scm_halo':965,'scm_espora':515,'scm_neutron':964,'scm_bengala':532,
 'fx_tspark':527,'fx_zspark':504,'fx_pspark':519,'fx_ecahit':530,'fx_explo_s':213,'fx_explo_l':214,'fx_explo_x':215,'fx_nuke':318,
 'fx_tormenta':525,'fx_enjambre':337,'fx_red':951,'fx_ensnare':383,'fx_mael':998,'fx_curar_sc':970,'fx_flash':977,'fx_llama':421,
 'fx_psaexplo':444,'fx_emshit':547,'fx_recall':391,'fx_zsangre':10,'fx_zaire':58,'fx_hkexplo':427,'fx_explo2':425,'fx_dblexp':426,
 'fx_yamato':543,'fx_hongo':533,'fx_consume':517,'fx_sporehit':512,'fx_ebbcloud':387,'fx_esfhit':364,'fx_eldfire':362,
 # (0.13.1) auditoría: láseres del Crucero y del Espectro, rayo del Arconte, púas del Merodeador, Irradiar, Retroalimentación, Vorágine
 'scm_laser':534,'scm_laser_w':535,'fx_emsbeam':549,'scm_espina':961,'fx_irradiar':380,'fx_retro':980,'fx_maelhit':998,'fx_emp':555,'fx_zdvhit':963,
}
for k,im in FX.items(): LOOKS[k]={'im':im,'fx':True,'color':None,'ancla':0}
LOOKS['fx_tormenta']['isc']='SpecialState2'
# ── recogidos y objetivos de misión ──
for k,u in {'pk_mineral':220,'pk_disco':218,'pk_khaydarin':219,'pk_gas':222,'pk_uraj':128,'pk_khalis':129,'emisor':217,'baliza':194}.items():
    LOOKS[k]={'u':u,'color':'rojo','ancla':0,'quitar':('Death',)}
