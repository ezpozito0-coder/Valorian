/**
 * Generador y renderizador de los 6 Mapas del Continente de Valoria (Niveles 1–90).
 */

import { ENEMY_TEMPLATES, MAPS_META, FACTIONS } from './data.js';
import { getTexturePattern } from './textures.js';
import { drawMapSheetSprite, drawTerrainTile, drawPropStructureSprite, drawSeamlessTileSprite, drawWorldUpgradeSprite, drawBiomePerimeterFrame, getAsset, getSpriteFrameMetrics, drawFootAnchoredSprite } from './assetLoader.js';
import { AI_CHARACTERS_DEFS, getCharacterMemory, getAiState } from './geminiAI.js';

export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 1300;

let nextEnemyId = 1;

export function spawnEnemy(kind, x, y) {
  const tpl = ENEMY_TEMPLATES[kind];
  return {
    id: nextEnemyId++,
    ...tpl,
    maxHp: tpl.hp,
    x,
    y,
    homeX: x,
    homeY: y,
    attackTimer: 0.7,
    specialTimer: tpl.specialCd || 5.0,
    telegraphTimer: 0,
    telegraphKind: null,
    telegraphTarget: null,
    phase2Triggered: false,
    stunTimer: 0,
    slowTimer: 0,
    rootTimer: 0,
    hitFlash: 0,
    alive: true,
    respawnTimer: 0
  };
}

