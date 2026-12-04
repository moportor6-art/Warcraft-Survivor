"""Íconos originales de Warcraft III (BTN*.blp) para habilidades, objetos, mejoras y personajes.
Los pasa a webp 64×64 en assets/iconos/ y escribe js/iconos-datos.js (id → archivo).
uso: python3 tools/iconos.py <datos War3.w3mod> <carpeta www>
"""
import json, os, sys
from PIL import Image

DATOS, WWW = sys.argv[1:3]
BTN = os.path.join(DATOS, 'ReplaceableTextures/CommandButtons')
SAL = os.path.join(WWW, 'assets/iconos')

HAB = {
    # unidades básicas
    'espadazo': 'BTNFootman', 'defensa': 'BTNDefend', 'golpe_escudo': 'BTNThickFur', 'fusil': 'BTNRifleman', 'rifles_largos': 'BTNDwarvenLongRifle',
    'granada': 'BTNFragmentationBombs', 'hachazo': 'BTNGrunt', 'fuerza_berserker': 'BTNBerserk', 'saqueo': 'BTNPillage', 'lanza_troll': 'BTNHeadhunter',
    'rabia_berserker': 'BTNHeadHunterBerserker', 'regen_trol': 'BTNRegenerate', 'garras': 'BTNGhoul', 'canibalizar': 'BTNCannibalize',
    'frenesi_necrofago': 'BTNGhoulFrenzy', 'rayo_oscuro': 'BTNNecromancer', 'levantar_muertos': 'BTNRaiseDeadOn', 'maldicion': 'BTNCripple',
    'flecha': 'BTNArcher', 'punteria': 'BTNMarksmanship', 'fusion_sombria': 'BTNShadowMeld', 'lanza_veneno': 'BTNDryad', 'abolir_magia': 'BTNDryadDispelMagic',
    'inmunidad': 'BTNGenericSpellImmunity',
    # Arthas
    'martillo_luz': 'BTNHammer', 'luz_sagrada': 'BTNHolyBolt', 'escudo_divino': 'BTNDivineIntervention', 'aura_devocion': 'BTNDevotion',
    'resurreccion': 'BTNResurrection', 'nova_sagrada': 'BTNHeal', 'martillo_justicia': 'BTNStormBolt', 'frostmourne': 'BTNFrostMourne',
    'espiral_muerte': 'BTNDeathCoil', 'pacto_muerte': 'BTNDeathPact', 'aura_profana': 'BTNUnholyAura', 'hendiente': 'BTNCleavingAttack',
    'animar_muertos': 'BTNAnimateDead', 'aura_escarcha': 'BTNFrost', 'roba_almas': 'BTNGhostOfKelThuzad',
    # Jaina, Muradin, Kael
    'arcano': 'BTNJaina', 'ventisca': 'BTNBlizzard', 'elemental_agua': 'BTNSummonWaterElemental', 'aura_brillo': 'BTNBrilliance', 'tele_masivo': 'BTNMassTeleport',
    'martillo_enano': 'BTNHeroMountainKing', 'martillo_tormenta': 'BTNStormBolt', 'atronar': 'BTNThunderClap', 'golpe_aturdidor': 'BTNBash', 'avatar': 'BTNAvatar',
    'bola_fuego': 'BTNFireBolt', 'ataque_llamas': 'BTNWallOfFire', 'destierro': 'BTNBanish', 'sifon': 'BTNManaDrain', 'fenix': 'BTNMarkOfFire',
    'llamas_viles': 'BTNIncinerate',
    # Grom, Thrall, Cairne, Rokhan
    'espada_orca': 'BTNHellScream', 'imagen_reflejada': 'BTNMirrorImage', 'golpe_critico': 'BTNCriticalStrike', 'viento_veloz': 'BTNWindWalkOn',
    'torbellino': 'BTNWhirlwind', 'torbellino_llamas': 'BTNChaosBlademaster', 'sangre_mannoroth': 'BTNChaosGrom', 'grito_libertad': 'BTNBattleRoar',
    'rayo': 'BTNHeroFarseer', 'cadena_relampagos': 'BTNChainLightning', 'espiritu_lobo': 'BTNSpiritWolf', 'vision_lejana': 'BTNFarSight', 'terremoto': 'BTNEarthquake',
    'totem': 'BTNHeroTaurenChieftain', 'onda_choque': 'BTNShockWave', 'pisoton': 'BTNWarStomp', 'aura_resistencia': 'BTNCommand', 'reencarnacion': 'BTNReincarnation',
    'lanza_vudu': 'BTNShadowHunter', 'ola_curativa': 'BTNHealingWave', 'maleficio': 'BTNHex', 'guardias_serpiente': 'BTNSerpentWard', 'gran_vudu': 'BTNBigBadVoodooSpell',
    'lanzas_rebote': 'BTNUpgradeMoonGlaive',
    # Plaga
    'rayo_escarcha': 'BTNFrostBolt', 'nova_escarcha': 'BTNGlacier', 'armadura_escarcha': 'BTNFrostArmor', 'ritual_oscuro': 'BTNDarkRitual',
    'muerte_descomposicion': 'BTNDeathAndDecay', 'garras_terror': 'BTNTichondrius', 'enjambre_carronero': 'BTNCarrionSwarm', 'sueno': 'BTNSleep',
    'aura_vampirica': 'BTNVampiricAura', 'infernal': 'BTNInfernal', 'pinzas': 'BTNHeroCryptLord', 'empalar': 'BTNImpale', 'caparazon': 'BTNThornShield',
    'escarabajos': 'BTNCarrionScarabs', 'langostas': 'BTNLocustSwarm', 'flecha_forestal': 'BTNSylvanusWindRunner', 'flecha_penetrante': 'BTNSearingArrows',
    'lamento': 'BTNBanshee', 'silencio': 'BTNSilence', 'flecha_negra': 'BTNTheBlackArrow', 'encanto': 'BTNPossession',
    # Elfos
    'gujas': 'BTNHeroDemonHunter', 'quemadura_mana': 'BTNManaBurn', 'inmolacion': 'BTNImmolationOn', 'evasion': 'BTNEvasion', 'metamorfosis': 'BTNMetamorphosis',
    'bola_caos': 'BTNOrbOfCorruption', 'forma_demonio': 'BTNEvilIllidan', 'juramento': 'BTNHeroDemonHunter', 'flecha_lunar': 'BTNPriestessOfTheMoon',
    'buho': 'BTNScout', 'flechas_abrasadoras': 'BTNSearingArrows', 'aura_fidelidad': 'BTNTrueShot', 'lluvia_estrellas': 'BTNStarFall',
    'flechas_penetrantes': 'BTNImprovedBows', 'ataque_natural': 'BTNKeeperOfTheGrove', 'raices': 'BTNEntanglingRoots', 'fuerza_naturaleza': 'BTNEnt',
    'aura_espinas': 'BTNThorns', 'tranquilidad': 'BTNTranquility', 'umbra': 'BTNHeroWarden', 'abanico': 'BTNFanOfKnives', 'golpe_sombra': 'BTNShadowStrike',
    'parpadeo': 'BTNBlink', 'venganza': 'BTNSpiritOfVengeance',
    # Taberna
    'flecha_naga': 'BTNNagaSeaWitch', 'flecha_bifurcada': 'BTNColdArrows', 'flechas_escarcha': 'BTNColdArrowsOn', 'escudo_mana': 'BTNNeutralManaShield',
    'tornado': 'BTNTornado', 'baston': 'BTNPandarenBrewmaster', 'nube_ebria': 'BTNStrongDrink', 'aliento_fuego': 'BTNBreathOfFire', 'sentido_ebrio': 'BTNDrunkenDodge',
    'division': 'BTNStormEarth&Fire', 'hachas_rexxar': 'BTNBeastMaster', 'oso': 'BTNGrizzlyBear', 'puercoespin': 'BTNQuillBeast', 'halcon': 'BTNWarEagle',
    'estampida': 'BTNStampede', 'hendidura': 'BTNPitLord', 'lluvia_fuego': 'BTNFire', 'aullido_terror': 'BTNHowlOfTerror', 'hendiente_abismo': 'BTNCleavingAttack',
    'portal_condenatorio': 'BTNDarkPortal', 'llave': 'BTNHeroTinker', 'cohetes': 'BTNClusterRockets', 'fabrica': 'BTNPocketFactory', 'ingenieria': 'BTNEngineeringUpgrade',
    'robo_goblin': 'BTNROBOGOBLIN', 'bola_lava': 'BTNHeroAvatarOfFlame', 'quemar_alma': 'BTNSoulBurn', 'engendro_lava': 'BTNLavaSpawn', 'incinerar': 'BTNIncinerateOn',
    'volcan': 'BTNVolcano', 'punetazo_ogro': 'BTNHeroAlchemist', 'bomba_acido': 'BTNAcidBomb', 'niebla_curativa': 'BTNHealingSpray', 'furia_quimica': 'BTNChemicalRage',
    'transmutar': 'BTNTransmute', 'cabezazo': 'BTNSheep', 'balido': 'BTNTaunt', 'lana_acero': 'BTNThickFur', 'rebano': 'BTNSheep', 'polimorfia': 'BTNPolymorph',
    # 0.4: unidades
    'espada_caballero': 'BTNKnight', 'carga_caballero': 'BTNAnimalWarTraining', 'barda': 'BTNSteelArmor', 'rayo_sagrado': 'BTNPriest', 'sanar': 'BTNHealOn',
    'fuego_interno': 'BTNInnerFireOn', 'misil_hechicera': 'BTNSorceress', 'ralentizar': 'BTNSlowOn', 'polimorfia_h': 'BTNPolymorph', 'martillo_grifo': 'BTNGryphonRider',
    'martillos_rebote': 'BTNStormHammer', 'vuelo_grifo': 'BTNGryphonAviary', 'espada_incursor': 'BTNRaider', 'red': 'BTNEnsnare', 'pillaje': 'BTNPillage',
    'rayo_chaman': 'BTNShaman', 'ansia_sangre': 'BTNBloodLustOn', 'escudo_relampago': 'BTNLightningShield', 'golpe_tauren': 'BTNTauren', 'pulverizar': 'BTNSmash',
    'piel_tauren': 'BTNResistantSkin', 'lanza_wyvern': 'BTNWyvernRider', 'armas_envenenadas': 'BTNEnvenomedSpear', 'vuelo_wyvern': 'BTNWyvern',
    'cuchilla_abom': 'BTNAbomination', 'nube_enfermedad': 'BTNPlagueCloud', 'rayo_banshee': 'BTNBanshee', 'maldicion_banshee': 'BTNCurseOn',
    'concha_antimagia': 'BTNAntiMagicShell', 'telarana_disparo': 'BTNCryptFiend', 'telarana': 'BTNWebOn', 'enterrarse': 'BTNCryptFiendBurrow',
    'garra_gargola': 'BTNGargoyle', 'forma_piedra': 'BTNStoneForm', 'vuelo_gargola': 'BTNObsidianStatue', 'guja_lunar': 'BTNHuntress', 'centinela': 'BTNSentinel',
    'zarpazo': 'BTNDruidOfTheClaw', 'rejuvenecer': 'BTNRejuvenation', 'forma_oso': 'BTNBearForm', 'rayo_talon': 'BTNDruidOfTheTalon', 'ciclon': 'BTNCyclone',
    'fuego_feerico': 'BTNFaerieFireOn', 'forma_cuervo_d': 'BTNRavenForm', 'puno_gigante': 'BTNMountainGiant', 'piel_endurecida': 'BTNHardenedSkin', 'mofa': 'BTNTaunt',
    # 0.4: héroes de campaña y la Legión
    'martillo_uther': 'BTNHeroPaladin', 'lanza_garithos': 'BTNGarithos', 'carga_garithos': 'BTNAnimalWarTraining', 'aura_mando': 'BTNCommand',
    'grito_garithos': 'BTNBattleRoar', 'refuerzos': 'BTNCallToArms', 'ojo_arcano': 'BTNMedivh', 'explosion_arcana': 'BTNManaFlareOff', 'forma_cuervo': 'BTNRavenForm',
    'sabiduria_guardian': 'BTNTomeOfRetraining', 'portal_oscuro': 'BTNDarkPortal', 'explosion_vil': 'BTNIncinerate', 'vision_profeta': 'BTNCrystalBall',
    'hoja_akama': 'BTNAkama', 'paso_sombrio': 'BTNShadowPact', 'abanico_sombras': 'BTNFanOfKnives', 'sabiduria_ancestral': 'BTNAncestralSpirit',
    'espiritus_ashtongue': 'BTNSpiritOfVengeance', 'arco_shandris': 'BTNShandris', 'flecha_buscadora': 'BTNImpalingBolt', 'precision_centinela': 'BTNMarksmanship',
    'aura_tirador': 'BTNTrueShot', 'lluvia_flechas': 'BTNScatterRockets', 'fuego_vil_kj': 'BTNKiljaedin', 'nova_sombria': 'BTNAuraOfDarkness', 'aura_engano': 'BTNSoulGem',
    'legion_ardiente': 'BTNInfernalStone', 'tridente': 'BTNMannoroth', 'golpe_destructor': 'BTNCrushingWave', 'sangre_demonio': 'BTNBloodLustOn',
    'furia_destructor': 'BTNUnholyFrenzy', 'garra_profanador': 'BTNArchimonde', 'dedo_muerte': 'BTNDoom', 'aura_profanacion': 'BTNUnholyAura', 'tormenta_fuego': 'BTNFireRocks',
    'granja': 'BTNFarm',
}
OBJ = {'garras': 'BTNClawsOfAttack', 'anillo_prot': 'BTNRingGreen', 'botas': 'BTNBootsOfSpeed', 'anillo_regen': 'BTNRingSkull', 'periapto': 'BTNPeriapt',
       'mascara': 'BTNMaskOfDeath', 'orbe_fuego': 'BTNOrbOfFire', 'tomo': 'BTNTome', 'colgante': 'BTNPendantOfMana', 'talisman': 'BTNTalisman',
       'gema': 'BTNGem', 'medallon': 'BTNMedalionOfCourage', 'bolsa': 'BTNChestOfGold', 'cuerno': 'BTNHornOfCenarius'}
