// Renderiza los modelos de Warcraft III a hojas de sprites (webp) para el juego.
// uso: node hacer_sprites.cjs <carpeta www del juego> [id ...]
const { chromium } = require('/home/claude/pw/node_modules/playwright');
const fs = require('fs'), path = require('path');
const srv = require('./servidor.cjs');
const WWW = process.argv[2];
const SOLO = process.argv.slice(3);
const S = +process.env.S || 1;   // (0.13.1) S=2: el doble de resolución (con W3HD=carpeta del mod 9thRelease, Warcraft HD)
// color de equipo: 0 rojo · 1 azul · 2 turquesa · 3 morado · 4 amarillo · 5 naranja · 6 verde · 8 gris · 11 marrón
const H = 1, O = 0, U = 3, E = 2, T = 5, EN = 8, DE = 6;
const LISTA = {
  // unidades
  soldado: ['Units/Human/Footman/Footman.mdx', H], fusilero: ['Units/Human/Rifleman/Rifleman.mdx', H],
  grunt: ['Units/Orc/Grunt/Grunt.mdx', O], cazador: ['Units/Orc/HeadHunter/HeadHunter.mdx', O],
  necrofago: ['Units/Undead/Ghoul/Ghoul.mdx', U], necromante: ['Units/Undead/Necromancer/Necromancer.mdx', U],
  arquera: ['Units/NightElf/Archer/Archer.mdx', E], driada: ['Units/NightElf/Dryad/Dryad.mdx', E],
  // héroes y sus formas
  arthas_paladin: ['Units/Human/Arthas/Arthas.mdx', H], arthas_supremo: ['Units/Human/HeroPaladin/HeroPaladin.mdx', 4],
  arthas_dk: ['Units/Undead/EvilArthas/UndeadArthas.mdx', U], rey_exanime: ['Doodads/Cinematic/LichKing/LichKing.mdx', U],
  jaina: ['Units/Human/Jaina/Jaina.mdx', H], muradin: ['Units/Human/Muradin/Muradin.mdx', H],
  kael: ['Units/Human/Kael/Kael.mdx', H], kael_vil: ['Units/Human/HeroBloodElf/HeroBloodElf.mdx', DE],
  grom: ['Units/Orc/Hellscream/Hellscream.mdx', O], grom_sangre: ['Units/Demon/ChaosHellscream/ChaosHellscream.mdx', O],
  thrall: ['Units/Orc/Thrall/Thrall.mdx', O], cairne: ['Units/Orc/HeroTaurenChieftain/HeroTaurenChieftain.mdx', O],
  rokhan: ['Units/Orc/HeroShadowHunter/HeroShadowHunter.mdx', O],
  kelthuzad_vivo: ['Units/Undead/Necromancer/Necromancer.mdx', U], kelthuzad: ['Units/Undead/Kelthuzad/Kelthuzad.mdx', U],
  tichondrius: ['Units/Undead/Tichondrius/Tichondrius.mdx', U], anubarak: ['Units/Undead/Anubarak/Anubarak.mdx', U],
  sylvanas_viva: ['Units/Creeps/SylvanusWindrunner/SylvanusWindrunner.mdx', U], sylvanas_banshee: ['Units/Creeps/BansheeRanger/BansheeRanger.mdx', U],
  sylvanas_oscura: ['Units/Undead/EvilSylvanas/EvilSylvanas.mdx', U],
  illidan: ['Units/NightElf/HeroDemonHunter/HeroDemonHunter.mdx', E], illidan_demonio: ['Units/NightElf/EvilIllidan/IllidanEvil.mdx', E],
  tyrande: ['Units/NightElf/HeroMoonPriestess/HeroMoonPriestess.mdx', E], malfurion: ['Units/NightElf/MalFurion/MalFurion.mdx', E],
  maiev: ['Units/NightElf/Maiev/Maiev.mdx', E],
  vashj: ['Units/Naga/LadyVashj/LadyVashj.mdx', T], chen: ['Units/Creeps/PandarenBrewmaster/PandarenBrewmaster.mdx', T],
  rexxar: ['Units/Other/Rexxar/Rexxar.mdx', T], magtheridon: ['Units/Demon/HeroPitLord/HeroPitLord.mdx', T],
  tinker: ['Units/Creeps/HeroTinker/HeroTinker.mdx', T], tinker_robot: ['Units/Creeps/HeroTinkerRobot/HeroTinkerRobot.mdx', T],
  firelord: ['Units/Creeps/HeroFlameLord/HeroFlameLord.mdx', T], alquimista: ['Units/Creeps/HEROGoblinALCHEMIST/HEROGoblinALCHEMIST.mdx', T],
  // enemigos
  kobold: ['Units/Creeps/Kobold/Kobold.mdx', EN], gnoll: ['Units/Creeps/Gnoll/Gnoll.mdx', EN], gnoll_arq: ['Units/Creeps/GnollArcher/GnollArcher.mdx', EN],
  lobo: ['Units/Creeps/TimberWolf/TimberWolf.mdx', EN], murloc: ['Units/Creeps/Murloc/Murloc.mdx', EN], bandido: ['Units/Creeps/Bandit/Bandit.mdx', EN],
  ogro: ['Units/Creeps/Ogre/Ogre.mdx', EN], zombi: ['Units/Creeps/Zombie/Zombie.mdx', EN], esqueleto: ['Units/Undead/Skeleton/Skeleton.mdx', EN],
  acolito: ['Units/Undead/Acolyte/Acolyte.mdx', EN], abominacion: ['Units/Undead/Abomination/Abomination.mdx', EN], gargola: ['Units/Undead/Gargoyle/Gargoyle.mdx', EN],
  arana_cripta: ['Units/Undead/CryptFiend/CryptFiend.mdx', EN], satiro: ['Units/Creeps/Satyr/Satyr.mdx', EN], satiro_br: ['Units/Creeps/SatyrTrickster/SatyrTrickster.mdx', EN],
  furbolg: ['Units/Creeps/Furbolg/Furbolg.mdx', EN], centauro: ['Units/Creeps/CentaurArcher/CentaurArcher.mdx', EN], cazador_vil: ['Units/Demon/felhound/felhound.mdx', DE],
  nerubiano: ['Units/Creeps/Nerubian/Nerubian.mdx', EN], wendigo: ['Units/Creeps/Wendigo/Wendigo.mdx', EN], lobo_escarcha: ['Units/Creeps/WhiteWolf/WhiteWolf.mdx', EN],
  gigante: ['Units/NightElf/MountainGiant/MountainGiant.mdx', EN], wyrm: ['Units/Undead/FrostWyrm/FrostWyrm.mdx', EN], guardia_vil: ['Units/Demon/Felgaurd/Felgaurd.mdx', DE],
  infernal: ['Units/Demon/Infernal/Infernal.mdx', DE], apocaliptico: ['Units/Demon/DoomGuard/DoomGuard.mdx', DE], archimonde: ['Units/Demon/Warlock/Warlock.mdx', DE],
  // jefes con modelo propio
  hogger: ['Units/Creeps/GnollOverSeer/GnollOverSeer.mdx', EN], rey_murloc: ['Units/Creeps/MurlocMutant/MurlocMutant.mdx', EN], jefe_ogro: ['Units/Creeps/OgreLord/OgreLord.mdx', EN],
  ursa: ['Units/Creeps/FurbolgElder/FurbolgElder.mdx', EN], khan: ['Units/Creeps/CentaurKhan/CentaurKhan.mdx', EN], mannoroth: ['Units/Demon/Mannoroth/Mannoroth.mdx', DE],
  azgalor: ['Units/Demon/Pitlord/Pitlord.mdx', DE], rey_nerub: ['Units/Creeps/NerubianSpiderLord/NerubianSpiderLord.mdx', EN], wendigo_rey: ['Units/Creeps/WendigoShaman/WendigoShaman.mdx', EN],
  // invocaciones
  el_agua: ['Units/Human/WaterElemental/WaterElemental.mdx', H], fenix: ['Units/Human/Phoenix/Phoenix.mdx', H], lobo_esp: ['Units/Orc/Spiritwolf/Spiritwolf.mdx', O],
  serpiente: ['Units/Orc/SerpentWard/SerpentWard.mdx', O], escarabajo: ['Units/Undead/Scarab/Scarab.mdx', U], treant: ['Units/NightElf/Ent/Ent.mdx', E],
  vengadora: ['Units/NightElf/Vengeance/Vengeance.mdx', E], espiritu_venganza: ['Units/NightElf/SpiritOfVengeance/SpiritOfVengeance.mdx', E],
  panda: ['Units/Creeps/StormPandarenBrewmaster/StormPandarenBrewmaster.mdx', T], panda_tierra: ['Units/Creeps/EarthPandarenBrewmaster/EarthPandarenBrewmaster.mdx', T], panda_fuego: ['Units/Creeps/FirePandarenBrewmaster/FirePandarenBrewmaster.mdx', T],
  oso: ['Units/Creeps/GrizzlyBear/GrizzlyBear.mdx', T], puercoespin: ['Units/Creeps/QuillBeast/QuillBeast.mdx', T], goblin_mec: ['Units/Creeps/GoblinSapper/GoblinSapper.mdx', T],
  engendro: ['Units/Creeps/LavaSpawn/LavaSpawn.mdx', T], arquero_esq: ['Units/Creeps/SkeletonArcher/SkeletonArcher.mdx', U], alma: ['Units/Undead/Shade/Shade.mdx', U],
  // la oveja
  oveja: ['Units/Critters/Sheep/Sheep.mdx', EN], oveja_voladora: ['Units/Critters/FlyingSheep/FlyingSheep.mdx', EN],
  // unidades básicas (0.4): 4 más por raza
  caballero: ['Units/Human/Knight/Knight.mdx', H], sacerdote: ['Units/Human/Priest/Priest.mdx', H],
  hechicera: ['Units/Human/Sorceress/Sorceress.mdx', H], jinete_grifo: ['Units/Human/GryphonRider/GryphonRider.mdx', H],
  incursor: ['Units/Orc/Wolfrider/Wolfrider.mdx', O], chaman: ['Units/Orc/Shaman/Shaman.mdx', O],
  tauren: ['Units/Orc/Tauren/Tauren.mdx', O], jinete_wyvern: ['Units/Orc/WyvernRider/WyvernRider.mdx', O],
  abominacion_j: ['Units/Undead/Abomination/Abomination.mdx', U], banshee: ['Units/Undead/Banshee/Banshee.mdx', U],
  demonio_cripta: ['Units/Undead/CryptFiend/CryptFiend.mdx', U], gargola_j: ['Units/Undead/Gargoyle/Gargoyle.mdx', U],
  cazadora: ['Units/NightElf/Huntress/Huntress.mdx', E], druida_garra: ['Units/NightElf/DruidOfTheClaw/DruidoftheClaw.mdx', E],
  druida_talon: ['Units/NightElf/DruidOfTheTalon/DruidoftheTalon.mdx', E], gigante_j: ['Units/NightElf/MountainGiant/MountainGiant.mdx', E],
  // héroes de campaña (0.4) y la Legión
  uther: ['Units/Human/Uther/Uther.mdx', H], garithos: ['Units/Creeps/LordGarithos/LordGarithos.mdx', H], medivh: ['Units/Creeps/Medivh/Medivh.mdx', H],
  akama: ['Units/Other/DranaiAkama/DranaiAkama.mdx', E], shandris: ['Units/NightElf/Shandris/Shandris.mdx', E],
  kiljaeden: ['Units/Demon/Kiljaeden/Kiljaeden.mdx', DE],
  // 0.5: enemigos y jefes nuevos (nagas, trols, arpías, dragones, elementales…)
  naga_mirmidon: ['Units/Naga/NagaMyrmidon/NagaMyrmidon.mdx', EN], naga_sirena: ['Units/Naga/NagaSiren/NagaSiren.mdx', EN],
  draco_presa: ['Units/Naga/SnapDragon/SnapDragon.mdx', EN], murgul: ['Units/Creeps/MurgulReaver/MurgulReaver.mdx', EN],
  guardia_real: ['Units/Naga/NagaRoyalGuard/NagaRoyalGuard.mdx', EN], gigante_mar: ['Units/Creeps/SeaGiant/SeaGiant.mdx', EN],
  troll_bosque: ['Units/Creeps/ForestTroll/ForestTroll.mdx', EN], troll_sacerdote: ['Units/Creeps/ForestTrollShadowPriest/ForestTrollShadowPriest.mdx', EN],
  troll_oscuro: ['Units/Creeps/DarkTroll/DarkTroll.mdx', EN], troll_hielo: ['Units/Creeps/IceTroll/IceTroll.mdx', EN],
  troll_oscuro_sac: ['Units/Creeps/DarkTrollShadowPriest/DarkTrollShadowPriest.mdx', EN],
  arpia: ['Units/Creeps/Harpy/Harpy.mdx', EN], arpia_bruja: ['Units/Creeps/HarpyWitch/HarpyWitch.mdx', EN], reina_arpia: ['Units/Creeps/HarpyQueen/HarpyQueen.mdx', EN],
  jabaespin: ['Units/Creeps/RazorMane/RazorMane.mdx', EN], jefe_jabaespin: ['Units/Creeps/RazorManeChief/RazorManeChief.mdx', EN], hidra: ['Units/Creeps/Hydra/Hydra.mdx', EN],
  dragonet_verde: ['Units/Creeps/GreenDragonWelp/GreenDragonWelp.mdx', EN], dragonet_rojo: ['Units/Creeps/RedDragonWelp/RedDragonWelp.mdx', EN],
  dragonet_negro: ['Units/Creeps/BlackDragonWelp/BlackDragonWelp.mdx', EN], dracoide: ['Units/Creeps/DragonSpawnPurple/DragonSpawnPurple.mdx', EN],
  dracoide_azul: ['Units/Creeps/DragonSpawnBlue/DragonSpawnBlue.mdx', EN], dragon_verde: ['Units/Creeps/GreenDragon/GreenDragon.mdx', EN],
  dragon_rojo: ['Units/Creeps/RedDragon/RedDragon.mdx', EN], dragon_negro: ['Units/Creeps/BlackDragon/BlackDragon.mdx', EN],
  dragon_abisal: ['Units/Creeps/NetherDragon/NetherDragon.mdx', EN], dragon_azul: ['Units/Creeps/AzureDragon/AzureDragon.mdx', EN],
  golem_roca: ['Units/Creeps/RockGolem/RockGolem.mdx', EN], golem_hierro: ['Units/Creeps/IronGolem/IronGolem.mdx', EN], golem_granito: ['Units/Creeps/GolemStatue/GolemStatue.mdx', EN],
  limo: ['Units/Creeps/SludgeMonster/SludgeMonster.mdx', EN], elemental_mar: ['Units/Creeps/SeaElemental/SeaElemental.mdx', EN], revenant: ['Units/Creeps/Revenant/Revenant.mdx', EN],
  mago_kirin: ['Units/Creeps/HumanMage/HumanMage.mdx', EN], antonidas: ['Units/Human/HeroArchMage/HeroArchMage.mdx', 1],
  abisal: ['Units/Creeps/VoidWalker/VoidWalker.mdx', EN], acechador_vil: ['Units/Creeps/felstalkerPurple/felstalkerPurple.mdx', DE],
  orco_vil: ['Units/Demon/ChaosGrunt/ChaosGrunt.mdx', DE], osolechuza: ['Units/Creeps/Owlbear/Owlbear.mdx', EN], sin_rostro: ['Units/Creeps/FacelessOne/FacelessOne.mdx', EN],
  // formas de la Polimorfia y del Maleficio
  rana: ['Units/Critters/Frog/Frog.mdx', EN],
  // modo Sheep Tag: la granja que construyen las ovejas
  granja: ['Buildings/Human/Farm/Farm.mdx', 1, '^stand$|^death$'],
  // 0.6: efectos de hechizos (una dirección), proyectiles (5 direcciones) y órbitas originales
  fx_llamas: ['Abilities/Spells/Human/FlameStrike/FlameStrike1.mdx', EN, '^birth$', { n: 14, dirs: [-90] }],
  fx_atronar: ['Abilities/Spells/Human/Thunderclap/ThunderclapCaster.mdx', EN, '^stand$', { n: 10, dirs: [-90] }],
  fx_pisoton: ['Abilities/Spells/Orc/WarStomp/WarStompCaster.mdx', EN, '^stand$', { n: 10, dirs: [-90] }],
  fx_nova_hielo: ['Abilities/Spells/Undead/FrostNova/FrostNovaTarget.mdx', EN, '^birth$', { n: 10, dirs: [-90] }],
  fx_raices: ['Abilities/Spells/NightElf/EntanglingRoots/EntanglingRootsTarget.mdx', EN, '^birth$', { n: 8, dirs: [-90] }],
  fx_nivel: ['Abilities/Spells/Other/Levelup/Levelupcaster.mdx', EN, '^stand$', { n: 12, dirs: [-90] }],
  fx_curar: ['Abilities/Spells/Human/Heal/HealTarget.mdx', EN, '^birth$', { n: 10, dirs: [-90] }],
  fx_resurreccion: ['Abilities/Spells/Human/Resurrect/Resurrectcaster.mdx', EN, '^birth$', { n: 12, dirs: [-90] }],
  fx_inmolacion: ['Abilities/Spells/NightElf/Immolation/ImmolationTarget.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  m_flecha: ['Abilities/Weapons/Arrow/ArrowMissile.mdx', EN, '^stand$', { n: 4 }], m_fuego: ['Abilities/Weapons/FireBallMissile/FireBallMissile.mdx', EN, '^stand$', { n: 4 }],
  m_escarcha: ['Abilities/Weapons/LichMissile/LichMissile.mdx', EN, '^stand$', { n: 4 }], m_arcano: ['Abilities/Weapons/SorceressMissile/SorceressMissile.mdx', EN, '^stand$', { n: 4 }],
  m_rayo: ['Abilities/Weapons/FarseerMissile/FarseerMissile.mdx', EN, '^stand$', { n: 4 }], m_lanza: ['Abilities/Weapons/huntermissile/huntermissile.mdx', EN, '^stand', { n: 4 }],
  m_vudu: ['Abilities/Weapons/ShadowHunterMissile/ShadowHunterMissile.mdx', EN, '^stand', { n: 4 }], m_oscuro: ['Abilities/Weapons/NecromancerMissile/NecromancerMissile.mdx', EN, '^stand$', { n: 4 }],
  m_caos: ['Abilities/Weapons/DemonHunterMissile/DemonHunterMissile.mdx', EN, '^stand$', { n: 4 }], m_lunar: ['Abilities/Weapons/MoonPriestessMissile/MoonPriestessMissile.mdx', EN, '^stand$', { n: 4 }],
  m_natural: ['Abilities/Weapons/KeeperGroveMissile/KeeperGroveMissile.mdx', EN, '^stand$', { n: 4 }], m_martillo: ['Abilities/Weapons/GryphonRiderMissile/GryphonRiderMissile.mdx', EN, '^stand$', { n: 4 }],
  m_veneno: ['Abilities/Weapons/PoisonArrow/PoisonArrowMissile.mdx', EN, '^stand$', { n: 4 }], m_guja: ['Abilities/Weapons/GlaiveMissile/GlaiveMissile.mdx', EN, '^stand$', { n: 6 }],
  m_espiral: ['Abilities/Spells/Undead/DeathCoil/DeathCoilMissile.mdx', EN, '^birth$', { n: 6 }], m_lava: ['Abilities/Weapons/LordofFlameMissile/LordofFlameMissile.mdx', EN, '^stand$', { n: 4 }],
  m_acido: ['Abilities/Weapons/ChimaeraAcidMissile/ChimaeraAcidMissile.mdx', EN, '^stand$', { n: 4 }], m_banshee: ['Abilities/Weapons/BansheeMissile/BansheeMissile.mdx', EN, '^stand$', { n: 4 }],
  m_flecha_fria: ['Abilities/Weapons/ColdArrow/ColdArrowMissile.mdx', EN, '^stand$', { n: 4 }], m_flecha_fuego: ['Abilities/Weapons/SearingArrow/SearingArrowMissile.mdx', EN, '^stand$', { n: 4 }],
  m_sagrado: ['Abilities/Weapons/PriestMissile/PriestMissile.mdx', EN, '^stand$', { n: 4 }], m_naga: ['Abilities/Weapons/NagaArrowMissile/NagaArrowMissile.mdx', EN, '^stand$', { n: 4 }],
  m_hacha: ['Abilities/Weapons/Axe/AxeMissile.mdx', EN, '^stand$', { n: 4 }], m_wyvern: ['Abilities/Weapons/WyvernSpear/WyvernSpearMissile.mdx', EN, '^stand$', { n: 4 }],
  m_cripta: ['Abilities/Weapons/CryptFiendMissile/CryptFiendMissile.mdx', EN, '^stand$', { n: 4 }], m_talon: ['Abilities/Weapons/DruidoftheTalonMissile/DruidoftheTalonMissile.mdx', EN, '^stand$', { n: 4 }],
  m_martillo_tormenta: ['Abilities/Spells/Human/StormBolt/StormBoltMissile.mdx', EN, '^birth$', { n: 6 }], m_vil: ['Abilities/Weapons/IllidanMissile/IllidanMissile.mdx', EN, '^stand$', { n: 4 }],
  o_buho: ['Units/NightElf/Owl/Owl.mdx', E], o_halcon: ['Units/Creeps/WarEagle/WarEagle.mdx', EN], o_langosta: ['Units/Undead/Locust/locust.mdx', U],
  // (0.13.1) efectos que faltaban: novas, áreas, curas, ondas, auras, rayos y proyectiles de enemigos
  fx_disipar: ['Abilities/Spells/Human/DispelMagic/DispelMagicTarget.mdx', EN, '^birth$', { n: 10, dirs: [-90] }],
  fx_teleporte: ['Abilities/Spells/Human/MassTeleport/MassTeleportCaster.mdx', EN, '^stand$', { n: 12, dirs: [-90] }],
  fx_aullido: ['Abilities/Spells/Other/HowlOfTerror/HowlCaster.mdx', EN, '^birth$', { n: 10, dirs: [-90] }],
  fx_abanico: ['Abilities/Spells/NightElf/FanOfKnives/FanOfKnivesCaster.mdx', EN, '^birth - 1$', { n: 10, dirs: [-90] }],
  fx_maldicion: ['Abilities/Spells/Undead/Curse/CurseTarget.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  fx_destierro: ['Abilities/Spells/Human/Banish/BanishTarget.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  fx_polimorfia: ['Abilities/Spells/Human/Polymorph/PolyMorphTarget.mdx', EN, '^birth$', { n: 12, dirs: [-90] }],
  fx_sueno: ['Abilities/Spells/Undead/Sleep/SleepTarget.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  fx_silencio: ['Abilities/Spells/Other/Silence/SilenceAreaBirth.mdx', EN, '^birth$', { n: 8, dirs: [-90] }],
  fx_estrellas: ['Abilities/Spells/NightElf/Starfall/StarfallTarget.mdx', EN, '^birth$', { n: 12, dirs: [-90] }],
  fx_ebrio: ['Abilities/Spells/Other/StrongDrink/BrewmasterTarget.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  fx_estampida: ['Abilities/Spells/Other/Stampede/StampedeMissile.mdx', EN, '^stand$', { n: 6, dirs: [-90] }],
  fx_cohete: ['Abilities/Spells/Other/TinkerRocket/TinkerRocketMissile.mdx', EN, '^death$', { n: 10, dirs: [-90] }],
  fx_ralentizar: ['Abilities/Spells/Human/Slow/SlowTarget.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  fx_feerico: ['Abilities/Spells/NightElf/FaerieFire/FaerieFireTarget.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  fx_mortero: ['Abilities/Weapons/Mortar/MortarMissile.mdx', EN, '^death$', { n: 10, dirs: [-90] }],
  fx_rifle: ['Abilities/Weapons/Rifle/RifleImpact.mdx', EN, '^birth$', { n: 6, dirs: [-90] }],
  fx_ola_curativa: ['Abilities/Spells/Orc/HealingWave/HealingWaveTarget.mdx', EN, '^birth$', { n: 10, dirs: [-90] }],
  fx_rejuvenecer: ['Abilities/Spells/NightElf/Rejuvenation/RejuvenationTarget.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  fx_tranquilidad: ['Abilities/Spells/NightElf/Tranquility/TranquilityTarget.mdx', EN, '^stand$', { n: 10, dirs: [-90] }],
  fx_ritual: ['Abilities/Spells/Undead/DarkRitual/DarkRitualTarget.mdx', EN, '^birth$', { n: 10, dirs: [-90] }],
  fx_niebla: ['Abilities/Spells/Other/HealingSpray/HealBottleMissile.mdx', EN, '^death$', { n: 8, dirs: [-90] }],
  fx_empalar: ['Abilities/Spells/Undead/Impale/ImpaleHitTarget.mdx', EN, '^birth$', { n: 10, dirs: [-90] }],
  fx_tornado: ['Abilities/Spells/Other/Tornado/Tornado.mdx', EN, '^stand$', { n: 12, dirs: [-90] }],
  fx_escudo_rayo: ['Abilities/Spells/Orc/LightningShield/LightningShieldTarget.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  fx_terremoto: ['Abilities/Spells/Orc/EarthQuake/EarthQuakeTarget.mdx', EN, '^birth$', { n: 8, dirs: [-90] }],
  fx_muerte_desc: ['Abilities/Spells/Undead/DeathandDecay/DeathandDecayTarget.mdx', EN, '^stand$', { n: 10, dirs: [-90] }],
  fx_nube_enf: ['Units/Undead/PlagueCloud/PlagueCloudTarget.mdx', EN, '', { n: 8, dirs: [-90] }],
  fx_aura_profana: ['Abilities/Spells/Undead/UnholyAura/UnholyAura.mdx', EN, '', { n: 8, dirs: [-90] }],
  fx_quemadura: ['Abilities/Spells/NightElf/ManaBurn/ManaBurnTarget.mdx', EN, '^birth$', { n: 8, dirs: [-90] }],
  fx_quemar_alma: ['Abilities/Spells/Other/SoulBurn/SoulBurnbuff.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  fx_rayo_golpe: ['Abilities/Weapons/Bolt/BoltImpact.mdx', EN, '^stand$', { n: 8, dirs: [-90] }],
  m_onda: ['Abilities/Spells/Orc/Shockwave/ShockwaveMissile.mdx', EN, '^stand$', { n: 4 }],
  m_enjambre: ['Abilities/Spells/Undead/CarrionSwarm/CarrionSwarmMissile.mdx', EN, '^stand$', { n: 4 }],
  m_aliento: ['Abilities/Spells/Other/BreathOfFire/BreathOfFireMissile.mdx', EN, '^birth$', { n: 4 }],
  m_negro: ['Abilities/Weapons/BlackKeeperMissile/BlackKeeperMissile.mdx', EN, '^stand$', { n: 4 }],
  m_wyrm: ['Abilities/Weapons/FrostWyrmMissile/FrostWyrmMissile.mdx', EN, '^birth$', { n: 4 }],
  m_snap: ['Abilities/Weapons/snapMissile/snapMissile.mdx', EN, '^stand$', { n: 4 }],
  m_mar: ['Abilities/Weapons/SeaElementalMissile/SeaElementalMissile.mdx', EN, '^birth$', { n: 4 }],
  m_dragon_verde: ['Abilities/Weapons/GreenDragonMissile/GreenDragonMissile.mdx', EN, '^birth$', { n: 4 }],
  // cinemáticas de destino (personajes y objetos de escena; el 3.er dato filtra las animaciones)
  medico_brujo: ['Units/Orc/WitchDoctor/WitchDoctor.mdx', O],
  frostmourne: ['Buildings/Other/Frostmourne/Frostmourne.mdx', EN, '^stand third$|^death$'],
  fuente_sangre: ['Buildings/Other/FountainOfLifeBlood/FountainOfLifeBlood.mdx', EN, '^stand$'],
  pozo_sol: ['Doodads/Cinematic/SunWell/SunWell.mdx', EN, '^stand'],
};
srv(8766, async () => {
  const out = path.join(WWW, 'assets/sprites'); fs.mkdirSync(out, { recursive: true });
  const metaF = path.join(WWW, 'js/sprites-datos.js');
  let META = {};
  try { META = JSON.parse(fs.readFileSync(metaF, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')); } catch (e) { /* nuevo */ }
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 512 * S, height: 512 * S } });
  p.on('pageerror', e => console.log('[err]', e.message));
  await p.goto('http://127.0.0.1:8766/?s=' + S); await p.waitForFunction(() => window.listo);
  const ids = SOLO.length ? SOLO : Object.keys(LISTA);
  for (const id of ids) {
    const [ruta, color, filtro, opc] = LISTA[id];
    const t0 = Date.now();
    const r = await p.evaluate(([ruta, color, filtro, opc]) => hoja(ruta, color, filtro, opc), [ruta, color, filtro, opc || null]);
    if (r.error || !r.anims.length) { console.log('✗', id, r.error, (r.errores || []).slice(0, 3)); continue; }
    const dir = path.join(out, id); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const anims = {}; let kb = 0;
    r.anims.forEach((a, i) => { const f = 'a' + i + '.webp'; const buf = Buffer.from(a.webp.split(',')[1], 'base64'); if (buf.length < 100) throw new Error(id + ' ' + a.n + ' webp vacío'); fs.writeFileSync(path.join(dir, f), buf); kb += buf.length / 1024; anims[a.n] = Object.assign({ f }, a.meta); });
    META[id] = { dirs: opc && opc.dirs ? opc.dirs.length : 5, anims };
    if (S > 1) META[id].esc = +(1 / S).toFixed(4);   // misma talla en el juego, más detalle
    fs.writeFileSync(metaF, '// Generado por tools/hacer_sprites.cjs: hojas de sprites renderizadas de los modelos de Warcraft III\nconst SPRITES_META = ' + JSON.stringify(META) + ';\n');
    console.log('✓', id, r.anims.length, 'animaciones', Math.round(kb) + ' KB', ((Date.now() - t0) / 1000).toFixed(1) + ' s', r.errores.length ? 'avisos:' + r.errores.length : '');
  }
  await b.close(); process.exit(0);
});