export function buildMapInstance(mapId, { faction = 'alba', defeatedBosses = [], openedChests = [], crystalsCollected = 0 } = {}) {
  const isVillageMap = mapId === 'aldea' || mapId === 'aldea_hierro';
  const villageFaction = mapId === 'aldea_hierro' ? 'hierro' : 'alba';
  const base = {
    id: mapId,
    name: mapId === 'aldea' ? 'Villa Alba' : mapId === 'aldea_hierro' ? 'Bastión de Hierro' : MAPS_META[mapId]?.name || 'Valoria',
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    safeZone: (mapId === 'aldea' && faction === 'alba') || (mapId === 'aldea_hierro' && faction === 'hierro') || Boolean(MAPS_META[mapId]?.isInterior),
    villageFaction: isVillageMap ? villageFaction : null,
    isBossChamber: Boolean(MAPS_META[mapId]?.isBossChamber),
    isInterior: Boolean(MAPS_META[mapId]?.isInterior),
    darkness: mapId === 'cueva' || mapId === 'camara_malakor',
    weather: mapId === 'bosque' ? 'butterflies' : mapId === 'desierto' || mapId === 'estepas_hierro' || mapId === 'fundicion_hierro' ? 'ash' : mapId === 'montanas' ? 'snow' : mapId === 'fortaleza' ? 'void_storm' : 'none',
    buildings: [],
    doors: [],
    wildlife: [],
    npcs: [],
    campfires: [],
    trees: [],
    props: [],
    crystals: [],
    gems: [],
    chests: [],
    solids: [],
    waterRects: [],
    bridges: [],
    iceZones: [],
    portals: [],
    enemies: [],
    safeBoxes: [],
    cliffs: [],
    stairs: [],
    doodads: [],
    groundDetails: [],
    animatedLoops: [],
    terrainZones: [],
    bossAltar: null
  };

  const addTerrainZone = (kind, x, y, w, h, transitionKey = null) => {
    base.terrainZones.push({ kind, x, y, w, h, transitionKey });
  };

  const addCliff = (kind, x, y, w, h, solidPadY = 26) => {
    base.cliffs.push({ kind, x, y, w, h });
    base.solids.push({ x: x + 4, y: y + solidPadY, w: Math.max(16, w - 8), h: Math.max(16, h - solidPadY), fromCliff: true });
  };
  const addStairs = (kind, x, y, w, h) => {
    base.stairs.push({ kind, x, y, w, h });
  };
  const addDoodad = (kind, x, y, w, h, solid = false) => {
    if (solid) {
      base.doodads.push({ kind, x, y, w, h });
      base.solids.push({ x: x - w * 0.38, y: y - h * 0.28, w: w * 0.76, h: h * 0.42 });
    } else {
      base.groundDetails.push({ kind, x, y, w, h });
    }
  };

  // Muros perimetrales externos
  const wall = 30;
  base.solids.push(
    { x: 0, y: 0, w: MAP_WIDTH, h: wall },
    { x: 0, y: MAP_HEIGHT - wall, w: MAP_WIDTH, h: wall },
    { x: 0, y: 0, w: wall, h: MAP_HEIGHT },
    { x: MAP_WIDTH - wall, y: 0, w: wall, h: MAP_HEIGHT }
  );

  if (mapId === 'aldea' || mapId === 'aldea_hierro') {
    const isAlba = mapId === 'aldea';
    base.buildings.push(
      {
        id: 'taberna',
        label: 'TABERNA',
        x: 360,
        y: 360,
        w: 185,
        h: 115,
        isHierro: !isAlba,
        wallColor: isAlba ? '#E2D9C8' : '#78716C',
        roofColor: isAlba ? '#1E4E8C' : '#9E2A2B',
        roofHighlight: isAlba ? '#3B82F6' : '#C97A32',
        chimney: true
      },
      {
        id: 'forja',
        label: 'HERRERÍA',
        x: 1030,
        y: 360,
        w: 180,
        h: 115,
        isHierro: !isAlba,
        wallColor: '#94A3B8',
        roofColor: isAlba ? '#475569' : '#7F1D1D',
        roofHighlight: '#C97A32'
      }
    );

    base.campfires.push({ x: 800, y: 690, radius: 85 });

    base.npcs.push(
      { id: 'tabernero', kind: 'tabernero', name: isAlba ? 'Tabernero de Villa Alba' : 'Tabernero del Bastión', faction: isAlba ? 'alba' : 'hierro', x: 395, y: 515, radius: 18, marker: '!' },
      { id: 'herrero', kind: 'herrero', name: isAlba ? 'Maestro Herrero (Alba)' : 'Forjador de Hierro', faction: isAlba ? 'alba' : 'hierro', x: 1175, y: 515, radius: 18, marker: '' },
      { id: 'mercader_aldea', kind: 'mercader', name: isAlba ? 'Mercader Real (Alba)' : 'Mercader del Clan (Hierro)', faction: isAlba ? 'alba' : 'hierro', x: 540, y: 785, radius: 18, marker: '' },
      { id: 'dummy1', kind: 'dummy', name: 'Muñeco de Entrenamiento', x: 1130, y: 800, radius: 18, hitFlash: 0 },
      { id: 'dummy2', kind: 'dummy', name: 'Muñeco de Entrenamiento', x: 1210, y: 800, radius: 18, hitFlash: 0 },
      {
        id: 'guard1',
        kind: isAlba ? 'guardia_alba' : 'guardia_hierro',
        name: isAlba ? 'Guardia del Alba' : 'Centinela de Hierro',
        faction: isAlba ? 'alba' : 'hierro',
        isPortalGuard: true,
        x: 700,
        y: 240,
        homeX: 700,
        homeY: 240,
        hp: 460,
        maxHp: 460,
        atk: 38,
        def: 18,
        speed: 135,
        radius: 18,
        emotion: 'neutral',
        hostile: false
      },
      {
        id: 'guard2',
        kind: isAlba ? 'guardia_alba' : 'guardia_hierro',
        name: isAlba ? 'Guardia del Alba' : 'Centinela de Hierro',
        faction: isAlba ? 'alba' : 'hierro',
        isPortalGuard: true,
        x: 900,
        y: 240,
        homeX: 900,
        homeY: 240,
        hp: 460,
        maxHp: 460,
        atk: 38,
        def: 18,
        speed: 135,
        radius: 18,
        emotion: 'neutral',
        hostile: false
      }
    );

    // Decoración por bando
    if (isAlba) {
      base.props.push(
        { kind: 'fountain', x: 800, y: 520 },
        { kind: 'banner_alba', x: 650, y: 390 },
        { kind: 'banner_alba', x: 950, y: 390 },
        { kind: 'banner_alba', x: 730, y: 170 },
        { kind: 'banner_alba', x: 870, y: 170 },
        { kind: 'flower', x: 520, y: 640, color: '#60A5FA' },
        { kind: 'flower', x: 540, y: 660, color: '#FFFFFF' },
        { kind: 'flower', x: 1040, y: 650, color: '#60A5FA' },
        { kind: 'flower', x: 640, y: 820, color: '#FFFFFF' }
      );
      base.solids.push({ x: 772, y: 505, w: 56, h: 32 }); // colisión fuente
    } else {
      base.props.push(
        { kind: 'banner_hierro', x: 650, y: 390 },
        { kind: 'banner_hierro', x: 950, y: 390 },
        { kind: 'banner_hierro', x: 730, y: 170 },
        { kind: 'banner_hierro', x: 870, y: 170 },
        { kind: 'torch', x: 680, y: 530 },
        { kind: 'torch', x: 920, y: 530 },
        { kind: 'torch', x: 720, y: 200 },
        { kind: 'torch', x: 880, y: 200 }
      );
    }

    // Elementos comunes
    base.props.push(
      { kind: 'anvil', x: 1185, y: 535 },
      { kind: 'barrel', x: 345, y: 485 },
      { kind: 'barrel', x: 370, y: 495 },
      { kind: 'sign', x: 855, y: 235 },
      { kind: 'armero_entrenamiento', x: 1175, y: 762 }
    );

    base.trees.push(
      { x: 180, y: 220 }, { x: 260, y: 340 }, { x: 190, y: 740 }, { x: 240, y: 980 },
      { x: 1380, y: 240 }, { x: 1410, y: 620 }, { x: 1380, y: 990 }, { x: 540, y: 1080 }, { x: 1050, y: 1080 }
    );

    if (isAlba) {
      base.portals.push({
        id: 'to_bosque',
        x: 800,
        y: 120,
        targetMap: 'bosque',
        targetX: 800,
        targetY: 1140,
        label: 'Bosque de la Fractura',
        color: '#22C55E',
        reqLevel: 1
      });
    } else {
      base.portals.push({
        id: 'to_estepas_hierro',
        x: 800,
        y: 120,
        targetMap: 'estepas_hierro',
        targetX: 800,
        targetY: 1140,
        label: 'Estepas de Sangre (Territorio Hierro)',
        color: '#EF4444',
        reqLevel: 1
      });
    }

    // Pozo techado medieval, farolas de hierro forjado y doodads 16-bit de Guardia del Alba / Aldea
    base.props.push({ kind: 'pozo_aldea', x: 595, y: 538 });
    base.solids.push({ x: 567, y: 515, w: 56, h: 36 });
    if (isAlba) {
      base.props.push(
        { kind: 'farola_aldea', x: 718, y: 470 },
        { kind: 'farola_aldea', x: 882, y: 470 }
      );
    }
    addDoodad('doodad_cart', 315, 565, 42, 48, true);
    addDoodad('doodad_crate_front', 332, 446, 32, 34, true);
    addDoodad('doodad_crate_angle', 1228, 472, 34, 38, true);
    addDoodad('doodad_barrel', 1262, 486, 28, 38, true);
    addDoodad('doodad_lantern_blue', 744, 502, 20, 38, false);
    addDoodad('doodad_lantern_blue', 856, 502, 20, 38, false);
    addDoodad('doodad_bush_flower', 505, 650, 38, 36, false);
    addDoodad('doodad_bush_green', 1075, 655, 38, 34, false);
    addDoodad('doodad_flower_purple', 540, 690, 28, 34, false);
    addDoodad('doodad_flower_yellow', 1020, 695, 26, 34, false);
    addCliff('ruin_wall_md', 210, 120, 102, 77, 28);
    addCliff('ruin_wall_md', 1280, 120, 102, 77, 28);
  } else if (mapId === 'bosque') {
    // Río horizontal con puente único al centro
    base.waterRects.push({ x: 30, y: 790, w: 1540, h: 90 });
    base.bridges.push({ x: 720, y: 785, w: 160, h: 100 });
    base.solids.push(
      { x: 30, y: 790, w: 690, h: 90 },
      { x: 880, y: 790, w: 690, h: 90 },
      // Pared de montaña norte dejando acceso a la cueva
      { x: 30, y: 30, w: 670, h: 160 },
      { x: 900, y: 30, w: 670, h: 160 }
    );

    base.trees.push(
      // Sur verde vivo
      { x: 260, y: 1040 }, { x: 420, y: 960 }, { x: 560, y: 1120 }, { x: 1050, y: 1060 }, { x: 1260, y: 970 }, { x: 1420, y: 1100 },
      { x: 240, y: 920 }, // árbol que oculta Cofre 1
      // Norte seco/corrupto
      { x: 220, y: 560, corrupted: true }, { x: 380, y: 430, style: 'dead' }, { x: 1240, y: 580, corrupted: true }, { x: 1380, y: 420, style: 'dead' }
    );

    base.props.push(
      { kind: 'sign', x: 865, y: 1090 },
      { kind: 'flower', x: 640, y: 1030, color: '#FACC15' },
      { kind: 'flower', x: 960, y: 990, color: '#F472B6' },
      { kind: 'ruin_pillar', x: 580, y: 520 },
      { kind: 'ruin_pillar', x: 1020, y: 490 },
      { kind: 'bush', x: 1230, y: 325 },
      { kind: 'bush', x: 1290, y: 325 }
    );

    base.chests.push(
      { id: 'chest_1', x: 210, y: 955, opened: openedChests.includes('chest_1'), gold: 95, items: [{ id: 'gema_esmeralda', qty: 2 }, { id: 'pocion_vida', qty: 2 }] },
      { id: 'chest_2', x: 1260, y: 285, opened: openedChests.includes('chest_2'), gold: 130, items: [{ id: 'gema_rubi', qty: 2 }, { id: 'pocion_velocidad', qty: 1 }] }
    );

    base.enemies.push(
      spawnEnemy('lobo', 620, 620),
      spawnEnemy('lobo', 960, 600),
      spawnEnemy('lobo', 790, 470),
      spawnEnemy('lobo', 460, 490),
      spawnEnemy('lobo', 1120, 450)
    );

    base.portals.push(
      { id: 'back_aldea', x: 800, y: 1225, targetMap: 'aldea', targetX: 800, targetY: 200, label: 'Villa Alba (Guardia del Alba)', color: '#38BDF8', reqLevel: 1 },
      { id: 'to_cueva', x: 800, y: 125, targetMap: 'cueva', targetX: 800, targetY: 1140, label: 'Cueva del Vacío', color: '#9333EA', reqLevel: 1, isCavePortal: true }
    );

    // Ruinas medievales, boca de cueva rocosa, escalera de acceso, río animado y detalles de Bioma Corrupto / Alba
    base.props.push({ kind: 'entrada_cueva', x: 800, y: 120 });
    base.solids.push(
      { x: 705, y: 50, w: 48, h: 72 },
      { x: 847, y: 50, w: 48, h: 72 }
    );
    addStairs('stairs_stone', 774, 155, 52, 61);
    addCliff('ruin_wall_arch', 395, 455, 137, 93, 34);
    addDoodad('doodad_dead_tree_md', 310, 560, 56, 86, true);
    addDoodad('doodad_corrupt_fern', 540, 595, 34, 37, false);
    addDoodad('doodad_mushroom_dark', 610, 480, 34, 38, false);
    addDoodad('doodad_mushroom_red', 1050, 510, 29, 31, false);
    addDoodad('doodad_dead_root', 1180, 520, 34, 43, false);
    addDoodad('doodad_bush_flower', 660, 1045, 38, 37, false);
    addDoodad('doodad_flower_yellow', 920, 1020, 28, 36, false);
    addTerrainZone('corrupt_water', 180, 240, 176, 112, 'trans_corrupto_agua');
  } else if (mapId === 'cueva') {
    // Paso del Abismo (solo se cruza por el puente central)
    base.bridges.push({ x: 725, y: 660, w: 150, h: 170 });
    base.solids.push(
      { x: 30, y: 665, w: 695, h: 160 },
      { x: 875, y: 665, w: 695, h: 160 }
    );

    base.props.push(
      { kind: 'minecart', x: 470, y: 1020 },
      { kind: 'minecart', x: 1120, y: 980 },
      { kind: 'ruin_pillar', x: 350, y: 490 },
      { kind: 'ruin_pillar', x: 1210, y: 500 },
      { kind: 'torch_void', x: 710, y: 650 },
      { kind: 'torch_void', x: 890, y: 650 }
    );

    // 3 Cristales morados (Misión 4)
    const cPos = [{ id: 'c1', x: 520, y: 960 }, { id: 'c2', x: 1080, y: 920 }, { id: 'c3', x: 960, y: 1080 }];
    cPos.forEach((c, idx) => base.crystals.push({ ...c, collected: crystalsCollected > idx }));

    base.chests.push({
      id: 'chest_3',
      x: 280,
      y: 470,
      opened: openedChests.includes('chest_3'),
      gold: 185,
      items: [{ id: 'gema_zafiro', qty: 2 }, { id: 'pocion_grande', qty: 2 }]
    });

    base.enemies.push(
      spawnEnemy('trasgo', 560, 1020),
      spawnEnemy('trasgo', 1020, 1010),
      spawnEnemy('trasgo', 660, 890),
      spawnEnemy('trasgo', 960, 880),
      spawnEnemy('esqueleto', 640, 520),
      spawnEnemy('esqueleto', 960, 520)
    );
    base.doors.push({
      id: 'door_malakor',
      kind: 'boss_door',
      bossKind: 'malakor',
      x: 800,
      y: 265,
      targetMap: 'camara_malakor',
      targetX: 800,
      targetY: 815,
      label: 'Entrar a Cámara de Malakor',
      color: '#9333EA'
    });

    base.portals.push(
      { id: 'back_bosque', x: 800, y: 1225, targetMap: 'bosque', targetX: 800, targetY: 210, label: 'Bosque de la Fractura', color: '#22C55E', reqLevel: 1, isCavePortal: true },
      { id: 'to_desierto', x: 800, y: 105, targetMap: 'desierto', targetX: 800, targetY: 1140, label: 'Desierto de Ceniza', color: '#EA580C', reqLevel: 30 }
    );
    base.props.push({ kind: 'entrada_cueva', x: 800, y: 1220 });
    base.solids.push(
      { x: 705, y: 1175, w: 48, h: 65 },
      { x: 847, y: 1175, w: 48, h: 65 }
    );

    // Cristales limpios, vetas de mineral y detalles de Cueva/Obsidiana (puente limpio sin escalera encimada)
    addDoodad('doodad_crystal_purple_lg', 605, 340, 36, 46, true);
    addDoodad('doodad_crystal_blue_lg', 995, 340, 36, 46, true);
    addDoodad('doodad_rock_obsidian', 440, 910, 44, 31, true);
    addDoodad('doodad_ore_gold', 1170, 880, 34, 31, true);
    addDoodad('doodad_ore_iron', 350, 560, 40, 35, true);
    addDoodad('doodad_pebbles', 690, 960, 28, 22, false);
    addDoodad('doodad_void_crack', 895, 965, 38, 25, false);
    addDoodad('doodad_crystal_purple_sm', 560, 520, 28, 28, false);
    addDoodad('doodad_crystal_blue_sm', 1050, 525, 26, 27, false);
    addTerrainZone('corrupt_water', 180, 825, 176, 110, 'trans_lava_corrupto');
    addTerrainZone('corrupt_water', 1240, 825, 176, 110, 'trans_lava_corrupto');
  } else if (mapId === 'desierto') {
    base.safeBoxes.push({ x: 450, y: 960, w: 700, h: 300 });
    base.campfires.push({ x: 670, y: 1090, radius: 80 });
    base.npcs.push({ id: 'mercader', kind: 'mercader', name: 'Mercader Viajero', x: 930, y: 1090, radius: 18 });

    base.trees.push(
      { x: 520, y: 560, style: 'dry_palm' },
      { x: 1080, y: 580, style: 'dry_palm' },
      { x: 460, y: 740, style: 'dry_palm' },
      { x: 1150, y: 720, style: 'dry_palm' }
    );

    base.props.push(
      { kind: 'caravan', x: 540, y: 1040 },
      { kind: 'ruin_pillar', x: 295, y: 760 }, // roca partida ocultando Cofre 4
      { kind: 'ruin_pillar', x: 700, y: 560 },
      { kind: 'ruin_pillar', x: 900, y: 560 }
    );
    base.solids.push({ x: 280, y: 735, w: 30, h: 36 });

    base.chests.push({
      id: 'chest_4',
      x: 230,
      y: 765,
      opened: openedChests.includes('chest_4'),
      gold: 260,
      items: [{ id: 'gema_rubi', qty: 3 }, { id: 'pocion_grande', qty: 2 }]
    });

    base.enemies.push(
      spawnEnemy('escorpion', 560, 810),
      spawnEnemy('escorpion', 1020, 800),
      spawnEnemy('nomada', 640, 620),
      spawnEnemy('nomada', 960, 620),
      spawnEnemy('escorpion', 800, 500)
    );
    base.doors.push({
      id: 'door_ignis',
      kind: 'boss_door',
      bossKind: 'ignis',
      x: 800,
      y: 260,
      targetMap: 'camara_ignis',
      targetX: 800,
      targetY: 815,
      label: 'Entrar a Cámara de Ignis',
      color: '#EA580C'
    });

    base.portals.push(
      { id: 'back_cueva', x: 800, y: 1225, targetMap: 'cueva', targetX: 800, targetY: 190, label: 'Cueva del Vacío', color: '#9333EA', reqLevel: 1 },
      { id: 'to_montanas', x: 800, y: 105, targetMap: 'montanas', targetX: 225, targetY: 1135, label: 'Montañas Heladas', color: '#38BDF8', reqLevel: 50, reqBoss: 'ignis' }
    );
    addTerrainZone('lava', 200, 430, 192, 120, 'trans_arena_lava');
    addTerrainZone('lava', 1200, 430, 192, 120, 'trans_arena_lava');
    addTerrainZone('shallow_water', 1210, 980, 168, 108, 'trans_arena_agua');
    // Tienda del Mercader Viajero, Cráneos Gigantes, Rocas de Arenisca y Arbustos Secos del Desierto
    base.props.push(
      { kind: 'tienda_mercader', x: 930, y: 1042 },
      { kind: 'craneo_desierto', x: 610, y: 345 },
      { kind: 'craneo_desierto', x: 990, y: 345 },
      { kind: 'rocas_desierto', x: 260, y: 360 },
      { kind: 'rocas_desierto', x: 1340, y: 780 },
      { kind: 'arbusto_seco', x: 630, y: 865 },
      { kind: 'arbusto_seco', x: 1020, y: 500 },
      { kind: 'arbusto_seco', x: 420, y: 920 },
      { kind: 'costillar_dragon', x: 350, y: 690 }
    );
    base.solids.push(
      { x: 868, y: 985, w: 124, h: 52 },
      { x: 576, y: 320, w: 68, h: 36 },
      { x: 956, y: 320, w: 68, h: 36 }
    );
  } else if (mapId === 'montanas') {
    // Campamentos separados en las esquinas inferiores del mapa (Alba: esquina suroeste, Hierro: esquina sureste)
    base.safeBoxes.push(
      { x: 65, y: 965, w: 350, h: 270 },
      { x: 1185, y: 965, w: 355, h: 270 }
    );
    base.buildings.push(
      {
        id: 'refugio',
        label: 'REFUGIO DEL ALBA',
        x: 110,
        y: 1015,
        w: 150,
        h: 95,
        wallColor: '#CBD5E1',
        roofColor: '#0369A1',
        roofHighlight: '#BAE6FD',
        chimney: true
      },
      {
        id: 'taberna',
        label: 'CAMPAMENTO HIERRO',
        x: 1320,
        y: 1010,
        w: 168,
        h: 108,
        isHierro: true,
        wallColor: '#78716C',
        roofColor: '#9E2A2B',
        roofHighlight: '#C97A32',
        chimney: true
      }
    );
    base.campfires.push(
      { x: 315, y: 1095, radius: 80 },
      { x: 1245, y: 1095, radius: 80 }
    );

    // Lago congelado resbaladizo
    base.iceZones.push({ x: 280, y: 420, w: 1040, h: 310 });

    base.trees.push(
      { x: 460, y: 980, style: 'snow_pine' },
      { x: 1120, y: 980, style: 'snow_pine' },
      { x: 1320, y: 810, style: 'snow_pine' }, // pino ocultando Cofre 5
      { x: 190, y: 540, style: 'snow_pine' },
      { x: 1410, y: 540, style: 'snow_pine' }
    );

    base.props.push(
      { kind: 'banner_alba', x: 95, y: 1100 },
      { kind: 'banner_alba', x: 275, y: 1100 },
      { kind: 'torch', x: 285, y: 1035 },
      { kind: 'banner_hierro', x: 1300, y: 1100 },
      { kind: 'banner_hierro', x: 1505, y: 1100 },
      { kind: 'torch', x: 1285, y: 1035 },
      { kind: 'torch', x: 1505, y: 1035 },
      { kind: 'anvil', x: 1455, y: 1130 },
      { kind: 'barrel', x: 1320, y: 1130 },
      { kind: 'ice_crystal', x: 350, y: 780 },
      { kind: 'ice_crystal', x: 1250, y: 380 },
      { kind: 'ice_crystal', x: 360, y: 370 }
    );

    base.chests.push({
      id: 'chest_5',
      x: 1380,
      y: 815,
      opened: openedChests.includes('chest_5'),
      gold: 380,
      items: [{ id: 'gema_zafiro', qty: 3 }, { id: 'gema_esmeralda', qty: 2 }]
    });

    base.enemies.push(
      spawnEnemy('lobo_invernal', 560, 620),
      spawnEnemy('lobo_invernal', 1020, 620),
      spawnEnemy('golem_hielo', 660, 480),
      spawnEnemy('golem_hielo', 940, 480)
    );
    base.doors.push({
      id: 'door_boreas',
      kind: 'boss_door',
      bossKind: 'boreas',
      x: 800,
      y: 255,
      targetMap: 'camara_boreas',
      targetX: 800,
      targetY: 815,
      label: 'Entrar a Cámara de Boreas',
      color: '#38BDF8'
    });

    base.portals.push(
      { id: 'back_desierto', x: 225, y: 1185, targetMap: 'desierto', targetX: 800, targetY: 190, label: 'Desierto de Ceniza', color: '#EA580C', reqLevel: 30 },
      { id: 'to_fortaleza', x: 800, y: 105, targetMap: 'fortaleza', targetX: 800, targetY: 1140, label: 'Fortaleza del Vacío', color: '#A855F7', reqLevel: 70, reqBoss: 'boreas' }
    );
    addTerrainZone('lava', 1190, 240, 168, 108, 'trans_nieve_lava');
    addTerrainZone('corrupt_water', 200, 240, 168, 108, 'trans_nieve_corrupto');
    // Rocas nevadas grandes, pinos congelados y tótems monolito de hielo rúnico
    base.props.push(
      { kind: 'roca_nevada', x: 610, y: 335 },
      { kind: 'roca_nevada', x: 990, y: 335 },
      { kind: 'pino_congelado', x: 430, y: 370 },
      { kind: 'pino_congelado', x: 1170, y: 370 },
      { kind: 'totem_hielo', x: 540, y: 265 },
      { kind: 'totem_hielo', x: 1060, y: 265 }
    );
    base.solids.push(
      { x: 582, y: 312, w: 56, h: 34 },
      { x: 962, y: 312, w: 56, h: 34 },
      { x: 408, y: 348, w: 44, h: 32 },
      { x: 1148, y: 348, w: 44, h: 32 }
    );
  } else if (mapId === 'fortaleza') {
    base.safeBoxes.push({ x: 660, y: 980, w: 280, h: 280 });
    // Puente de las Sombras sobre el Vacío (entrada)
    base.bridges.push({ x: 680, y: 890, w: 240, h: 370 });
    base.solids.push(
      { x: 30, y: 895, w: 650, h: 375 },
      { x: 920, y: 895, w: 650, h: 375 }
    );

    base.campfires.push({ x: 800, y: 1090, radius: 75 });

    base.props.push(
      { kind: 'torch_void', x: 700, y: 1020 },
      { kind: 'torch_void', x: 900, y: 1020 },
      { kind: 'torch_void', x: 700, y: 910 },
      { kind: 'torch_void', x: 900, y: 910 },
      { kind: 'dark_statue', x: 540, y: 680 },
      { kind: 'dark_statue', x: 1060, y: 680 },
      { kind: 'pilar_trono_vacio', x: 685, y: 420 },
      { kind: 'pilar_trono_vacio', x: 915, y: 420 },
      { kind: 'pilar_trono_vacio', x: 685, y: 740 },
      { kind: 'pilar_trono_vacio', x: 915, y: 740 },
      { kind: 'ruin_pillar', x: 310, y: 610 }, // torre caída para Cofre 6
      { kind: 'void_crystal_giant', x: 645, y: 155 },
      { kind: 'void_crystal_giant', x: 955, y: 155 }
    );

    base.chests.push({
      id: 'chest_6',
      x: 245,
      y: 615,
      opened: openedChests.includes('chest_6'),
      gold: 750,
      items: [{ id: 'gema_zafiro', qty: 4 }, { id: 'gema_rubi', qty: 4 }, { id: 'gema_esmeralda', qty: 4 }]
    });

    base.enemies.push(
      spawnEnemy('caballero_vacio', 630, 740),
      spawnEnemy('caballero_vacio', 970, 740),
      spawnEnemy('mago_sombrio', 560, 560),
      spawnEnemy('mago_sombrio', 1040, 560)
    );
    base.doors.push({
      id: 'door_vaelor',
      kind: 'boss_door',
      bossKind: 'vaelor',
      x: 800,
      y: 300,
      targetMap: 'camara_vaelor',
      targetX: 800,
      targetY: 815,
      label: 'Entrar a Cámara de Vaelor',
      color: '#A855F7'
    });

    base.portals.push({
      id: 'back_montanas',
      x: 800,
      y: 1225,
      targetMap: 'montanas',
      targetX: 800,
      targetY: 190,
      label: 'Montañas Heladas',
      color: '#38BDF8',
      reqLevel: 50
    });
    addTerrainZone('lava', 210, 430, 176, 112, 'trans_lava_corrupto');
    addTerrainZone('corrupt_water', 1210, 430, 176, 112, 'trans_lava_corrupto');
    // Trono Oscuro de Vaelor al norte de la alfombra imperial (Paquete 3)
    base.props.push({ kind: 'trono_vaelor', x: 800, y: 205 });
    base.solids.push({ x: 748, y: 145, w: 104, h: 64 });
  }

    // Sin portales de atajo directo desde las aldeas al Mapa de Hielo: cada bando recorre sus propios territorios intermedios
    if (mapId === 'aldea' || mapId === 'aldea_hierro') {
      base.gems.push(
        { id: 'res_wood_1', itemId: 'madera_roble', x: 260, y: 390, collected: false, respawnTimer: 0 },
        { id: 'res_ore_1', itemId: 'mineral_hierro', x: 1295, y: 460, collected: false, respawnTimer: 0 },
        { id: 'res_stone_1', itemId: 'piedra_runica', x: 1295, y: 580, collected: false, respawnTimer: 0 }
      );
    } else if (mapId === 'estepas_hierro') {
      // MAPA INTERMEDIO 1 DE HIERRO: Estepas de Sangre (entre Bastión de Hierro y Cañón de la Fundición)
      base.campfires.push({ x: 800, y: 720, radius: 85 });
      base.buildings.push({
        id: 'taberna',
        label: 'PUESTO DE GUERRA',
        x: 420,
        y: 560,
        w: 175,
        h: 112,
        isHierro: true,
        wallColor: '#78716C',
        roofColor: '#9E2A2B',
        roofHighlight: '#C97A32',
        chimney: true
      });
      base.props.push(
        { kind: 'banner_hierro', x: 690, y: 1120 },
        { kind: 'banner_hierro', x: 910, y: 1120 },
        { kind: 'banner_hierro', x: 690, y: 240 },
        { kind: 'banner_hierro', x: 910, y: 240 },
        { kind: 'torch', x: 720, y: 700 },
        { kind: 'torch', x: 880, y: 700 },
        { kind: 'craneo_desierto', x: 560, y: 420 },
        { kind: 'craneo_desierto', x: 1060, y: 440 },
        { kind: 'rocas_desierto', x: 280, y: 460 },
        { kind: 'rocas_desierto', x: 1310, y: 760 },
        { kind: 'arbusto_seco', x: 520, y: 880 },
        { kind: 'arbusto_seco', x: 1080, y: 860 },
        { kind: 'costillar_dragon', x: 1160, y: 520 }
      );
      base.trees.push(
        { x: 240, y: 310, style: 'dead' },
        { x: 1350, y: 320, style: 'dead' },
        { x: 260, y: 980, style: 'dry_palm' },
        { x: 1330, y: 990, style: 'dry_palm' }
      );
      addTerrainZone('lava', 220, 620, 176, 112, 'trans_arena_lava');
      addTerrainZone('lava', 1210, 340, 176, 112, 'trans_arena_lava');

      // Guardias Centinelas de Hierro que patrullan las Estepas y atacan a cualquier personaje del Alba que entre sin sigilo/disfraz
      const estepaGuards = [
        { id: 'guard_estepa_1', name: 'Centinela de Hierro (Sur)', x: 730, y: 1020 },
        { id: 'guard_estepa_2', name: 'Centinela de Hierro (Sur)', x: 870, y: 1020 },
        { id: 'guard_estepa_3', name: 'Desollador del Clan (Centro)', x: 690, y: 650 },
        { id: 'guard_estepa_4', name: 'Campeón del Bastión (Centro)', x: 920, y: 650 },
        { id: 'guard_estepa_5', name: 'Centinela de Hierro (Norte)', x: 740, y: 270 },
        { id: 'guard_estepa_6', name: 'Centinela de Hierro (Norte)', x: 860, y: 270 }
      ];
      for (const g of estepaGuards) {
        base.npcs.push({
          id: g.id,
          kind: 'guardia_hierro',
          name: g.name,
          faction: 'hierro',
          isPortalGuard: true,
          x: g.x,
          y: g.y,
          homeX: g.x,
          homeY: g.y,
          hp: 480,
          maxHp: 480,
          atk: 40,
          def: 20,
          speed: 140,
          radius: 18,
          emotion: 'neutral',
          hostile: false
        });
      }

      base.enemies.push(
        spawnEnemy('lobo', 520, 860),
        spawnEnemy('lobo', 1080, 850),
        spawnEnemy('escorpion', 540, 480),
        spawnEnemy('nomada', 1050, 460)
      );

      base.gems.push(
        { id: 'est_ore_1', itemId: 'mineral_hierro', x: 620, y: 780, collected: false, respawnTimer: 0 }
      );

      base.portals.push(
        {
          id: 'back_aldea_hierro_estepa',
          x: 800,
          y: 1225,
          targetMap: 'aldea_hierro',
          targetX: 800,
          targetY: 200,
          label: 'Bastión de Hierro (Capital)',
          color: '#EF4444',
          reqLevel: 1
        },
        {
          id: 'to_fundicion_hierro',
          x: 800,
          y: 115,
          targetMap: 'fundicion_hierro',
          targetX: 800,
          targetY: 1140,
          label: 'Cañón de la Fundición (Ruta al Hielo)',
          color: '#F97316',
          reqLevel: 1
        }
      );
    } else if (mapId === 'fundicion_hierro') {
      // MAPA INTERMEDIO 2 DE HIERRO: Cañón de la Fundición (entre Estepas de Sangre y Montañas Heladas)
      base.bridges.push({ x: 725, y: 640, w: 150, h: 170 });
      base.solids.push(
        { x: 30, y: 645, w: 695, h: 160 },
        { x: 875, y: 645, w: 695, h: 160 }
      );
      base.buildings.push({
        id: 'forja',
        label: 'GRAN FUNDICIÓN',
        x: 1020,
        y: 880,
        w: 185,
        h: 118,
        isHierro: true,
        wallColor: '#78716C',
        roofColor: '#7F1D1D',
        roofHighlight: '#C97A32',
        chimney: true
      });
      base.campfires.push({ x: 540, y: 950, radius: 80 });
      base.props.push(
        { kind: 'anvil', x: 980, y: 960 },
        { kind: 'minecart', x: 460, y: 460 },
        { kind: 'minecart', x: 1120, y: 460 },
        { kind: 'banner_hierro', x: 700, y: 625 },
        { kind: 'banner_hierro', x: 900, y: 625 },
        { kind: 'banner_hierro', x: 700, y: 220 },
        { kind: 'banner_hierro', x: 900, y: 220 },
        { kind: 'torch', x: 710, y: 820 },
        { kind: 'torch', x: 890, y: 820 },
        { kind: 'roca_nevada', x: 610, y: 210 },
        { kind: 'roca_nevada', x: 990, y: 210 },
        { kind: 'totem_hielo', x: 520, y: 180 },
        { kind: 'totem_hielo', x: 1080, y: 180 }
      );
      addTerrainZone('lava', 190, 880, 188, 116, 'trans_arena_lava');
      addTerrainZone('lava', 1200, 310, 188, 116, 'trans_nieve_lava');

      // Guardias de Élite de la Fundición de Hierro que atacan de inmediato a jugadores de la Guardia del Alba
      const fundicionGuards = [
        { id: 'guard_fund_1', name: 'Forjador de Guerra (Sur)', x: 740, y: 1030 },
        { id: 'guard_fund_2', name: 'Forjador de Guerra (Sur)', x: 860, y: 1030 },
        { id: 'guard_fund_3', name: 'Guardián del Puente de Hierro', x: 745, y: 835 },
        { id: 'guard_fund_4', name: 'Guardián del Puente de Hierro', x: 855, y: 615 },
        { id: 'guard_fund_5', name: 'Centinela de la Frontera Helada', x: 735, y: 255 },
        { id: 'guard_fund_6', name: 'Centinela de la Frontera Helada', x: 865, y: 255 }
      ];
      for (const g of fundicionGuards) {
        base.npcs.push({
          id: g.id,
          kind: 'guardia_hierro',
          name: g.name,
          faction: 'hierro',
          isPortalGuard: true,
          x: g.x,
          y: g.y,
          homeX: g.x,
          homeY: g.y,
          hp: 540,
          maxHp: 540,
          atk: 45,
          def: 23,
          speed: 142,
          radius: 18,
          emotion: 'neutral',
          hostile: false
        });
      }

      base.enemies.push(
        spawnEnemy('escorpion', 480, 520),
        spawnEnemy('nomada', 1120, 520),
        spawnEnemy('lobo_invernal', 580, 330),
        spawnEnemy('golem_hielo', 1020, 330)
      );

      base.gems.push(
        { id: 'fun_ore_1', itemId: 'mineral_hierro', x: 460, y: 1050, collected: false, respawnTimer: 0 },
        { id: 'fun_stone_1', itemId: 'piedra_runica', x: 1180, y: 1060, collected: false, respawnTimer: 0 }
      );

      base.portals.push(
        {
          id: 'back_estepas_hierro',
          x: 800,
          y: 1225,
          targetMap: 'estepas_hierro',
          targetX: 800,
          targetY: 200,
          label: 'Estepas de Sangre',
          color: '#EF4444',
          reqLevel: 1
        },
        {
          id: 'to_montanas_desde_fundicion',
          x: 800,
          y: 110,
          targetMap: 'montanas',
          targetX: 1410,
          targetY: 1135,
          label: 'Montañas Heladas (Frontera de Hielo)',
          color: '#38BDF8',
          reqLevel: 1
        }
      );
    } else if (mapId === 'montanas') {
      // En el Mapa de Hielo se eliminó el portal directo hacia Villa Alba; únicamente conecta en el campamento del Alba con el Desierto de Ceniza,
      // en el campamento de Hierro con el Cañón de la Fundición y al norte con la Fortaleza del Vacío.
      base.portals.push({
        id: 'portal_cruce_hierro',
        x: 1410,
        y: 1185,
        targetMap: 'fundicion_hierro',
        targetX: 800,
        targetY: 200,
        label: 'Cañón de la Fundición (Territorio Clanes de Hierro)',
        color: '#EF4444',
        reqLevel: 1,
        guardFaction: 'hierro',
        isGuardedIcePortal: true
      });
      // Guardias permanentes de ambos bandos custodiando el portal de su respectivo campamento
      base.npcs.push(
        {
          id: 'guard_portal_1',
          kind: 'guardia_alba',
          name: 'Centinela del Portal (Alba)',
          faction: 'alba',
          isPortalGuard: true,
          x: 280,
          y: 1165,
          homeX: 280,
          homeY: 1165,
          hp: 420,
          maxHp: 420,
          atk: 36,
          def: 18,
          speed: 132,
          radius: 18,
          emotion: 'neutral',
          hostile: false
        },
        {
          id: 'guard_portal_2',
          kind: 'guardia_hierro',
          name: 'Centinela del Portal (Hierro)',
          faction: 'hierro',
          isPortalGuard: true,
          x: 1350,
          y: 1165,
          homeX: 1350,
          homeY: 1165,
          hp: 420,
          maxHp: 420,
          atk: 36,
          def: 18,
          speed: 132,
          radius: 18,
          emotion: 'neutral',
          hostile: false
        }
      );
    base.gems.push(
      { id: 'ice_wood_1', itemId: 'madera_roble', x: 310, y: 900, collected: false, respawnTimer: 0 },
      { id: 'ice_ore_1', itemId: 'mineral_hierro', x: 1240, y: 900, collected: false, respawnTimer: 0 }
    );
  } else if (mapId === 'bosque') {
    base.gems.push(
      { id: 'for_wood_1', itemId: 'madera_roble', x: 480, y: 820, collected: false, respawnTimer: 0 },
      { id: 'for_wood_2', itemId: 'madera_roble', x: 1120, y: 780, collected: false, respawnTimer: 0 },
      { id: 'for_stone_1', itemId: 'piedra_runica', x: 650, y: 420, collected: false, respawnTimer: 0 }
    );
  } else if (mapId === 'desierto' || mapId === 'cueva') {
    base.gems.push(
      { id: `${mapId}_ore_1`, itemId: 'mineral_hierro', x: 490, y: 720, collected: false, respawnTimer: 0 },
      { id: `${mapId}_stone_1`, itemId: 'piedra_runica', x: 1110, y: 720, collected: false, respawnTimer: 0 }
    );
  } else if (MAPS_META[mapId]?.isBossChamber) {
    const meta = MAPS_META[mapId];
    // Habitación compacta de templo (640x540: x=480..1120, y=360..900)
    base.solids.push(
      { x: 0, y: 0, w: MAP_WIDTH, h: 360 },
      { x: 0, y: 900, w: MAP_WIDTH, h: MAP_HEIGHT - 900 },
      { x: 0, y: 0, w: 480, h: MAP_HEIGHT },
      { x: 1120, y: 0, w: MAP_WIDTH - 1120, h: MAP_HEIGHT }
    );
    // El Jefe siempre aparece esperando al entrar al templo
    base.enemies.push(spawnEnemy(meta.bossId, 800, 505));
    base.doors.push({
      id: `exit_${mapId}`,
      kind: 'chamber_exit',
      x: 800,
      y: 876,
      targetMap: meta.parentMap,
      targetX: 800,
      targetY: 360,
      label: 'Salir del Templo',
      color: meta.color
    });
    if (mapId === 'camara_malakor') {
      base.props.push(
        { kind: 'torch_void', x: 545, y: 420 },
        { kind: 'torch_void', x: 1055, y: 420 },
        { kind: 'torch_void', x: 545, y: 825 },
        { kind: 'torch_void', x: 1055, y: 825 }
      );
    } else if (mapId === 'camara_ignis') {
      base.props.push(
        { kind: 'torch', x: 545, y: 420 },
        { kind: 'torch', x: 1055, y: 420 },
        { kind: 'craneo_desierto', x: 575, y: 785 },
        { kind: 'craneo_desierto', x: 1025, y: 785 }
      );
    } else if (mapId === 'camara_boreas') {
      base.iceZones.push({ x: 530, y: 420, w: 540, h: 360 });
      base.props.push(
        { kind: 'totem_hielo', x: 555, y: 435 },
        { kind: 'totem_hielo', x: 1045, y: 435 },
        { kind: 'ice_crystal', x: 555, y: 810 },
        { kind: 'ice_crystal', x: 1045, y: 810 }
      );
    } else if (mapId === 'camara_vaelor') {
      base.props.push(
        { kind: 'trono_vaelor', x: 800, y: 410 },
        { kind: 'pilar_trono_vacio', x: 575, y: 455 },
        { kind: 'pilar_trono_vacio', x: 1025, y: 455 },
        { kind: 'pilar_trono_vacio', x: 575, y: 785 },
        { kind: 'pilar_trono_vacio', x: 1025, y: 785 }
      );
    }
  } else if (MAPS_META[mapId]?.isInterior) {
    const meta = MAPS_META[mapId];
    // Habitación interior compacta y acogedora (480x390: x=560..1040, y=460..850)
    base.solids.push(
      { x: 0, y: 0, w: MAP_WIDTH, h: 480 },
      { x: 0, y: 850, w: MAP_WIDTH, h: MAP_HEIGHT - 850 },
      { x: 0, y: 0, w: 560, h: MAP_HEIGHT },
      { x: 1040, y: 0, w: MAP_WIDTH - 1040, h: MAP_HEIGHT }
    );
    base.safeBoxes.push({ x: 560, y: 460, w: 480, h: 390 });
    const npcFaction = meta.isHierro ? 'hierro' : 'alba';
    if (meta.interiorKind === 'taberna') {
      base.npcs.push({
        id: 'tabernero',
        kind: 'tabernero',
        name: meta.isHierro ? 'Tabernero del Bastión' : 'Tabernero de Villa Alba',
        faction: npcFaction,
        x: 800,
        y: 565,
        radius: 18,
        marker: '!'
      });
      base.props.push(
        { kind: 'torch', x: 605, y: 505 },
        { kind: 'torch', x: 995, y: 505 },
        { kind: 'barrel', x: 615, y: 545 },
        { kind: 'barrel', x: 655, y: 545 },
        { kind: 'barrel', x: 985, y: 545 }
      );
    } else if (meta.interiorKind === 'forja') {
      base.npcs.push({
        id: 'herrero',
        kind: 'herrero',
        name: meta.isHierro ? 'Forjador de Hierro' : 'Maestro Herrero',
        faction: npcFaction,
        x: 800,
        y: 575,
        radius: 18
      });
      base.props.push(
        { kind: 'torch', x: 605, y: 505 },
        { kind: 'torch', x: 995, y: 505 },
        { kind: 'anvil', x: 695, y: 585 },
        { kind: 'anvil', x: 905, y: 585 },
        { kind: 'armero_entrenamiento', x: 945, y: 540 },
        { kind: 'barrel', x: 620, y: 555 }
      );
    } else {
      base.npcs.push({
        id: 'mercader_refugio',
        kind: 'mercader',
        name: meta.isHierro ? 'Intendente de Hierro' : 'Intendente del Alba',
        faction: npcFaction,
        x: 800,
        y: 575,
        radius: 18
      });
      base.props.push(
        { kind: 'torch', x: 605, y: 505 },
        { kind: 'torch', x: 995, y: 505 },
        { kind: 'barrel', x: 620, y: 545 },
        { kind: 'armero_entrenamiento', x: 950, y: 545 }
      );
    }
    base.doors.push({
      id: `exit_${mapId}`,
      kind: 'interior_exit',
      x: 800,
      y: 830,
      targetMap: meta.parentMap,
      targetX: 800,
      targetY: 740,
      label: 'Salir al Exterior',
      color: '#FDE047'
    });
  }

  // Añadir puertas de entrada activas a todas las edificaciones exteriores (Taberna, Herrería, Refugios)
  if (!base.isInterior && !base.isBossChamber && base.buildings.length > 0) {
    for (const b of base.buildings) {
      const side = b.isHierro ? 'hierro' : 'alba';
      const kindSuffix = b.id === 'forja' ? 'forja' : b.id === 'refugio' ? 'refugio' : 'taberna';
      const targetMap = `interior_${kindSuffix}_${side}`;
      if (MAPS_META[targetMap]) {
        base.doors.push({
          id: `door_${b.id}_${side}`,
          kind: 'building_door',
          x: Math.round(b.x + b.w / 2),
          y: Math.round(b.y + b.h + 12),
          targetMap,
          targetX: 800,
          targetY: 790,
          label: `Entrar a ${b.label}`,
          color: b.isHierro ? '#EF4444' : '#38BDF8'
        });
      }
    }
  }

  // Instanciar a los Personajes Principales y Secundarios con IA Mixta en sus territorios
  const aiPositionsByMap = {
    aldea: {
      paladina_alba: { x: 640, y: 590 },
      explorador_alba: { x: 560, y: 740 },
      cronista_vespera: { x: 860, y: 555 }
    },
    aldea_hierro: {
      guerrero_hierro: { x: 980, y: 610 },
      chamana_hierro: { x: 960, y: 750 },
      asedio_korgath: { x: 640, y: 610 }
    },
    estepas_hierro: {
      guerrero_hierro: { x: 860, y: 740 },
      asedio_korgath: { x: 720, y: 780 }
    },
    fundicion_hierro: {
      chamana_hierro: { x: 880, y: 940 }
    },
    bosque: {
      explorador_alba: { x: 740, y: 960 },
      paladina_alba: { x: 850, y: 980 },
      cronista_vespera: { x: 680, y: 1050 }
    },
    cueva: {
      cronista_vespera: { x: 720, y: 1080 }
    },
    desierto: {
      guerrero_hierro: { x: 760, y: 1030 },
      chamana_hierro: { x: 840, y: 1045 },
      asedio_korgath: { x: 690, y: 1060 }
    },
    montanas: {
      paladina_alba: { x: 220, y: 1125 },
      explorador_alba: { x: 355, y: 1125 },
      guerrero_hierro: { x: 1215, y: 1125 },
      chamana_hierro: { x: 1365, y: 1135 }
    },
    fortaleza: {
      asedio_korgath: { x: 730, y: 1060 },
      cronista_vespera: { x: 870, y: 1060 }
    }
  };

  const mapAiCoords = aiPositionsByMap[mapId] || {};
  const nowMs = Date.now();
  for (const [aiId, def] of Object.entries(AI_CHARACTERS_DEFS)) {
    const mem = getCharacterMemory(aiId);
    const isCompanion = (mem.companionUntil || 0) > nowMs;
    const pos = mapAiCoords[aiId] || (isCompanion ? { x: 780, y: 740 } : null);
    if (!pos) continue;

    base.npcs.push({
      id: aiId,
      aiId,
      isAiHero: true,
      kind: def.spriteKind,
      heroAssetKey: def.heroAssetKey,
      name: `${def.name} (${def.title})`,
      shortName: def.name,
      title: def.title,
      faction: def.faction,
      profession: def.profession,
      x: pos.x,
      y: pos.y,
      homeX: pos.x,
      homeY: pos.y,
      targetX: pos.x,
      targetY: pos.y,
      vx: 0,
      vy: 0,
      hp: def.maxHp,
      maxHp: def.maxHp,
      atk: def.atk,
      def: def.def,
      speed: def.speed,
      radius: 18,
      goal: mem.goal || def.preferredGoals[0],
      emotion: isCompanion ? 'siguiendo' : (mem.emotion || 'neutral'),
      hostile: Boolean(mem.hostile),
      isCompanion,
      fleeing: false,
      actionTimer: 0,
      attackCd: 0,
      goalTimer: 12 + Math.random() * 10,
      workAnimTimer: 0,
      hitFlash: 0,
      marker: '★'
    });
  }

  // Bandera de control territorial disputado en cada mapa
  const defaultTerritoryOwner =
    mapId === 'aldea_hierro' || mapId === 'estepas_hierro' || mapId === 'fundicion_hierro' || mapId === 'desierto'
      ? 'hierro'
      : mapId === 'aldea' || mapId === 'bosque'
      ? 'alba'
      : (faction === 'hierro' ? 'hierro' : 'alba');
  const owner = getAiState().territoryOwner?.[mapId] || defaultTerritoryOwner;
  base.territoryFaction = owner;

  // Fase 11: Enriquecimiento ambiental de flora, rocas y fauna viva propia de cada continente/ciudad
  if (!base.isInterior && !base.isBossChamber) {
    let seed = 0;
    for (let i = 0; i < mapId.length; i++) seed = (seed * 31 + mapId.charCodeAt(i)) >>> 0;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const isClearSpot = (x, y, pad = 70) => {
      if (x < 95 || x > MAP_WIDTH - 95 || y < 130 || y > MAP_HEIGHT - 110) return false;
      if (Math.abs(x - 800) < 125) return false; // mantener camino central despejado
      for (const b of base.buildings) {
        if (x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad) return false;
      }
      for (const pt of base.portals) {
        if (Math.hypot(x - pt.x, y - pt.y) < pad + 45) return false;
      }
      for (const dr of base.doors) {
        if (Math.hypot(x - dr.x, y - dr.y) < pad + 40) return false;
      }
      for (const f of base.campfires) {
        if (Math.hypot(x - f.x, y - f.y) < pad + 35) return false;
      }
      for (const w of base.waterRects) {
        if (x > w.x - 24 && x < w.x + w.w + 24 && y > w.y - 24 && y < w.y + w.h + 24) return false;
      }
      for (const s of base.safeBoxes) {
        if (x > s.x - 20 && x < s.x + s.w + 20 && y > s.y - 20 && y < s.y + s.h + 20) return false;
      }
      return true;
    };

    const biomeCfg = {
      aldea: {
        trees: ['oak', 'oak'], treeCount: 14,
        props: [{ kind: 'bush' }, { kind: 'flower', color: '#60A5FA' }, { kind: 'flower', color: '#FDE047' }, { kind: 'flower', color: '#F472B6' }],
        propCount: 22,
        wildlife: ['mariposa', 'mariposa', 'ave_alba'], wildlifeCount: 10
      },
      bosque: {
        trees: ['oak', 'oak', 'purple_pine'], treeCount: 24,
        props: [{ kind: 'bush' }, { kind: 'flower', color: '#4ADE80' }, { kind: 'flower', color: '#FDE047' }, { kind: 'roca_nevada' }],
        propCount: 24,
        wildlife: ['mariposa', 'ave_alba', 'mariposa'], wildlifeCount: 12
      },
      cueva: {
        trees: ['purple_pine'], treeCount: 6,
        props: [{ kind: 'ruin_pillar' }, { kind: 'void_crystal_giant' }],
        propCount: 6,
        wildlife: ['murcielago', 'espora'], wildlifeCount: 11
      },
      desierto: {
        trees: ['dry_palm', 'dead'], treeCount: 12,
        props: [{ kind: 'arbusto_seco' }, { kind: 'rocas_desierto' }, { kind: 'craneo_desierto' }],
        propCount: 16,
        wildlife: ['lagarto', 'cuervo'], wildlifeCount: 9
      },
      aldea_hierro: {
        trees: ['dead', 'dry_palm'], treeCount: 12,
        props: [{ kind: 'arbusto_seco' }, { kind: 'rocas_desierto' }],
        propCount: 14,
        wildlife: ['cuervo'], wildlifeCount: 8
      },
      estepas_hierro: {
        trees: ['dead', 'dry_palm'], treeCount: 16,
        props: [{ kind: 'arbusto_seco' }, { kind: 'rocas_desierto' }, { kind: 'craneo_desierto' }],
        propCount: 18,
        wildlife: ['cuervo', 'lagarto'], wildlifeCount: 10
      },
      fundicion_hierro: {
        trees: ['dead', 'snow_pine'], treeCount: 12,
        props: [{ kind: 'rocas_desierto' }, { kind: 'arbusto_seco' }],
        propCount: 14,
        wildlife: ['cuervo', 'espora'], wildlifeCount: 8
      },
      montanas: {
        trees: ['snow_pine', 'snow_pine'], treeCount: 20,
        props: [{ kind: 'roca_nevada' }, { kind: 'pino_congelado' }, { kind: 'ice_crystal' }],
        propCount: 18,
        wildlife: ['liebre', 'ave_hielo'], wildlifeCount: 10
      },
      fortaleza: {
        trees: ['dead', 'purple_pine'], treeCount: 8,
        props: [{ kind: 'dark_statue' }, { kind: 'ruin_pillar' }],
        propCount: 8,
        wildlife: ['wisp_vacio', 'murcielago'], wildlifeCount: 10
      }
    }[mapId];

    if (biomeCfg) {
      let placedTrees = 0;
      for (let tries = 0; tries < biomeCfg.treeCount * 6 && placedTrees < biomeCfg.treeCount; tries++) {
        const tx = Math.round(110 + rand() * (MAP_WIDTH - 220));
        const ty = Math.round(150 + rand() * (MAP_HEIGHT - 280));
        if (!isClearSpot(tx, ty, 68)) continue;
        if (base.trees.some((t) => Math.hypot(t.x - tx, t.y - ty) < 88)) continue;
        const style = biomeCfg.trees[Math.floor(rand() * biomeCfg.trees.length)];
        base.trees.push({ x: tx, y: ty, style });
        placedTrees++;
      }
      let placedProps = 0;
      for (let tries = 0; tries < biomeCfg.propCount * 5 && placedProps < biomeCfg.propCount; tries++) {
        const px = Math.round(110 + rand() * (MAP_WIDTH - 220));
        const py = Math.round(150 + rand() * (MAP_HEIGHT - 280));
        if (!isClearSpot(px, py, 52)) continue;
        if (base.props.some((pr) => Math.hypot(pr.x - px, pr.y - py) < 62)) continue;
        const tpl = biomeCfg.props[Math.floor(rand() * biomeCfg.props.length)];
        base.props.push({ ...tpl, x: px, y: py });
        placedProps++;
      }
      for (let wi = 0; wi < biomeCfg.wildlifeCount; wi++) {
        const wx = Math.round(160 + rand() * (MAP_WIDTH - 320));
        const wy = Math.round(190 + rand() * (MAP_HEIGHT - 360));
        const kind = biomeCfg.wildlife[wi % biomeCfg.wildlife.length];
        base.wildlife.push({
          kind,
          x: wx,
          y: wy,
          homeX: wx,
          homeY: wy,
          vx: (rand() - 0.5) * 40,
          vy: (rand() - 0.5) * 40,
          phase: rand() * Math.PI * 2,
          changeTimer: 1.2 + rand() * 2.5
        });
      }
    }
  }

  return base;
}