MEJ = {'vida': 'BTNPeriapt1', 'dano': 'BTNSteelMelee', 'arm': 'BTNHumanArmorUpThree', 'vel': 'BTNBoots', 'cd': 'BTNBrilliance', 'area': 'BTNOrbOfLightning',
       'xp': 'BTNTomeRed', 'oro': 'BTNGatherGold', 'iman': 'BTNAmulet', 'regen': 'BTNRegeneration', 'revivir': 'BTNAnkh', 'suerte': 'BTNMoonStone'}
# recogidos del suelo
OTROS = {'oro': 'BTNChestOfGold', 'cofre': 'BTNIcyTreasureBox', 'comida': 'BTNPotionGreenSmall', 'iman': 'BTNMagicLariet', 'oro_chico': 'BTNGoldRing'}

os.makedirs(SAL, exist_ok=True)
datos = {'hab': {}, 'obj': {}, 'mej': {}, 'otros': {}}
falta = []
for grupo, tabla in (('hab', HAB), ('obj', OBJ), ('mej', MEJ), ('otros', OTROS)):
    for k, n in tabla.items():
        src = os.path.join(BTN, n + '.blp')
        if not os.path.exists(src): falta.append(n); continue
        dst = os.path.join(SAL, n + '.webp')
        if not os.path.exists(dst):
            Image.open(src).convert('RGB').resize((64, 64), Image.LANCZOS).save(dst, quality=88)
        datos[grupo][k] = n
open(os.path.join(WWW, 'js/iconos-datos.js'), 'w', encoding='utf-8').write(
    '// Generado por tools/iconos.py: íconos originales de Warcraft III (assets/iconos/)\nconst ICONOS = ' + json.dumps(datos, separators=(',', ':')) + ';\n')
print('íconos:', len(os.listdir(SAL)), '· faltan:', falta)