export function drawMapGround(ctx, map, faction, time) {
  const W = map.width;
  const H = map.height;

  // Helper para dibujar bordillos de piedra y mechones orgánicos de césped en los bordes de caminos/plazas
  const drawStoneCurbRect = (rx, ry, rw, rh, isAlbaStyle = true) => {
    const curbBase = isAlbaStyle ? '#475569' : '#451A03';
    const curbStone = isAlbaStyle ? '#94A3B8' : '#78350F';
    const curbHi = isAlbaStyle ? '#CBD5E1' : '#9A5B3A';
    // Sombra exterior del bordillo sobre el césped
    ctx.fillStyle = 'rgba(10, 13, 18, 0.35)';
    ctx.fillRect(rx - 8, ry - 8, rw + 16, rh + 16);

    // Bloques de bordillo superior e inferior
    for (let x = rx - 6; x < rx + rw + 6; x += 24) {
      const bw = Math.min(22, rx + rw + 6 - x);
      ctx.fillStyle = curbBase;
      ctx.fillRect(x, ry - 6, bw, 8);
      ctx.fillRect(x, ry + rh - 2, bw, 8);
      ctx.fillStyle = curbStone;
      ctx.fillRect(x + 1, ry - 5, bw - 2, 5);
      ctx.fillRect(x + 1, ry + rh - 1, bw - 2, 5);
      ctx.fillStyle = curbHi;
      ctx.fillRect(x + 1, ry - 5, bw - 2, 2);
      ctx.fillRect(x + 1, ry + rh - 1, bw - 2, 2);
    }
    // Bloques de bordillo izquierdo y derecho
    for (let y = ry + 4; y < ry + rh - 6; y += 24) {
      const bh = Math.min(22, ry + rh - 4 - y);
      ctx.fillStyle = curbBase;
      ctx.fillRect(rx - 6, y, 8, bh);
      ctx.fillRect(rx + rw - 2, y, 8, bh);
      ctx.fillStyle = curbStone;
      ctx.fillRect(rx - 5, y + 1, 5, bh - 2);
      ctx.fillRect(rx + rw - 1, y + 1, 5, bh - 2);
      ctx.fillStyle = curbHi;
      ctx.fillRect(rx - 5, y + 1, 2, bh - 2);
    }
    // Mechones orgánicos de pasto invadiendo suavemente las orillas (si es Villa Alba)
    if (isAlbaStyle) {
      ctx.fillStyle = '#22C55E';
      for (let x = rx + 12; x < rx + rw - 12; x += 48) {
        ctx.fillRect(x, ry - 3, 6, 4);
        ctx.fillRect(x + 20, ry + rh - 1, 6, 4);
      }
      for (let y = ry + 18; y < ry + rh - 18; y += 52) {
        ctx.fillRect(rx - 3, y, 4, 6);
        ctx.fillRect(rx + rw - 1, y + 16, 4, 6);
      }
    }
  };

  // Helper para cercas de madera con postes, travesaños y sombra 16-bit
  const drawWoodenFenceRect = (fx, fy, fw, fh) => {
    ctx.fillStyle = 'rgba(10, 13, 18, 0.32)';
    ctx.fillRect(fx - 2, fy + 4, fw + 4, 6);
    ctx.fillRect(fx - 2, fy + fh + 2, fw + 4, 6);

    // Travesaños horizontales dobles
    ctx.fillStyle = '#451A03';
    ctx.fillRect(fx, fy - 4, fw, 4);
    ctx.fillRect(fx, fy + 2, fw, 3);
    ctx.fillRect(fx, fy + fh - 4, fw, 4);
    ctx.fillRect(fx, fy + fh + 2, fw, 3);
    ctx.fillStyle = '#92400E';
    ctx.fillRect(fx, fy - 3, fw, 2);
    ctx.fillRect(fx, fy + fh - 3, fw, 2);

    // Travesaños laterales
    ctx.fillStyle = '#451A03';
    ctx.fillRect(fx - 2, fy, 4, fh);
    ctx.fillRect(fx + fw - 2, fy, 4, fh);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(fx - 1, fy, 2, fh);
    ctx.fillRect(fx + fw - 1, fy, 2, fh);

    // Postes verticales de madera cada 38px
    for (let px = fx; px <= fx + fw; px += 38) {
      ctx.fillStyle = '#0D0A14';
      ctx.fillRect(px - 4, fy - 10, 8, 16);
      ctx.fillRect(px - 4, fy + fh - 10, 8, 16);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(px - 3, fy - 9, 6, 14);
      ctx.fillRect(px - 3, fy + fh - 9, 6, 14);
      ctx.fillStyle = '#B45309';
      ctx.fillRect(px - 3, fy - 9, 6, 3);
      ctx.fillRect(px - 3, fy + fh - 9, 6, 3);
    }
  };

  if (map.id === 'aldea' || map.id === 'aldea_hierro') {
    const isAlba = map.id === 'aldea';
    ctx.fillStyle = getTexturePattern(ctx, isAlba ? 'grass_lush' : 'dirt_hierro') || (isAlba ? '#3B6E3A' : '#6B4226');
    ctx.fillRect(0, 0, W, H);

    // Plaza central con adoquín o tierra apisonada + bordillos de piedra tallada
    ctx.fillStyle = getTexturePattern(ctx, isAlba ? 'cobble_alba' : 'dirt_road') || '#94A3B8';
    ctx.fillRect(340, 420, 920, 480);
    drawStoneCurbRect(340, 420, 920, 480, isAlba);

    // Camino norte al portal con bordillos
    ctx.fillStyle = getTexturePattern(ctx, isAlba ? 'cobble_alba' : 'dirt_road') || '#CBD5E1';
    ctx.fillRect(735, 100, 130, 330);
    drawStoneCurbRect(735, 100, 130, 322, isAlba);
    // Empalme limpio entre camino norte y plaza
    ctx.fillStyle = getTexturePattern(ctx, isAlba ? 'cobble_alba' : 'dirt_road') || '#94A3B8';
    ctx.fillRect(738, 412, 124, 18);

    // Suelo de arena de combate y cerca de postes de madera en la Zona de Entrenamiento (Paquete 1)
    ctx.fillStyle = 'rgba(120, 83, 48, 0.38)';
    ctx.fillRect(1082, 742, 186, 111);
    if (!drawPropStructureSprite(ctx, 'cerca_h_larga', 1080, 722, 190, 32)) {
      drawWoodenFenceRect(1080, 740, 190, 115);
    } else {
      drawPropStructureSprite(ctx, 'cerca_h_larga', 1080, 836, 190, 32);
      drawPropStructureSprite(ctx, 'cerca_v', 1072, 738, 22, 115);
      drawPropStructureSprite(ctx, 'cerca_v', 1256, 738, 22, 115);
    }

    if (!isAlba) {
      ctx.fillStyle = '#451A03';
      ctx.fillRect(260, 280, 440, 18);
      ctx.fillRect(900, 280, 440, 18);
    }
  } else if (map.id === 'bosque') {
    // Sur: pasto vivo 16-bit -> Norte: pasto corrupto grisáceo
    ctx.fillStyle = getTexturePattern(ctx, 'grass_lush') || '#2F6F3E';
    ctx.fillRect(0, 540, W, H - 540);
    ctx.fillStyle = getTexturePattern(ctx, 'grass_corrupt') || '#312E3F';
    ctx.fillRect(0, 0, W, 560);
    // Transición orgánica entre ambos biomas
    const trans = ctx.createLinearGradient(0, 480, 0, 660);
    trans.addColorStop(0, 'rgba(46, 43, 58, 0.88)');
    trans.addColorStop(1, 'rgba(52, 105, 54, 0)');
    ctx.fillStyle = trans;
    ctx.fillRect(0, 480, W, 180);

    // Camino de tierra texturizado con piedras en las orillas
    ctx.fillStyle = 'rgba(45, 28, 14, 0.45)';
    ctx.fillRect(737, 160, 126, 1080);
    ctx.fillStyle = getTexturePattern(ctx, 'dirt_road') || '#8C6D49';
    ctx.fillRect(745, 160, 110, 1080);
    for (let py = 180; py < 1220; py += 36) {
      ctx.fillStyle = '#57534E';
      ctx.fillRect(739, py, 6, 8);
      ctx.fillRect(855, py + 16, 6, 8);
    }

    // Río continuo: las orillas de césped/tierra permanecen fijas en el mundo y SOLO se mueve la corriente de agua central
    if (getAsset('seamless_tiles_sheet')) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(30, 774, 1540, 124);
      ctx.clip();
      const segW = 360;
      const period = segW * 2;
      const riverShift = Math.floor(time * 24) % period;

      // 1) Corriente de agua animada en el cauce central (y = 802..872)
      let wIdx = 0;
      for (let rx = 30 - period; rx < 1570 + period; rx += segW) {
        drawSeamlessTileSprite(ctx, 'rio_agua_centro', rx + riverShift, 800, segW + 1, 74, wIdx % 2 === 1);
        wIdx++;
      }

      // 2) Orilla Norte (y = 774..806) y Orilla Sur (y = 868..898) completamente FIJAS al terreno
      let bIdx = 0;
      for (let rx = 30; rx < 1570; rx += segW) {
        const flip = bIdx % 2 === 1;
        drawSeamlessTileSprite(ctx, 'rio_orilla_top', rx, 774, segW + 1, 32, flip);
        drawSeamlessTileSprite(ctx, 'rio_orilla_bot', rx, 868, segW + 1, 30, flip);
        bIdx++;
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#334155';
      ctx.fillRect(30, 780, 1540, 110);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(30, 784, 1540, 102);
      ctx.fillStyle = getTexturePattern(ctx, 'clear_water') || '#1E40AF';
      ctx.fillRect(30, 790, 1540, 90);
    }
    const rippleSheet = getAsset('fx_ondas_agua');
    if (rippleSheet) {
      for (let rx = 140; rx < 1500; rx += 220) {
        if (rx > 680 && rx < 920) continue;
        const rFrame = Math.floor(time * 6 + rx * 0.03) % 4;
        drawFootAnchoredSprite(ctx, rippleSheet, rx, 845, 24, { frameIndex: rFrame, alpha: 0.78 });
      }
    }

    // Puente de madera vertical nativo en perspectiva 3/4 (barandillas a izquierda/derecha y entradas norte/sur abiertas)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(728, 766, 150, 140);
    if (!drawWorldUpgradeSprite(ctx, 'puente_madera_v', 722, 758, 156, 152) && !drawPropStructureSprite(ctx, 'puente_madera', 722, 764, 156, 144, true)) {
      ctx.fillStyle = '#3B2314';
      ctx.fillRect(718, 783, 164, 104);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(722, 785, 156, 100);
      ctx.fillStyle = '#92400E';
      for (let by = 791; by < 880; by += 12) {
        ctx.fillRect(728, by, 144, 8);
        ctx.fillStyle = '#B45309';
        ctx.fillRect(728, by, 144, 2);
        ctx.fillStyle = '#92400E';
      }
      ctx.fillStyle = '#3B2314';
      ctx.fillRect(718, 783, 8, 104);
      ctx.fillRect(874, 783, 8, 104);
      for (let py = 785; py <= 875; py += 28) {
        ctx.fillStyle = '#F2B63D';
        ctx.fillRect(719, py, 6, 6);
        ctx.fillRect(875, py, 6, 6);
      }
    }

    // Grietas moradas luminosas del Vacío al norte (Paquete 1) y pared de montaña
    if (!drawPropStructureSprite(ctx, 'grieta_vacio', 530, 308, 130, 32)) {
      const voidGlow = 0.55 + Math.sin(time * 4) * 0.25;
      ctx.fillStyle = `rgba(147, 51, 234, ${voidGlow * 0.45})`;
      ctx.fillRect(534, 316, 122, 16);
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(540, 320, 110, 6);
    }
    drawPropStructureSprite(ctx, 'grieta_vacio', 970, 268, 136, 32);

    ctx.fillStyle = getTexturePattern(ctx, 'cave_stone') || '#334155';
    ctx.fillRect(30, 30, 670, 160);
    ctx.fillRect(900, 30, 670, 160);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(30, 182, 670, 8);
    ctx.fillRect(900, 182, 670, 8);
  } else if (map.id === 'cueva') {
    ctx.fillStyle = getTexturePattern(ctx, 'cave_stone') || '#1B1628';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#090512';
    ctx.fillRect(30, 665, 1540, 160);
    // Bordes de abismo rocosos (Paquete 2)
    for (let ax = 30; ax < 720; ax += 138) drawPropStructureSprite(ctx, 'borde_abismo', ax, 648, 140, 56);
    for (let ax = 875; ax < 1560; ax += 138) drawPropStructureSprite(ctx, 'borde_abismo', ax, 648, 140, 56);
    ctx.fillStyle = `rgba(147, 51, 234, ${0.3 + Math.sin(time * 3) * 0.12})`;
    ctx.fillRect(30, 730, 1540, 28);
    // Arena circular de runas del Vacío bajo el Jefe Malakor
    drawWorldUpgradeSprite(ctx, 'arena_malakor', 660, 178, 280, 168);
    // Puente de piedra oscura / obsidiana vertical nativo sobre el abismo
    if (!drawWorldUpgradeSprite(ctx, 'puente_obsidiana_v', 716, 646, 168, 198) && !drawPropStructureSprite(ctx, 'puente_obsidiana', 716, 646, 168, 198, true)) {
      ctx.fillStyle = getTexturePattern(ctx, 'cobble_alba') || '#475569';
      ctx.fillRect(725, 660, 150, 170);
      drawStoneCurbRect(725, 660, 150, 170, true);
    }
    // Rieles de madera y acero bajo las vagonetas de la Cueva
    if (!drawWorldUpgradeSprite(ctx, 'riel_mina', 405, 1002, 235, 36)) {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 3;
      ctx.strokeRect(430, 990, 220, 14);
    }
    drawWorldUpgradeSprite(ctx, 'riel_mina', 1020, 962, 235, 36);
  } else if (map.id === 'desierto') {
    ctx.fillStyle = getTexturePattern(ctx, 'ash_sand') || '#44403C';
    ctx.fillRect(0, 0, W, H);
    // Cráter volcánico circular de la arena del Jefe Ignis
    drawWorldUpgradeSprite(ctx, 'arena_ignis', 655, 172, 290, 174);
    // Grietas incandescentes de lava (Paquete 1)
    if (!drawPropStructureSprite(ctx, 'grieta_lava', 340, 830, 180, 32)) {
      const lavaPulse = 0.65 + Math.sin(time * 4) * 0.25;
      ctx.fillStyle = `rgba(234, 88, 12, ${lavaPulse})`;
      ctx.fillRect(340, 840, 180, 12);
    }
    drawPropStructureSprite(ctx, 'grieta_lava', 1090, 780, 210, 32);
    drawPropStructureSprite(ctx, 'grieta_lava', 520, 400, 130, 28);
  } else if (map.id === 'montanas') {
    ctx.fillStyle = getTexturePattern(ctx, 'snow_ground') || '#CBD5E1';
    ctx.fillRect(0, 0, W, H);
    // Círculo rúnico congelado de la arena del Jefe Boreas
    drawWorldUpgradeSprite(ctx, 'arena_boreas', 660, 170, 280, 168);
    // Lago congelado con grietas y patrón continuo sin costuras (seamless_tiles_sheet)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(280, 420, 1040, 310, 26);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = getTexturePattern(ctx, 'ice_lake') || '#7DD3FC';
    ctx.fillRect(280, 420, 1040, 310);
    ctx.restore();
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  } else if (map.id === 'fortaleza') {
    ctx.fillStyle = getTexturePattern(ctx, 'obsidian_floor') || '#120D1D';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#06030C';
    ctx.fillRect(30, 895, 650, 375);
    ctx.fillRect(920, 895, 650, 375);
    for (let ax = 30; ax < 670; ax += 138) drawPropStructureSprite(ctx, 'borde_abismo', ax, 882, 140, 56);
    for (let ax = 920; ax < 1560; ax += 138) drawPropStructureSprite(ctx, 'borde_abismo', ax, 882, 140, 56);
    // Puente de obsidiana vertical nativo a la entrada de la Fortaleza
    ctx.fillStyle = getTexturePattern(ctx, 'obsidian_floor') || '#27203A';
    ctx.fillRect(680, 890, 240, 370);
    if (!drawWorldUpgradeSprite(ctx, 'puente_obsidiana_v', 676, 890, 248, 190)) {
      drawPropStructureSprite(ctx, 'puente_obsidiana', 676, 890, 248, 190, true);
    }
    if (!drawWorldUpgradeSprite(ctx, 'puente_obsidiana_v', 676, 1075, 248, 190)) {
      drawPropStructureSprite(ctx, 'puente_obsidiana', 676, 1075, 248, 190, true);
    }
    // Alfombra imperial púrpura y dorada continua hacia el Trono de Vaelor (seamless_tiles_sheet)
    ctx.fillStyle = '#3B0764';
    ctx.fillRect(746, 275, 108, 960);
    if (getAsset('seamless_tiles_sheet')) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(742, 275, 116, 960);
      ctx.clip();
      for (let cy = 275; cy < 1235; cy += 180) {
        drawSeamlessTileSprite(ctx, 'alfombra_continua', 742, cy, 116, 180);
      }
      ctx.restore();
      // Remate dorado superior e inferior del pasillo real
      ctx.fillStyle = '#D9A441';
      ctx.fillRect(744, 275, 112, 4);
      ctx.fillRect(744, 1231, 112, 4);
    } else {
      for (let cy = 275; cy < 1180; cy += 120) {
        drawPropStructureSprite(ctx, 'tile_alfombra_real', 744, cy, 112, 124);
      }
    }
    // Sello imperial octogonal de la arena del Jefe Vaelor frente al Trono
    drawWorldUpgradeSprite(ctx, 'arena_vaelor', 665, 195, 270, 162);
    drawPropStructureSprite(ctx, 'grieta_vacio', 420, 448, 140, 32);
    drawPropStructureSprite(ctx, 'grieta_vacio', 1040, 448, 140, 32);
  } else if (map.id === 'estepas_hierro') {
    // Estepas de Sangre (Territorio Hierro 1): tierra rojiza apisonada con camino central de guerra hacia el norte
    ctx.fillStyle = getTexturePattern(ctx, 'dirt_hierro') || '#6B4226';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = getTexturePattern(ctx, 'dirt_road') || '#8C6D49';
    ctx.fillRect(735, 90, 130, 1130);
    drawStoneCurbRect(735, 90, 130, 1130, false);
    ctx.fillStyle = getTexturePattern(ctx, 'dirt_road') || '#8C6D49';
    ctx.fillRect(580, 580, 440, 260);
    drawStoneCurbRect(580, 580, 440, 260, false);
    drawPropStructureSprite(ctx, 'grieta_lava', 340, 820, 180, 32);
    drawPropStructureSprite(ctx, 'grieta_lava', 1080, 740, 180, 32);
  } else if (map.id === 'fundicion_hierro') {
    // Cañón de la Fundición (Territorio Hierro 2): sur volcánico de forja -> abismo de lava con puente -> norte nevado hacia Montañas Heladas
    ctx.fillStyle = getTexturePattern(ctx, 'ash_sand') || '#44403C';
    ctx.fillRect(0, 340, W, H - 340);
    ctx.fillStyle = getTexturePattern(ctx, 'snow_ground') || '#CBD5E1';
    ctx.fillRect(0, 0, W, 360);
    const transIce = ctx.createLinearGradient(0, 290, 0, 440);
    transIce.addColorStop(0, 'rgba(203, 213, 225, 0.92)');
    transIce.addColorStop(1, 'rgba(68, 64, 60, 0)');
    ctx.fillStyle = transIce;
    ctx.fillRect(0, 290, W, 150);

    // Camino central de la Fundición
    ctx.fillStyle = getTexturePattern(ctx, 'dirt_road') || '#78350F';
    ctx.fillRect(740, 90, 120, 1130);

    // Foso del Cañón de Lava en el centro (y = 645..805) con puente de obsidiana/hierro
    ctx.fillStyle = '#1C0D06';
    ctx.fillRect(30, 645, 1540, 160);
    for (let ax = 30; ax < 720; ax += 138) drawPropStructureSprite(ctx, 'borde_abismo', ax, 632, 140, 56);
    for (let ax = 875; ax < 1560; ax += 138) drawPropStructureSprite(ctx, 'borde_abismo', ax, 632, 140, 56);
    ctx.fillStyle = `rgba(234, 88, 12, ${0.42 + Math.sin(time * 3.5) * 0.14})`;
    ctx.fillRect(30, 708, 1540, 34);
    if (!drawWorldUpgradeSprite(ctx, 'puente_obsidiana_v', 716, 628, 168, 198)) {
      drawPropStructureSprite(ctx, 'puente_obsidiana', 716, 628, 168, 198, true);
    }
    drawWorldUpgradeSprite(ctx, 'riel_mina', 395, 442, 235, 36);
    drawWorldUpgradeSprite(ctx, 'riel_mina', 1030, 442, 235, 36);
  } else if (map.isBossChamber) {
    // Fondo abismal exterior alrededor de la habitación del templo (640x540: x=480..1120, y=360..900)
    ctx.fillStyle = '#06040C';
    ctx.fillRect(0, 0, W, H);
    const floorTex =
      map.id === 'camara_ignis'
        ? (getTexturePattern(ctx, 'ash_sand') || '#291512')
        : map.id === 'camara_boreas'
        ? (getTexturePattern(ctx, 'snow_ground') || '#1E293B')
        : (getTexturePattern(ctx, 'cave_stone') || '#1B1628');
    ctx.fillStyle = floorTex;
    ctx.fillRect(480, 360, 640, 540);
    // Pasillo / alfombra de templo temática hacia el altar del Jefe
    ctx.fillStyle =
      map.id === 'camara_ignis'
        ? 'rgba(154, 52, 18, 0.55)'
        : map.id === 'camara_boreas'
        ? 'rgba(14, 116, 144, 0.45)'
        : 'rgba(88, 28, 135, 0.52)';
    ctx.fillRect(740, 420, 120, 460);
    ctx.strokeStyle =
      map.id === 'camara_ignis' ? '#F97316' : map.id === 'camara_boreas' ? '#38BDF8' : '#C084FC';
    ctx.lineWidth = 2;
    ctx.strokeRect(740, 420, 120, 460);
    // Muros de piedra del templo
    const wallCol =
      map.id === 'camara_ignis' ? '#7C2D12' : map.id === 'camara_boreas' ? '#0284C7' : '#6D28D9';
    ctx.strokeStyle = wallCol;
    ctx.lineWidth = 6;
    ctx.strokeRect(480, 360, 640, 540);
    ctx.strokeStyle = '#0B0F1A';
    ctx.lineWidth = 3;
    ctx.strokeRect(474, 354, 652, 552);
    // Sello/arena central del Jefe
    const arenaKey =
      map.id === 'camara_malakor'
        ? 'arena_malakor'
        : map.id === 'camara_ignis'
        ? 'arena_ignis'
        : map.id === 'camara_boreas'
        ? 'arena_boreas'
        : 'arena_vaelor';
    drawWorldUpgradeSprite(ctx, arenaKey, 665, 425, 270, 162);
  } else if (map.isInterior) {
    const meta = MAPS_META[map.id] || {};
    ctx.fillStyle = '#09080E';
    ctx.fillRect(0, 0, W, H);
    // Habitación compacta (480x390: x=560..1040, y=460..850)
    const floorCol = meta.interiorKind === 'forja' ? (getTexturePattern(ctx, 'cobble_alba') || '#334155') : '#5C3A21';
    ctx.fillStyle = floorCol;
    ctx.fillRect(560, 460, 480, 390);
    if (meta.interiorKind !== 'forja') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let py = 460; py < 850; py += 20) {
        ctx.fillRect(560, py, 480, 2);
      }
      for (let px = 560; px < 1040; px += 48) {
        ctx.fillRect(px, 460, 1, 390);
      }
    }
    // Pared superior decorativa + chimenea/fragua empotrada
    ctx.fillStyle = meta.isHierro ? '#3F1D1D' : '#3B2314';
    ctx.fillRect(560, 460, 480, 42);
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(760, 456, 80, 46);
    ctx.fillStyle = '#F97316';
    const fireGlow = 0.72 + Math.sin(time * 7) * 0.22;
    ctx.globalAlpha = fireGlow;
    ctx.fillRect(776, 474, 48, 24);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(788, 480, 24, 14);
    ctx.globalAlpha = 1;
    // Muros exteriores de la habitación
    ctx.strokeStyle = meta.isHierro ? '#7F1D1D' : '#78350F';
    ctx.lineWidth = 8;
    ctx.strokeRect(560, 460, 480, 390);
    // Alfombra tejida compacta con flecos
    ctx.fillStyle = meta.isHierro ? '#6B1D1D' : '#1E3A8A';
    ctx.fillRect(710, 625, 180, 145);
    ctx.strokeStyle = '#F2B63D';
    ctx.lineWidth = 2;
    ctx.strokeRect(714, 629, 172, 137);
    if (meta.interiorKind === 'taberna') {
      // Barra de taberna + mesas acogedoras con bancos
      ctx.fillStyle = '#3B2314';
      ctx.fillRect(710, 588, 180, 24);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(714, 591, 172, 8);
      for (const [tx, ty] of [[635, 675], [920, 675], [635, 760], [920, 760]]) {
        ctx.fillStyle = '#29170B';
        ctx.fillRect(tx, ty, 44, 28);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(tx + 3, ty + 3, 38, 18);
        ctx.fillStyle = '#D9A441';
        ctx.fillRect(tx + 10, ty + 8, 6, 7);
        ctx.fillRect(tx + 28, ty + 7, 6, 7);
      }
    }
    // Halo cálido de chimenea sobre el centro
    const warm = ctx.createRadialGradient(800, 515, 16, 800, 580, 260);
    warm.addColorStop(0, 'rgba(251, 146, 60, 0.22)');
    warm.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = warm;
    ctx.fillRect(560, 460, 480, 390);
  }

  // Muros perimetrales / acantilados de 8 piezas (Norte, Sur, Oeste, Este + 4 Esquinas) por bioma (9-Slice)
  const borderBiomeKey =
    map.id === 'montanas'
      ? 'nieve'
      : map.id === 'desierto' || map.id === 'estepas_hierro' || map.id === 'fundicion_hierro'
      ? 'desierto'
      : map.id === 'cueva' || map.id === 'fortaleza'
      ? 'cueva'
      : 'bosque';
  if (!drawBiomePerimeterFrame(ctx, borderBiomeKey, W, H)) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, W, 30);
    ctx.fillRect(0, H - 30, W, 30);
    ctx.fillRect(0, 0, 30, H);
    ctx.fillRect(W - 30, 0, 30, H);
  }

  // Zonas de Terreno (Estanques orgánicos naturales para Lava y Agua Corrupta, y orilla redondeada para Agua Clara)
  for (const tz of map.terrainZones || []) {
    const pulse = 0.14 + Math.sin(time * 4.5 + tz.x * 0.02) * 0.07;
    if (tz.kind === 'lava' && drawWorldUpgradeSprite(ctx, 'lago_lava_organico', tz.x - 14, tz.y - 12, tz.w + 28, tz.h + 24)) {
      ctx.save();
      ctx.fillStyle = `rgba(251, 146, 60, ${(pulse * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(tz.x + tz.w / 2, tz.y + tz.h / 2, tz.w * 0.42, tz.h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }
    if (tz.kind === 'corrupt_water' && drawWorldUpgradeSprite(ctx, 'lago_corrupto_organico', tz.x - 14, tz.y - 12, tz.w + 28, tz.h + 24)) {
      ctx.save();
      ctx.fillStyle = `rgba(168, 85, 247, ${(pulse * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(tz.x + tz.w / 2, tz.y + tz.h / 2, tz.w * 0.42, tz.h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }
    if (tz.kind === 'shallow_water' && drawWorldUpgradeSprite(ctx, 'oasis_desierto', tz.x - 16, tz.y - 30, tz.w + 32, tz.h + 42)) {
      continue;
    }

    const patName =
      tz.kind === 'lava'
        ? 'lava_pool'
        : tz.kind === 'corrupt_water'
        ? 'corrupt_lake'
        : 'clear_water';
    const fallbackCol =
      tz.kind === 'lava'
        ? '#EA580C'
        : tz.kind === 'corrupt_water'
        ? '#4C1D95'
        : '#0284C7';
    const rimCol =
      tz.kind === 'lava'
        ? '#7C2D12'
        : tz.kind === 'corrupt_water'
        ? '#3B0764'
        : '#0369A1';
    const glowCol =
      tz.kind === 'lava'
        ? 'rgba(234, 88, 12, 0.28)'
        : tz.kind === 'corrupt_water'
        ? 'rgba(147, 51, 234, 0.26)'
        : 'rgba(56, 189, 248, 0.22)';

    ctx.save();
    ctx.fillStyle = glowCol;
    ctx.beginPath();
    ctx.roundRect(tz.x - 6, tz.y - 6, tz.w + 12, tz.h + 12, 26);
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(tz.x, tz.y, tz.w, tz.h, 20);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = getTexturePattern(ctx, patName) || fallbackCol;
    ctx.fillRect(tz.x, tz.y, tz.w, tz.h);
    ctx.fillStyle = `rgba(186, 230, 253, ${(pulse * 0.65).toFixed(2)})`;
    ctx.fillRect(tz.x, tz.y, tz.w, tz.h);
    ctx.restore();

    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // Animaciones de agua/río/cascada en bucle + escaleras + detalles de suelo sin colisión (Recurso 2 y 4)
  for (const al of map.animatedLoops || []) {
    if (al.kind === 'anim_river_horiz' || al.kind === 'anim_water_wave') {
      const shift = Math.floor(time * 26) % 24;
      drawMapSheetSprite(ctx, al.kind, al.x - shift * 0.5, al.y, al.w + 12, al.h, time);
    } else {
      drawMapSheetSprite(ctx, al.kind, al.x, al.y, al.w, al.h, time);
    }
  }
  for (const st of map.stairs || []) {
    drawMapSheetSprite(ctx, st.kind, st.x, st.y, st.w, st.h, time);
  }
  for (const gd of map.groundDetails || []) {
    drawMapSheetSprite(ctx, gd.kind, gd.x - gd.w * 0.5, gd.y - gd.h * 0.5, gd.w, gd.h, time);
  }

  // Variaciones orgánicas del suelo por bioma (claros de terreno, parches de transición, guijarros, flores, grietas y musgo)
  // distribuidos determinísticamente para que ninguna región del mapa tenga un piso monótono o repetitivo.
  let floorSeed = 907;
  for (let i = 0; i < map.id.length; i++) floorSeed = (floorSeed * 33 + map.id.charCodeAt(i)) >>> 0;
  const nextFloorRnd = () => {
    floorSeed = (floorSeed * 1664525 + 1013904223) >>> 0;
    return (floorSeed & 0xffff) / 0x10000;
  };

  const isGrassMap = map.id === 'aldea' || map.id === 'bosque';
  const isHierroOrDesert = map.id === 'aldea_hierro' || map.id === 'estepas_hierro' || map.id === 'fundicion_hierro' || map.id === 'desierto';
  const isCaveOrVoid = map.id === 'cueva' || map.id === 'fortaleza';
  const isSnowMap = map.id === 'montanas';

  // 1) Claros de iluminación / variación cromática orgánica sobre el terreno base
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const px = 110 + nextFloorRnd() * (W - 220);
    const py = 110 + nextFloorRnd() * (H - 220);
    const rx = 55 + nextFloorRnd() * 75;
    const ry = 35 + nextFloorRnd() * 48;
    if (isGrassMap) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(74, 222, 128, 0.055)' : 'rgba(20, 83, 45, 0.075)';
    } else if (isHierroOrDesert) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.055)' : 'rgba(67, 20, 7, 0.085)';
    } else if (isSnowMap) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.12)' : 'rgba(56, 189, 248, 0.065)';
    } else {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(168, 85, 247, 0.06)' : 'rgba(9, 5, 18, 0.14)';
    }
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2) Micro-detalles 16-bit de suelo de map_assets_sheet (flores, helechos, guijarros, grietas y cristales)
  const biomeFloorDoodads = isGrassMap
    ? [
        ['doodad_flower_yellow', 24, 30],
        ['doodad_flower_purple', 26, 30],
        ['doodad_bush_flower', 32, 30],
        ['doodad_pebbles', 26, 20]
      ]
    : isHierroOrDesert
    ? [
        ['doodad_pebbles', 28, 22],
        ['doodad_dead_root', 30, 36],
        ['doodad_void_crack', 36, 24]
      ]
    : isSnowMap
    ? [
        ['doodad_crystal_blue_sm', 24, 25],
        ['doodad_pebbles', 26, 20]
      ]
    : isCaveOrVoid
    ? [
        ['doodad_void_crack', 38, 25],
        ['doodad_pebbles', 28, 22],
        ['doodad_crystal_purple_sm', 24, 24],
        ['doodad_mushroom_dark', 28, 30]
      ]
    : [];

  if (biomeFloorDoodads.length > 0) {
    for (let i = 0; i < 24; i++) {
      const dx = 90 + nextFloorRnd() * (W - 180);
      const dy = 110 + nextFloorRnd() * (H - 220);
      // Evitar dibujar encima del río del bosque o del abismo central de cueva/fundición
      if (map.id === 'bosque' && dy > 750 && dy < 920) continue;
      if ((map.id === 'cueva' || map.id === 'fundicion_hierro') && dy > 610 && dy < 840) continue;
      if (map.id === 'fortaleza' && dy > 860) continue;
      if ((map.id === 'aldea' || map.id === 'aldea_hierro') && dx > 350 && dx < 1250 && dy > 430 && dy < 890) continue;

      let entry = biomeFloorDoodads[i % biomeFloorDoodads.length];
      if (map.id === 'bosque' && dy < 530) {
        entry = i % 2 === 0 ? ['doodad_corrupt_fern', 30, 32] : ['doodad_mushroom_dark', 28, 30];
      }
      drawMapSheetSprite(ctx, entry[0], dx - entry[1] * 0.5, dy - entry[2] * 0.5, entry[1], entry[2], time);
    }
  }
}

// Simulación física independiente en coordenadas del mundo (1600x1300) para el clima (no se arrastra con la cámara del jugador)
const weatherWorldState = {
  mapId: null,
  lastTime: 0,
  particles: []
};

function ensureWeatherParticles(map, time) {
  if (weatherWorldState.mapId === map.id && weatherWorldState.particles.length > 0) return;
  weatherWorldState.mapId = map.id;
  weatherWorldState.lastTime = time;
  weatherWorldState.particles = [];
  const count =
    map.weather === 'snow'
      ? 95
      : map.weather === 'ash'
      ? 75
      : map.weather === 'void_storm'
      ? 65
      : map.weather === 'butterflies'
      ? 26
      : 0;
  for (let i = 0; i < count; i++) {
    weatherWorldState.particles.push(spawnWeatherParticle(map.weather, true, i));
  }
}

function spawnWeatherParticle(kind, randomY = false, seed = 0) {
  const wx = Math.random() * MAP_WIDTH;
  const wy = randomY ? Math.random() * MAP_HEIGHT : kind === 'void_storm' ? MAP_HEIGHT + 20 : -20;
  if (kind === 'snow') {
    return {
      wx,
      wy,
      vx: -14 + Math.random() * 28,
      vy: 58 + Math.random() * 44,
      swayFreq: 1.6 + Math.random() * 1.8,
      swayAmp: 18 + Math.random() * 22,
      phase: Math.random() * Math.PI * 2,
      size: 13 + Math.random() * 6,
      seed
    };
  }
  if (kind === 'ash') {
    return {
      wx,
      wy,
      vx: 22 + Math.random() * 26,
      vy: 38 + Math.random() * 34,
      swayFreq: 2.0 + Math.random() * 2.0,
      swayAmp: 15 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      size: 13 + Math.random() * 5,
      seed
    };
  }
  if (kind === 'void_storm') {
    return {
      wx,
      wy,
      vx: -10 + Math.random() * 20,
      vy: -(42 + Math.random() * 38),
      swayFreq: 2.4 + Math.random() * 2.2,
      swayAmp: 14 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      size: 16 + Math.random() * 6,
      seed
    };
  }
  // Mariposas del Bosque de la Fractura
  return {
    wx,
    wy: 560 + Math.random() * 680,
    vx: -24 + Math.random() * 48,
    vy: -14 + Math.random() * 28,
    swayFreq: 3.2 + Math.random() * 2.5,
    swayAmp: 22 + Math.random() * 18,
    phase: Math.random() * Math.PI * 2,
    size: 18 + Math.random() * 6,
    seed
  };
}

export function drawWeatherOverlay(ctx, map, vw, vh, time, camX = 0, camY = 0) {
  if (!map.weather) return;
  ensureWeatherParticles(map, time);
  const dt = Math.max(0.001, Math.min(0.05, time - weatherWorldState.lastTime));
  weatherWorldState.lastTime = time;

  if (map.weather === 'butterflies') {
    // Rayos de luz volumétrica (god-rays) anclados en claros reales del Bosque (no pegados a la cámara)
    const sunbeamSheet = getAsset('fx_rayos_luz');
    if (sunbeamSheet) {
      const sbFrame = Math.floor(time * 5) % 4;
      const m = getSpriteFrameMetrics(sunbeamSheet, sbFrame);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.38;
      constSpots: for (const [wx, wy, sz] of [
        [360, 580, 240],
        [1080, 620, 260],
        [480, 960, 240],
        [1140, 980, 250]
      ]) {
        const sx = Math.round(wx - camX);
        const sy = Math.round(wy - camY);
        if (sx + sz < 0 || sx > vw || sy + sz < 0 || sy > vh) continue constSpots;
        ctx.drawImage(sunbeamSheet, m.sx, m.sy, m.frameWidth, m.frameHeight, sx, sy, sz, sz);
      }
      ctx.restore();
    }
  }

  const sheetKey =
    map.weather === 'butterflies'
      ? 'fx_clima_mariposas'
      : map.weather === 'ash'
      ? 'fx_clima_ceniza'
      : map.weather === 'snow'
      ? 'fx_clima_nieve'
      : 'fx_clima_vacio';
  const sheet = getAsset(sheetKey);

  for (const p of weatherWorldState.particles) {
    // Actualizar física real en el mundo (gravedad + viento turbulento)
    const wind = Math.sin(time * p.swayFreq + p.phase) * p.swayAmp;
    p.wx += (p.vx + wind) * dt;
    p.wy += p.vy * dt;

    if (map.weather === 'butterflies') {
      p.wy += Math.cos(time * 3.5 + p.phase) * 18 * dt;
      if (p.wx < 40) { p.wx = 40; p.vx = Math.abs(p.vx); }
      if (p.wx > MAP_WIDTH - 40) { p.wx = MAP_WIDTH - 40; p.vx = -Math.abs(p.vx); }
      if (p.wy < 540) { p.wy = 540; p.vy = Math.abs(p.vy); }
      if (p.wy > MAP_HEIGHT - 40) { p.wy = MAP_HEIGHT - 40; p.vy = -Math.abs(p.vy); }
    } else if (map.weather === 'void_storm') {
      if (p.wy < -24) {
        p.wy = MAP_HEIGHT + 16;
        p.wx = Math.random() * MAP_WIDTH;
      }
      if (p.wx < 0) p.wx += MAP_WIDTH;
      if (p.wx > MAP_WIDTH) p.wx -= MAP_WIDTH;
    } else {
      // Nieve o ceniza cayendo con gravedad real hacia el suelo del mundo
      if (p.wy > MAP_HEIGHT + 24) {
        p.wy = -16;
        p.wx = Math.random() * MAP_WIDTH;
      }
      if (p.wx < 0) p.wx += MAP_WIDTH;
      if (p.wx > MAP_WIDTH) p.wx -= MAP_WIDTH;
    }

    // Convertir de coordenada del mundo a coordenada de cámara visible
    const sx = p.wx - camX;
    const sy = p.wy - camY;
    if (sx < -32 || sx > vw + 32 || sy < -32 || sy > vh + 32) continue;

    if (sheet) {
      const fIdx = Math.floor(time * 9 + p.seed) % 4;
      drawFootAnchoredSprite(ctx, sheet, sx, sy + 8, p.size, {
        frameIndex: fIdx,
        alpha: map.weather === 'snow' ? 0.88 : 0.82
      });
    } else {
      ctx.fillStyle =
        map.weather === 'snow'
          ? 'rgba(255, 255, 255, 0.8)'
          : map.weather === 'ash'
          ? 'rgba(251, 146, 60, 0.55)'
          : map.weather === 'void_storm'
          ? 'rgba(192, 132, 252, 0.55)'
          : '#FEF08A';
      ctx.fillRect(Math.round(sx), Math.round(sy), 4, 4);
    }
  }

  if (map.weather === 'void_storm' && Math.sin(time * 1.7) > 0.985) {
    ctx.fillStyle = 'rgba(192, 132, 252, 0.14)';
    ctx.fillRect(0, 0, vw, vh);
  }
}

/**
 * Minimapa Táctico 2.0:
 * - Soporta modo Radar Cercano (zoom 2x centrado en el jugador) y Zona Completa (1x).
 * - Fondo semitransparente con rejilla táctica, rectángulo de cámara, portales romboidales,
 *   jefes pulsantes, cofres, mercaderes/aliados y cono direccional del héroe.
 */
export function drawMinimap(mmCanvas, map, player, opts = {}) {
  if (!mmCanvas || !map || !player) return;
  const ctx = mmCanvas.getContext('2d');
  const w = mmCanvas.width;
  const h = mmCanvas.height;
  const zoom = opts.zoom && opts.zoom > 1.05 ? opts.zoom : 1;
  const t = opts.elapsed || 0;

  // Región del mapa visible en el minimapa según el nivel de zoom
  const viewW = map.width / zoom;
  const viewH = map.height / zoom;
  const viewX = zoom > 1
    ? Math.max(0, Math.min(map.width - viewW, player.x - viewW / 2))
    : 0;
  const viewY = zoom > 1
    ? Math.max(0, Math.min(map.height - viewH, player.y - viewH / 2))
    : 0;

  const sx = w / viewW;
  const sy = h / viewH;
  const toX = (wx) => (wx - viewX) * sx;
  const toY = (wy) => (wy - viewY) * sy;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
  ctx.clip();

  // Fondo táctico traslúcido acorde al bioma
  ctx.fillStyle =
    map.id === 'aldea' ? 'rgba(22, 56, 34, 0.72)' :
    map.id === 'aldea_hierro' || map.id === 'estepas_hierro' ? 'rgba(58, 22, 14, 0.74)' :
    map.id === 'fundicion_hierro' ? 'rgba(66, 36, 20, 0.74)' :
    map.id === 'bosque' ? 'rgba(18, 48, 32, 0.72)' :
    map.id === 'cueva' ? 'rgba(22, 15, 38, 0.78)' :
    map.id === 'desierto' ? 'rgba(64, 52, 36, 0.74)' :
    map.id === 'montanas' ? 'rgba(56, 78, 104, 0.74)' : 'rgba(20, 12, 36, 0.78)';
  ctx.fillRect(0, 0, w, h);

  // Rejilla táctica sutil
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  ctx.lineWidth = 1;
  for (let gx = 24; gx < w; gx += 24) {
    ctx.beginPath(); ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h); ctx.stroke();
  }
  for (let gy = 24; gy < h; gy += 24) {
    ctx.beginPath(); ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5); ctx.stroke();
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();

  // Caminos y plazas principales
  if (map.id === 'aldea' || map.id === 'aldea_hierro') {
    ctx.fillStyle = map.id === 'aldea_hierro' ? 'rgba(146, 64, 14, 0.58)' : 'rgba(100, 116, 139, 0.55)';
    ctx.fillRect(toX(340), toY(420), 920 * sx, 480 * sy);
    ctx.fillRect(toX(735), toY(100), 130 * sx, 330 * sy);
  } else if (map.id === 'estepas_hierro' || map.id === 'fundicion_hierro') {
    ctx.fillStyle = 'rgba(140, 109, 73, 0.52)';
    ctx.fillRect(toX(735), toY(90), 130 * sx, 1130 * sy);
  } else if (map.id === 'bosque') {
    ctx.fillStyle = 'rgba(140, 109, 73, 0.50)';
    ctx.fillRect(toX(745), toY(160), 110 * sx, 1080 * sy);
  } else if (map.id === 'fortaleza') {
    ctx.fillStyle = 'rgba(109, 40, 217, 0.45)';
    ctx.fillRect(toX(746), toY(275), 108 * sx, 960 * sy);
  }

  // Agua / hielo / sólidos / puentes / edificios
  ctx.fillStyle = 'rgba(37, 99, 235, 0.68)';
  for (const r of map.waterRects) ctx.fillRect(toX(r.x), toY(r.y), r.w * sx, r.h * sy);
  ctx.fillStyle = 'rgba(125, 211, 252, 0.58)';
  for (const r of map.iceZones) ctx.fillRect(toX(r.x), toY(r.y), r.w * sx, r.h * sy);
  ctx.fillStyle = 'rgba(10, 15, 28, 0.62)';
  for (const r of map.solids) ctx.fillRect(toX(r.x), toY(r.y), r.w * sx, r.h * sy);
  ctx.fillStyle = '#D97706';
  for (const b of map.bridges) ctx.fillRect(toX(b.x), toY(b.y), b.w * sx, b.h * sy);
  for (const b of map.buildings) {
    ctx.fillStyle = b.roofColor || '#3B82F6';
    ctx.fillRect(toX(b.x), toY(b.y), b.w * sx, b.h * sy);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(toX(b.x), toY(b.y), b.w * sx, b.h * sy);
  }

  // Rectángulo tenue de cámara visible (especialmente útil en vista 1x)
  if (opts.camera && opts.vw && opts.vh) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(toX(opts.camera.x), toY(opts.camera.y), opts.vw * sx, opts.vh * sy);
  }

  // Zonas seguras / campamentos en el minimapa
  for (const sb of map.safeBoxes || []) {
    ctx.fillStyle = sb.x > 800 ? 'rgba(239, 68, 68, 0.18)' : 'rgba(56, 189, 248, 0.18)';
    ctx.fillRect(toX(sb.x), toY(sb.y), sb.w * sx, sb.h * sy);
  }

  // Fogatas (naranja cálido)
  ctx.fillStyle = '#FB923C';
  for (const f of map.campfires || []) {
    ctx.fillRect(toX(f.x) - 2, toY(f.y) - 2, 4, 4);
  }

  // Puertas de Cámaras de Jefes (calavera), entradas a edificios y salidas
  const doorPulse = 0.8 + Math.sin(t * 4.5) * 0.2;
  for (const dr of map.doors || []) {
    const dx = toX(dr.x);
    const dy = toY(dr.y);
    if (dr.kind === 'boss_door') {
      ctx.fillStyle = '#0D0A14';
      ctx.beginPath();
      ctx.arc(dx, dy, 5.2 * doorPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dr.color || '#EF4444';
      ctx.beginPath();
      ctx.arc(dx, dy, 3.8 * doorPulse, 0, Math.PI * 2);
      ctx.fill();
      // Mini calavera blanca en el centro
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(Math.round(dx - 2), Math.round(dy - 2), 4, 3);
      ctx.fillStyle = '#0D0A14';
      ctx.fillRect(Math.round(dx - 1), Math.round(dy - 1), 1, 1);
      ctx.fillRect(Math.round(dx + 1), Math.round(dy - 1), 1, 1);
    } else if (dr.kind === 'building_door') {
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(Math.round(dx - 1.5), Math.round(dy - 1.5), 3, 3);
    } else {
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(Math.round(dx - 2.5), Math.round(dy - 2), 5, 4);
    }
  }

  // Portales (rombos cian pulsantes)
  const pulse = 0.8 + Math.sin(t * 4.5) * 0.2;
  for (const pt of map.portals) {
    const px = toX(pt.x);
    const py = toY(pt.y);
    const pr = 4.4 * pulse;
    ctx.fillStyle = pt.color || '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(px, py - pr);
    ctx.lineTo(px + pr, py);
    ctx.lineTo(px, py + pr);
    ctx.lineTo(px - pr, py);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Cofres sin abrir (cuadro dorado con borde oscuro)
  for (const ch of map.chests) {
    if (ch.opened) continue;
    const cx = toX(ch.x);
    const cy = toY(ch.y);
    ctx.fillStyle = '#0A0D12';
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
  }

  // Aliados / NPCs diferenciados (Mercader y Herrero en verde esmeralda, resto en ámbar/azul)
  for (const npc of map.npcs) {
    if (npc.kind === 'dummy') continue;
    const nx = toX(npc.x);
    const ny = toY(npc.y);
    const isService = npc.kind === 'mercader' || npc.kind === 'herrero' || npc.kind === 'tabernero';
    ctx.fillStyle = isService ? '#4ADE80' : npc.faction === 'hierro' ? '#F87171' : '#60A5FA';
    ctx.beginPath();
    ctx.arc(nx, ny, isService ? 2.8 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Enemigos vivos y Jefes
  for (const e of map.enemies) {
    if (!e.alive) continue;
    const ex = toX(e.x);
    const ey = toY(e.y);
    if (e.isBoss) {
      const br = 5.2 * pulse;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
      ctx.beginPath(); ctx.arc(ex, ey, br + 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(ex, ey - br); ctx.lineTo(ex + br, ey); ctx.lineTo(ex, ey + br); ctx.lineTo(ex - br, ey);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(ex - 1.2, ey - 1.2, 2.4, 2.4);
    } else {
      ctx.fillStyle = '#F87171';
      ctx.fillRect(ex - 1.7, ey - 1.7, 3.4, 3.4);
    }
  }

  // Jugador: Cono luminoso de dirección + flecha blanca/dorada
  const hx = toX(player.x);
  const hy = toY(player.y);
  const ang = Math.atan2(player.dirY || 1, player.dirX || 0);

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ang);
  // Cono táctico de visión
  const coneGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 18);
  coneGrad.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
  coneGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 18, -0.52, 0.52);
  ctx.closePath();
  ctx.fill();

  // Puntero direccional del héroe
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.moveTo(5.6, 0);
  ctx.lineTo(-3.8, -3.8);
  ctx.lineTo(-2.0, 0);
  ctx.lineTo(-3.8, 3.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0A0D12';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
  ctx.restore();
}
