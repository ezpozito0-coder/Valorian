/**
 * Datos maestros — Crónicas de la Fractura (Fases 8, 9 y 10)
 * 12 Ranuras de Equipo, PM/Energía, Habilidades, Talentos, 4 Mascotas con Niveles,
 * 4 Jefes con Furia, Equipo Exclusivo y Títulos con bonos permanentes.
 */

export const MAX_LEVEL = 90;
export const EQUIP_TIERS = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90];

export const QUALITIES = [
  { id: 0, name: 'Normal', color: '#3B82F6', mult: 1.0 },
  { id: 1, name: 'Mejorado', color: '#22C55E', mult: 1.2 },
  { id: 2, name: 'Clásico', color: '#EAB308', mult: 1.45 },
  { id: 3, name: 'Épico', color: '#F97316', mult: 1.75 },
  { id: 4, name: 'Legendario', color: '#FDE047', mult: 2.15 }
];

// Exactamente 6 ranuras de defensa (izquierda) y 6 de ataque/accesorios (derecha)
export const DEFENSE_SLOTS = [
  { id: 'casco', label: 'Casco', icon: '🪖' },
  { id: 'pechera', label: 'Pechera', icon: '🛡️' },
  { id: 'guanteletes', label: 'Guanteletes', icon: '🦾' },
  { id: 'guantes', label: 'Guantes', icon: '🧤' },
  { id: 'pierneras', label: 'Pierneras', icon: '👖' },
  { id: 'botas', label: 'Botas', icon: '🥾' }
];

export const OFFENSE_SLOTS = [
  { id: 'alas', label: 'Alas', icon: '🪽' },
  { id: 'collar', label: 'Collar', icon: '📿' },
  { id: 'anillo1', label: 'Anillo 1', icon: '💍' },
  { id: 'anillo2', label: 'Anillo 2', icon: '💍' },
  { id: 'mascota', label: 'Mascota', icon: '🐾' }
];

// Ranuras centrales inferiores debajo del personaje (Arma y Escudo separados)
export const CENTER_WEAPON_SLOTS = [
  { id: 'arma', label: 'Arma', icon: '⚔️' },
  { id: 'escudo', label: 'Escudo', icon: '🛡️' }
];

// Las 12 ranuras de equipo vestible que admiten mejora individual en la Forja Rúnica
export const WEARABLE_SLOTS = [
  ...DEFENSE_SLOTS,
  ...CENTER_WEAPON_SLOTS,
  ...OFFENSE_SLOTS.filter((s) => s.id !== 'mascota')
];

export const ENCHANTMENTS = {
  fire: { id: 'fire', name: 'Llama Solar', gemId: 'gema_fuego', color: '#F97316', bonusText: '+15% Daño Ígneo y +5 ATQ', atk: 5 },
  ice: { id: 'ice', name: 'Escarcha Boreal', gemId: 'gema_hielo', color: '#38BDF8', bonusText: 'Ralentiza al golpear y +30 PM', mp: 30 },
  nature: { id: 'nature', name: 'Savia Vital', gemId: 'gema_naturaleza', color: '#22C55E', bonusText: 'Roba vida al golpear y +40 PV', hp: 40 }
};

export const TITLES = {
  vencedor_malakor: {
    id: 'vencedor_malakor',
    name: 'Vencedor de Malakor',
    bossId: 'malakor',
    bonusText: '+5% Ataque permanente',
    atkPct: 0.05
  },
  senor_ceniza: {
    id: 'senor_ceniza',
    name: 'Señor de la Ceniza',
    bossId: 'ignis',
    bonusText: '+5% Vida permanente',
    hpPct: 0.05
  },
  rompehielos: {
    id: 'rompehielos',
    name: 'Rompehielos',
    bossId: 'boreas',
    bonusText: '+5% Defensa permanente',
    defPct: 0.05
  },
  salvador_valoria: {
    id: 'salvador_valoria',
    name: 'Salvador de Valoria',
    bossId: 'vaelor',
    bonusText: '+5% a todas las estadísticas',
    allPct: 0.05
  }
};

export const BOSS_META = {
  malakor: {
    id: 'malakor',
    name: 'Malakor',
    fullName: 'Malakor, el Guardián Caído',
    mapId: 'cueva',
    level: 25,
    levelRange: 'Nv. 15–30',
    dropItemId: 'collar_sombras',
    titleId: 'vencedor_malakor',
    powers: 'Púas del Vacío · Onda Oscura',
    color: '#9333EA'
  },
  ignis: {
    id: 'ignis',
    name: 'Ignis',
    fullName: 'Ignis, el Señor de la Ceniza',
    mapId: 'desierto',
    level: 50,
    levelRange: 'Nv. 30–50',
    dropItemId: 'anillo_lava',
    titleId: 'senor_ceniza',
    powers: 'Lluvia de Ceniza · Anillo de Lava',
    color: '#EA580C'
  },
  boreas: {
    id: 'boreas',
    name: 'Boreas',
    fullName: 'Boreas, el Titán Congelado',
    mapId: 'montanas',
    level: 70,
    levelRange: 'Nv. 50–70',
    dropItemId: 'casco_escarcha',
    titleId: 'rompehielos',
    powers: 'Aliento Helado · Tormenta de Carámbanos',
    color: '#38BDF8'
  },
  vaelor: {
    id: 'vaelor',
    name: 'Vaelor',
    fullName: 'Vaelor, el Arquitecto de la Fractura',
    mapId: 'fortaleza',
    level: 90,
    levelRange: 'Nv. 70–90',
    dropItemId: 'alas_vacio',
    titleId: 'salvador_valoria',
    powers: 'Corte Dimensional · Rayo · Sombras del Trono',
    color: '#A855F7'
  }
};

export const MAPS_META = {
  aldea: {
    id: 'aldea', order: 1, territory: 'alba', name: 'Villa Alba', levelRange: 'Capital · Guardia del Alba', reqLevel: 1,
    color: '#3B82F6', spawnX: 800, spawnY: 700, mapX: 0.16, mapY: 0.74, bossId: null,
    desc: 'Capital amurallada de la Guardia del Alba con Fuente Real, Taberna, Herrería y Zona de Entrenamiento.'
  },
  bosque: {
    id: 'bosque', order: 2, territory: 'alba', name: 'Bosque de la Fractura', levelRange: 'Niveles 1–15 · Alba', reqLevel: 1,
    color: '#22C55E', spawnX: 800, spawnY: 1140, mapX: 0.24, mapY: 0.50, bossId: null,
    desc: 'Sendero Sur, Río con puente antiguo, Ruinas élficas y entrada a la Cueva del Vacío.'
  },
  cueva: {
    id: 'cueva', order: 3, territory: 'disputed', name: 'Cueva del Vacío', levelRange: 'Niveles 15–30 · Subterráneo', reqLevel: 1,
    color: '#9333EA', spawnX: 800, spawnY: 1140, mapX: 0.36, mapY: 0.70, bossId: 'malakor',
    desc: 'Túneles abisales iluminados por cristales corruptos y el Altar del Guardián Caído Malakor.'
  },
  desierto: {
    id: 'desierto', order: 4, territory: 'disputed', name: 'Desierto de Ceniza', levelRange: 'Niveles 30–50 · Tierras Áridas', reqLevel: 30,
    color: '#EA580C', spawnX: 800, spawnY: 1140, mapX: 0.46, mapY: 0.52, bossId: 'ignis',
    desc: 'Dunas calcinadas, ríos de magma y el Cráter ardiente del Señor de la Ceniza, Ignis.'
  },
  montanas: {
    id: 'montanas', order: 5, territory: 'disputed', name: 'Montañas Heladas', levelRange: 'Niveles 50–70 · Frontera Central', reqLevel: 1,
    color: '#38BDF8', spawnX: 800, spawnY: 1140, mapX: 0.54, mapY: 0.33, bossId: 'boreas',
    desc: 'Paso fronterizo nevado donde confluyen las rutas del Alba y de Hierro bajo la mirada de Boreas.'
  },
  fortaleza: {
    id: 'fortaleza', order: 6, territory: 'disputed', name: 'Fortaleza del Vacío', levelRange: 'Niveles 70–90 · Ciudadela Final', reqLevel: 70,
    color: '#A855F7', spawnX: 800, spawnY: 1140, mapX: 0.52, mapY: 0.14, bossId: 'vaelor',
    desc: 'Epicentro de la Fractura y Salón del Trono donde aguarda Vaelor.'
  },
  fundicion_hierro: {
    id: 'fundicion_hierro', order: 7, territory: 'hierro', name: 'Cañón de la Fundición', levelRange: 'Niveles 20–45 · Hierro', reqLevel: 1,
    color: '#F97316', spawnX: 800, spawnY: 1140, mapX: 0.72, mapY: 0.36, bossId: null,
    desc: 'Minas volcánicas y puentes de forja entre las Estepas de Sangre y la Frontera Helada.'
  },
  estepas_hierro: {
    id: 'estepas_hierro', order: 8, territory: 'hierro', name: 'Estepas de Sangre', levelRange: 'Niveles 1–20 · Hierro', reqLevel: 1,
    color: '#DC2626', spawnX: 800, spawnY: 1140, mapX: 0.80, mapY: 0.55, bossId: null,
    desc: 'Llanuras carmesí de caza de los Clanes de Hierro, vigiladas por patrullas y centinelas.'
  },
  aldea_hierro: {
    id: 'aldea_hierro', order: 9, territory: 'hierro', name: 'Bastión de Hierro', levelRange: 'Capital · Clanes de Hierro', reqLevel: 1,
    color: '#EF4444', spawnX: 800, spawnY: 700, mapX: 0.86, mapY: 0.76, bossId: null,
    desc: 'Ciudadela capital de los Clanes de Hierro conectada a las Estepas de Sangre.'
  },
  camara_malakor: {
    id: 'camara_malakor', order: 10, territory: 'disputed', name: 'Cámara de Malakor', levelRange: 'Jefe · Nv. 25', reqLevel: 1,
    color: '#9333EA', spawnX: 800, spawnY: 815, mapX: 0.36, mapY: 0.70, bossId: 'malakor',
    isBossChamber: true, hiddenOnWorldMap: true, parentMap: 'cueva',
    desc: 'Templo abisal sellado del Guardián Caído Malakor.'
  },
  camara_ignis: {
    id: 'camara_ignis', order: 11, territory: 'disputed', name: 'Cámara de Ignis', levelRange: 'Jefe · Nv. 45', reqLevel: 30,
    color: '#EA580C', spawnX: 800, spawnY: 815, mapX: 0.46, mapY: 0.52, bossId: 'ignis',
    isBossChamber: true, hiddenOnWorldMap: true, parentMap: 'desierto',
    desc: 'Templo volcánico sellado del Señor de la Ceniza, Ignis.'
  },
  camara_boreas: {
    id: 'camara_boreas', order: 12, territory: 'disputed', name: 'Cámara de Boreas', levelRange: 'Jefe · Nv. 65', reqLevel: 50,
    color: '#38BDF8', spawnX: 800, spawnY: 815, mapX: 0.54, mapY: 0.33, bossId: 'boreas',
    isBossChamber: true, hiddenOnWorldMap: true, parentMap: 'montanas',
    desc: 'Santuario glacial sellado del Coloso Boreas.'
  },
  camara_vaelor: {
    id: 'camara_vaelor', order: 13, territory: 'disputed', name: 'Cámara de Vaelor', levelRange: 'Jefe Final · Nv. 90', reqLevel: 70,
    color: '#A855F7', spawnX: 800, spawnY: 815, mapX: 0.52, mapY: 0.14, bossId: 'vaelor',
    isBossChamber: true, hiddenOnWorldMap: true, parentMap: 'fortaleza',
    desc: 'Salón del Trono sellado de Vaelor, Arquitecto de la Fractura.'
  },
  interior_taberna_alba: {
    id: 'interior_taberna_alba', order: 14, territory: 'alba', name: 'Interior: Taberna del Alba', levelRange: 'Zona Segura · Interior', reqLevel: 1,
    color: '#F59E0B', spawnX: 800, spawnY: 960, mapX: 0.16, mapY: 0.74, bossId: null,
    isInterior: true, interiorKind: 'taberna', isHierro: false, hiddenOnWorldMap: true, parentMap: 'aldea',
    desc: 'Acogedora taberna de Villa Alba con chimenea, barra y mesas.'
  },
  interior_forja_alba: {
    id: 'interior_forja_alba', order: 15, territory: 'alba', name: 'Interior: Herrería del Alba', levelRange: 'Zona Segura · Interior', reqLevel: 1,
    color: '#94A3B8', spawnX: 800, spawnY: 960, mapX: 0.16, mapY: 0.74, bossId: null,
    isInterior: true, interiorKind: 'forja', isHierro: false, hiddenOnWorldMap: true, parentMap: 'aldea',
    desc: 'Taller del Maestro Herrero de Villa Alba con fragua encendida.'
  },
  interior_refugio_alba: {
    id: 'interior_refugio_alba', order: 16, territory: 'alba', name: 'Interior: Refugio del Alba', levelRange: 'Zona Segura · Interior', reqLevel: 1,
    color: '#38BDF8', spawnX: 800, spawnY: 960, mapX: 0.54, mapY: 0.33, bossId: null,
    isInterior: true, interiorKind: 'refugio', isHierro: false, hiddenOnWorldMap: true, parentMap: 'montanas',
    desc: 'Refugio cálido de la Guardia del Alba en las Montañas Heladas.'
  },
  interior_taberna_hierro: {
    id: 'interior_taberna_hierro', order: 17, territory: 'hierro', name: 'Interior: Taberna de Hierro', levelRange: 'Zona Segura · Interior', reqLevel: 1,
    color: '#EF4444', spawnX: 800, spawnY: 960, mapX: 0.86, mapY: 0.76, bossId: null,
    isInterior: true, interiorKind: 'taberna', isHierro: true, hiddenOnWorldMap: true, parentMap: 'aldea_hierro',
    desc: 'Posada y puesto de guerra de Los Clanes de Hierro.'
  },
  interior_forja_hierro: {
    id: 'interior_forja_hierro', order: 18, territory: 'hierro', name: 'Interior: Forja de Hierro', levelRange: 'Zona Segura · Interior', reqLevel: 1,
    color: '#EA580C', spawnX: 800, spawnY: 960, mapX: 0.86, mapY: 0.76, bossId: null,
    isInterior: true, interiorKind: 'forja', isHierro: true, hiddenOnWorldMap: true, parentMap: 'aldea_hierro',
    desc: 'Gran fundición y fragua de batalla de Los Clanes de Hierro.'
  },
  interior_refugio_hierro: {
    id: 'interior_refugio_hierro', order: 19, territory: 'hierro', name: 'Interior: Campamento Hierro', levelRange: 'Zona Segura · Interior', reqLevel: 1,
    color: '#DC2626', spawnX: 800, spawnY: 960, mapX: 0.54, mapY: 0.33, bossId: null,
    isInterior: true, interiorKind: 'refugio', isHierro: true, hiddenOnWorldMap: true, parentMap: 'montanas',
    desc: 'Tienda fortificada de Los Clanes de Hierro en las Montañas Heladas.'
  }
};

// Grafo real de rutas y portales entre las 9 regiones del continente
export const MAP_CONNECTIONS = [
  ['aldea', 'bosque'],
  ['bosque', 'cueva'],
  ['cueva', 'desierto'],
  ['desierto', 'montanas'],
  ['montanas', 'fortaleza'],
  ['aldea_hierro', 'estepas_hierro'],
  ['estepas_hierro', 'fundicion_hierro'],
  ['fundicion_hierro', 'montanas']
];

export const FACTIONS = {
  alba: {
    id: 'alba',
    name: 'La Guardia del Alba',
    villageName: 'Villa Alba',
    primary: '#1E4E8C',
    secondary: '#F4F6FA',
    accent: '#D9A441',
    races: [
      { id: 'Humano', name: 'Humano', desc: 'Versátil defensor de los reinos de Valoria.' },
      { id: 'Elfo', name: 'Elfo', desc: 'Ágil guardián de los bosques ancestrales.' },
      { id: 'Enano', name: 'Enano', desc: 'Forjador resistente de las montañas del norte.' }
    ]
  },
  hierro: {
    id: 'hierro',
    name: 'Los Clanes de Hierro',
    villageName: 'Campamento Hierro',
    primary: '#9E2A2B',
    secondary: '#C97A32',
    accent: '#6E737B',
    races: [
      { id: 'Orco', name: 'Orco', desc: 'Guerrero feroz nacido para la batalla.' },
      { id: 'Lobo Guerrero', name: 'Lobo Guerrero', desc: 'Cazador veloz de las estepas heladas.' },
      { id: 'Nómada', name: 'Nómada', desc: 'Superviviente astuto de las tierras rojas.' }
    ]
  }
};

export const CLASSES = {
  guerrero: {
    id: 'guerrero', name: 'Guerrero', weapon: 'Espada y Escudo', armor: 'Armadura de Placas',
    hp: 165, mp: 100, atk: 18, def: 15, crit: 5,
    hpPerLvl: 11, mpPerLvl: 4, atkPerLvl: 1.9, defPerLvl: 1.4,
    speed: 205, basicRange: 58, basicCooldown: 0.46, basicType: 'melee',
    skills: [
      { id: 'corte_pesado', name: 'Golpe de Furia', short: 'Furia', mpCost: 15, cooldown: 3.5, desc: 'Tajo devastador en arco que inflige 180% de daño físico.' },
      { id: 'grito_escudo', name: 'Baluarte de Hierro', short: 'Escudo', mpCost: 22, cooldown: 9.0, desc: 'Aumenta +14 Defensa durante 6 segundos.' },
      { id: 'embestida', name: 'Embestida', short: 'Embestir', mpCost: 25, cooldown: 6.5, desc: 'Carga hacia adelante y aturde enemigos 1.5 segundos.' }
    ]
  },
  mago: {
    id: 'mago', name: 'Mago', weapon: 'Bastón', armor: 'Túnica Arcana',
    hp: 105, mp: 150, atk: 24, def: 8, crit: 8,
    hpPerLvl: 7.5, mpPerLvl: 8, atkPerLvl: 2.3, defPerLvl: 0.9,
    speed: 198, basicRange: 265, basicCooldown: 0.52, basicType: 'ranged_arcane',
    skills: [
      { id: 'bola_fuego', name: 'Bola de Fuego', short: 'Fuego', mpCost: 20, cooldown: 3.8, desc: 'Lanza una esfera ígnea con explosión de daño en área.' },
      { id: 'escarcha', name: 'Escarcha', short: 'Escarcha', mpCost: 22, cooldown: 6.0, desc: 'Onda helada que ralentiza enemigos cercanos por 3 segundos.' },
      { id: 'destello', name: 'Destello', short: 'Destello', mpCost: 18, cooldown: 5.5, desc: 'Salto arcano hacia atrás para esquivar ataques.' }
    ]
  },
  arquero: {
    id: 'arquero', name: 'Arquero', weapon: 'Arco', armor: 'Cota de Cuero',
    hp: 125, mp: 120, atk: 20, def: 11, crit: 10,
    hpPerLvl: 9, mpPerLvl: 5, atkPerLvl: 2.1, defPerLvl: 1.1,
    speed: 220, basicRange: 290, basicCooldown: 0.44, basicType: 'ranged_arrow',
    skills: [
      { id: 'flecha_rapida', name: 'Flecha Rápida', short: 'Doble', mpCost: 14, cooldown: 3.0, desc: 'Dispara dos flechas consecutivas de alta precisión.' },
      { id: 'trampa_raices', name: 'Trampa de Raíces', short: 'Raíces', mpCost: 20, cooldown: 7.5, desc: 'Coloca una trampa que inmoviliza enemigos durante 2.5 segundos.' },
      { id: 'lluvia_flechas', name: 'Lluvia de Flechas', short: 'Lluvia', mpCost: 28, cooldown: 6.5, desc: 'Descarga una salva de flechas con daño en área.' }
    ]
  }
};

export const TALENTS = {
  furia: [
    { id: 'fuerza_bruta', name: 'Fuerza Bruta', icon: '⚔️', maxLevel: 5, desc: '+4 Ataque por nivel', atk: 4 },
    { id: 'impetu', name: 'Ímpetu', icon: '🏃', maxLevel: 5, desc: '+8 Velocidad por nivel', speed: 8 },
    { id: 'golpe_letal', name: 'Golpe Letal', icon: '🔥', maxLevel: 5, desc: '+3% Golpe Crítico por nivel', crit: 3 }
  ],
  baluarte: [
    { id: 'determinacion', name: 'Determinación', icon: '💚', maxLevel: 5, desc: '+25 Vida máxima por nivel', hp: 25 },
    { id: 'pared_hierro', name: 'Pared de Hierro', icon: '🛡️', maxLevel: 5, desc: '+3 Defensa por nivel', def: 3 },
    { id: 'mente_clara', name: 'Mente Clara', icon: '🔮', maxLevel: 5, desc: '+18 PM máximo por nivel', mp: 18 }
  ]
};

// 4 Mascotas icónicas con niveles y progresión
export const PETS = {
  lobo_blanco: {
    id: 'lobo_blanco', name: 'Lobo Blanco', icon: '🐺', price: 120,
    collectGold: true, collectGems: false, healPerTick: 0,
    atkBase: 3, atkPerLvl: 1, defBase: 1, defPerLvl: 0.4, hpBase: 10, hpPerLvl: 4, critBase: 1,
    desc: 'Lobo fiel de las nieves. Recoge oro automáticamente y aumenta tu Ataque.'
  },
  fantasma_hoz: {
    id: 'fantasma_hoz', name: 'Fantasma con Hoz', icon: '👻', price: 260,
    collectGold: true, collectGems: true, healPerTick: 0,
    atkBase: 5, atkPerLvl: 1.3, defBase: 0, defPerLvl: 0.3, hpBase: 8, hpPerLvl: 3, critBase: 4,
    desc: 'Espectro segador. Recoge oro y gemas, y potencia tu Golpe Crítico.'
  },
  gato_volador: {
    id: 'gato_volador', name: 'Gato Gigante Volador', icon: '🐱', price: 420,
    collectGold: true, collectGems: true, healPerTick: 14,
    atkBase: 2, atkPerLvl: 0.8, defBase: 3, defPerLvl: 0.8, hpBase: 24, hpPerLvl: 7, critBase: 2,
    desc: 'Guardián alado. Recoge oro y gemas, y regenera tu PV cada 4 segundos.'
  },
  dragon_negro: {
    id: 'dragon_negro', name: 'Dragón Rojo y Negro', icon: '🐉', price: 620,
    collectGold: true, collectGems: true, healPerTick: 6,
    atkBase: 8, atkPerLvl: 1.8, defBase: 6, defPerLvl: 1.2, hpBase: 30, hpPerLvl: 9, critBase: 5,
    desc: 'Dragón ancestral. Recoge oro y gemas, y otorga grandes bonos a todas las stats.'
  }
};

// Catálogo dedicado de Monturas de Valoria
export const MOUNTS = {
  corcel_guerra: {
    id: 'corcel_guerra',
    name: 'Corcel de Guerra Blindado',
    icon: '🐎',
    assetKey: 'montura_caballo',
    tintFilter: 'none',
    auraColor: '#FDE047',
    speedMult: 1.58,
    speedPctText: '+58% Velocidad',
    hpBonus: 20,
    atkBonus: 0,
    defBonus: 3,
    price: 0,
    terrainImmune: true,
    desc: 'Corcel real con barda de acero templado. Ignora ventiscas y tormentas de arena y otorga +20 PV y +3 DEF pasivos.'
  },
  huargo_escarcha: {
    id: 'huargo_escarcha',
    name: 'Huargo de Escarcha',
    icon: '🐺',
    assetKey: 'mascota_lobo',
    tintFilter: 'hue-rotate(185deg) saturate(1.45) brightness(1.06)',
    auraColor: '#38BDF8',
    speedMult: 1.66,
    speedPctText: '+66% Velocidad',
    hpBonus: 55,
    atkBonus: 4,
    defBonus: 5,
    price: 380,
    terrainImmune: true,
    desc: 'Gran huargo salvaje de las Montañas Heladas. Ágil sobre nieve y roca, otorga +55 PV, +4 ATQ y +5 DEF pasivos.'
  },
  destrero_ceniza: {
    id: 'destrero_ceniza',
    name: 'Destrero Real de Ceniza',
    icon: '🔥',
    assetKey: 'montura_caballo',
    tintFilter: 'hue-rotate(-28deg) saturate(1.75) contrast(1.08)',
    auraColor: '#F97316',
    speedMult: 1.74,
    speedPctText: '+74% Velocidad',
    hpBonus: 75,
    atkBonus: 9,
    defBonus: 7,
    price: 680,
    terrainImmune: true,
    desc: 'Corcel forjado en magma rúnico de la Fundición. Deja brasas al galopar y suma +75 PV, +9 ATQ y +7 DEF.'
  },
  draco_asalto: {
    id: 'draco_asalto',
    name: 'Draco Imperial del Vacío',
    icon: '🐲',
    assetKey: 'mascota_dragon',
    tintFilter: 'hue-rotate(250deg) saturate(1.35) brightness(1.05)',
    auraColor: '#C084FC',
    speedMult: 1.82,
    speedPctText: '+82% Velocidad',
    hpBonus: 110,
    atkBonus: 14,
    defBonus: 10,
    price: 1150,
    terrainImmune: true,
    desc: 'Montura suprema de los señores de la Fractura. +82% Velocidad de galope y +110 PV, +14 ATQ y +10 DEF pasivos.'
  }
};

export const ITEMS = {
  pocion_vida: { id: 'pocion_vida', name: 'Poción Pequeña', icon: '🧪', type: 'consumable', heal: 85, price: 25, desc: 'Restaura 85 PV al instante.' },
  pocion_grande: { id: 'pocion_grande', name: 'Poción Grande', icon: '🍷', type: 'consumable', heal: 260, price: 65, desc: 'Restaura 260 PV al instante.' },
  pocion_mana: { id: 'pocion_mana', name: 'Poción de PM', icon: '💧', type: 'consumable', mana: 90, price: 35, desc: 'Restaura 90 PM (Energía) al instante.' },
  pocion_velocidad: { id: 'pocion_velocidad', name: 'Poción de Velocidad', icon: '⚡', type: 'consumable', speedBoost: 12, price: 55, desc: 'Aumenta +45% tu velocidad por 12 segundos.' },
  pergamino_aldea: { id: 'pergamino_aldea', name: 'Pergamino a la Aldea', icon: '📜', type: 'consumable', teleportVillage: true, price: 45, desc: 'Teletransporta al instante a tu Aldea Inicial.' },
  gema_rubi: { id: 'gema_rubi', name: 'Rubí de Grado', icon: '♦️', type: 'gem', forgeRole: 'tier', gemColor: '#EF4444', price: 140, desc: 'Colócalo en el Yunque para subir el Nivel/Grado base de cualquier pieza de equipo (hasta Nv. 90).' },
  gema_esmeralda: { id: 'gema_esmeralda', name: 'Esmeralda de Refuerzo', icon: '💚', type: 'gem', forgeRole: 'plus', gemColor: '#22C55E', price: 120, desc: 'Colócala en el Yunque para reforzar cualquier pieza de equipo de +1 a +12.' },
  gema_zafiro: { id: 'gema_zafiro', name: 'Zafiro de Calidad', icon: '💎', type: 'gem', forgeRole: 'quality', gemColor: '#3B82F6', price: 180, desc: 'Colócalo en el Yunque para evolucionar la Calidad del equipo hasta Legendario.' },
  gema_fuego: { id: 'gema_fuego', name: 'Alma Ígnea', icon: '🔥', type: 'gem', forgeRole: 'enchant', enchantId: 'fire', gemColor: '#F97316', price: 165, desc: 'Gema elemental de Forja: imbuye Llama Solar (+5 ATQ y +15% daño ígneo en arma).' },
  gema_hielo: { id: 'gema_hielo', name: 'Alma Glacial', icon: '❄️', type: 'gem', forgeRole: 'enchant', enchantId: 'ice', gemColor: '#38BDF8', price: 165, desc: 'Gema elemental de Forja: imbuye Escarcha Boreal (+30 PM y ralentización al golpear).' },
  gema_naturaleza: { id: 'gema_naturaleza', name: 'Alma Silvestre', icon: '🌿', type: 'gem', forgeRole: 'enchant', enchantId: 'nature', gemColor: '#4ADE80', price: 165, desc: 'Gema elemental de Forja: imbuye Savia Vital (+40 PV y drenaje de vida en combate).' },
  esencia_hierro: { id: 'esencia_hierro', name: 'Esencia de Hierro', icon: '⚒️', type: 'material', price: 35, desc: 'Material de forja de Valoria.' },
  madera_roble: { id: 'madera_roble', name: 'Madera de Roble', icon: '🪵', type: 'material', gemColor: '#A16207', price: 20, desc: 'Tronco resistente obtenido al talar. Se usa en la Herrería para fabricar equipo y elixires.' },
  piedra_runica: { id: 'piedra_runica', name: 'Piedra Rúnica', icon: '🪨', type: 'material', gemColor: '#94A3B8', price: 25, desc: 'Roca tallada para reforzar escudos, anillos y elixires.' },
  mineral_hierro: { id: 'mineral_hierro', name: 'Mineral de Hierro', icon: '⛏️', type: 'material', gemColor: '#38BDF8', price: 30, desc: 'Veta pura extraída de las minas para forjar piezas y pociones en la Herrería.' },
  elixir_forja: { id: 'elixir_forja', name: 'Elixir Maestro de Forja', icon: '🍷', type: 'consumable', heal: 420, mana: 140, price: 95, desc: 'Poción artesanal creada en la Herrería con madera y mineral. Restaura 420 PV y 140 PM.' },

  // Armería Base (permite equipar y mejorar las 11 ranuras desde niveles tempranos)
  casco_acero: {
    id: 'casco_acero', name: 'Yelmo de Acero Real', icon: '🪖', type: 'equipment', slot: 'casco',
    quality: 1, def: 6, hp: 38, price: 85,
    desc: 'Yelmo forjado para aventureros. Mejorable con gemas en el Yunque Rúnico.'
  },
  guanteletes_acero: {
    id: 'guanteletes_acero', name: 'Guanteletes de Vanguardia', icon: '🦾', type: 'equipment', slot: 'guanteletes',
    quality: 1, def: 5, atk: 3, hp: 26, price: 80,
    desc: 'Brazales articulados que refuerzan bloqueo e impacto físico.'
  },
  guantes_cuero: {
    id: 'guantes_cuero', name: 'Guantes de Precisión', icon: '🧤', type: 'equipment', slot: 'guantes',
    quality: 1, atk: 4, crit: 3, mp: 16, price: 75,
    desc: 'Guantes ligeros encantados para mejorar puntería, canalización y crítico.'
  },
  pierneras_forja: {
    id: 'pierneras_forja', name: 'Grebas del Baluarte', icon: '👖', type: 'equipment', slot: 'pierneras',
    quality: 1, def: 6, hp: 44, price: 90,
    desc: 'Pierneras reforzadas que incrementan firmeza y vitalidad máxima.'
  },
  botas_explorador: {
    id: 'botas_explorador', name: 'Botas de Viento Ligero', icon: '🥾', type: 'equipment', slot: 'botas',
    quality: 1, def: 4, hp: 24, speed: 12, price: 85,
    desc: 'Botas tachonadas con runas de agilidad (+12 Velocidad, +4 DEF y +24 PV).'
  },
  capa_viajero: {
    id: 'capa_viajero', name: 'Manto Estelar de Valoria', icon: '🪽', type: 'equipment', slot: 'alas',
    quality: 2, atk: 6, def: 5, hp: 42, mp: 28, price: 150,
    desc: 'Manto élfico dorsal que protege contra la intemperie y canaliza maná.'
  },
  collar_runico: {
    id: 'collar_runico', name: 'Amuleto Rúnico del Alba', icon: '📿', type: 'equipment', slot: 'collar',
    quality: 1, atk: 5, mp: 32, crit: 2, price: 110,
    desc: 'Colgante tallado en piedra lunar. Mejorable con gemas en el Yunque.'
  },
  anillo_valor: {
    id: 'anillo_valor', name: 'Anillo del Valor', icon: '💍', type: 'equipment', slot: 'anillo1', isRing: true,
    quality: 1, atk: 6, hp: 30, price: 95,
    desc: 'Sello de combate que incrementa ataque y vitalidad. Equipable en Anillo 1 o 2.'
  },
  anillo_sabiduria: {
    id: 'anillo_sabiduria', name: 'Anillo de Sabiduría', icon: '💍', type: 'equipment', slot: 'anillo2', isRing: true,
    quality: 1, atk: 4, mp: 34, crit: 3, price: 95,
    desc: 'Anillo arcano que amplía reserva de PM y precisión crítica. Equipable en Anillo 1 o 2.'
  },
  escudo_acero: {
    id: 'escudo_acero', name: 'Escudo de Acero Real', icon: '🛡️', type: 'equipment', slot: 'escudo',
    quality: 1, def: 10, hp: 45, price: 110,
    desc: 'Escudo templado de la guardia real que refuerza defensa y vitalidad.'
  },
  escudo_centinela: {
    id: 'escudo_centinela', name: 'Baluarte del Centinela', icon: '🛡️', type: 'equipment', slot: 'escudo',
    quality: 2, def: 18, hp: 85, atk: 3, price: 220,
    desc: 'Escudo rúnico grabado con runas de contención. +18 DEF, +85 PV y +3 ATQ.'
  },

  disfraz_alba: {
    id: 'disfraz_alba', name: 'Tabardo Disfraz del Alba', icon: '🛡️', type: 'equipment', slot: 'pechera',
    disguiseFaction: 'alba', quality: 2, def: 15, hp: 95, price: 140,
    desc: 'Armadura oficial de la Guardia del Alba. Equípala para cruzar el Portal Vigilado del Mapa de Hielo sin ser atacado.'
  },
  disfraz_hierro: {
    id: 'disfraz_hierro', name: 'Coraza Disfraz de Hierro', icon: '🛡️', type: 'equipment', slot: 'pechera',
    disguiseFaction: 'hierro', quality: 2, def: 15, hp: 95, price: 140,
    desc: 'Armadura oficial de los Clanes de Hierro. Equípala para cruzar el Portal Vigilado del Mapa de Hielo sin ser atacado.'
  },
  cristal_morado: { id: 'cristal_morado', name: 'Cristal Morado', icon: '🔮', type: 'quest_material', price: 0, desc: 'Fragmento del Vacío recogido en la Cueva.' },
  fragmento_vacio: { id: 'fragmento_vacio', name: 'Fragmento del Vacío', icon: '✨', type: 'material', price: 50, desc: 'Energía oscura condensada.' },
  // Equipo Exclusivo de los 4 Jefes (equipable en las 12 ranuras)
  collar_sombras: {
    id: 'collar_sombras', name: 'Collar de Sombras', icon: '📿', type: 'equipment', slot: 'collar',
    quality: 3, crit: 8, mp: 45, atk: 8, price: 0,
    desc: 'Exclusivo de Malakor (Épico). +8% Crítico, +45 PM y +8 ATQ.'
  },
  anillo_lava: {
    id: 'anillo_lava', name: 'Anillo de Lava', icon: '💍', type: 'equipment', slot: 'anillo1', isRing: true,
    quality: 3, atk: 18, hp: 90, crit: 4, price: 0,
    desc: 'Exclusivo de Ignis (Épico). +18 ATQ, +90 PV y +4% Crítico.'
  },
  casco_escarcha: {
    id: 'casco_escarcha', name: 'Casco de Escarcha', icon: '🪖', type: 'equipment', slot: 'casco',
    quality: 3, def: 20, hp: 140, price: 0,
    desc: 'Exclusivo de Boreas (Épico). +20 DEF y +140 PV.'
  },
  alas_vacio: {
    id: 'alas_vacio', name: 'Alas del Vacío', icon: '🪽', type: 'equipment', slot: 'alas',
    quality: 4, atk: 28, def: 22, hp: 180, mp: 80, crit: 10, price: 0,
    desc: 'Exclusivo de Vaelor (Legendario). Visibles en la espalda con aura morada. +28 ATQ, +22 DEF, +180 PV, +80 PM, +10% Crítico.'
  }
};

function maxGearUpgradeField(s, field) {
  let maxVal = Math.max(s.equipment?.weapon?.[field] || 0, s.equipment?.armor?.[field] || 0);
  for (const u of Object.values(s.gearUpgrades || {})) {
    if ((u?.[field] || 0) > maxVal) maxVal = u[field];
  }
  return maxVal;
}

export const ACHIEVEMENTS = [
  { id: 'lobos_10', icon: '🐺', title: 'Cazador del Bosque', desc: 'Vence a 10 Lobos Corruptos.', check: (s) => (s.stats?.wolvesTotal || 0) >= 10, progress: (s) => `${Math.min(10, s.stats?.wolvesTotal || 0)}/10` },
  { id: 'cofres_6', icon: '🧰', title: 'Buscador de Tesoros', desc: 'Abre los 6 cofres escondidos de Valoria.', check: (s) => (s.openedChests?.length || 0) >= 6, progress: (s) => `${Math.min(6, s.openedChests?.length || 0)}/6` },
  { id: 'primera_mascota', icon: '🐾', title: 'Compañero Fiel', desc: 'Consigue tu primera mascota.', check: (s) => (s.ownedPets?.length || 0) >= 1, progress: (s) => ((s.ownedPets?.length || 0) >= 1 ? '1/1' : '0/1') },
  { id: 'arma_12', icon: '⚡', title: 'Brillo Supremo (+12)', desc: 'Sube cualquier pieza de tu equipo hasta +12.', check: (s) => maxGearUpgradeField(s, 'plus') >= 12, progress: (s) => `+${maxGearUpgradeField(s, 'plus')}/+12` },
  { id: 'arma_legendaria', icon: '🌟', title: 'Forja Legendaria', desc: 'Consigue equipo de calidad Legendaria.', check: (s) => maxGearUpgradeField(s, 'quality') >= 4 || Boolean(s.gearSlots?.alas === 'alas_vacio'), progress: (s) => (maxGearUpgradeField(s, 'quality') >= 4 || Boolean(s.gearSlots?.alas === 'alas_vacio') ? 'Obtenido' : 'En progreso') },
  { id: 'malakor', icon: '👑', title: 'Vencedor de Malakor', desc: 'Derrota a Malakor en la Cueva del Vacío.', check: (s) => Boolean(s.defeatedBosses?.includes('malakor')), progress: (s) => (s.defeatedBosses?.includes('malakor') ? '1/1' : '0/1') },
  { id: 'vaelor', icon: '🏆', title: 'Salvador de Valoria', desc: 'Derrota a Vaelor en la Fortaleza del Vacío.', check: (s) => Boolean(s.defeatedBosses?.includes('vaelor')), progress: (s) => (s.defeatedBosses?.includes('vaelor') ? '1/1' : '0/1') }
];

export const QUESTS = [
  { id: 1, title: 'Cap. 1 · Bienvenida en la Taberna', objective: 'Habla con el Tabernero en tu aldea (Villa Alba o Bastión de Hierro) para conocer la amenaza de la Fractura.', targetMap: 'aldea', rewardGold: 45, rewardXp: 50, rewardItems: [{ id: 'pocion_vida', qty: 2 }, { id: 'pocion_mana', qty: 2 }] },
  { id: 2, title: 'Cap. 2 · Prueba de la Forja', objective: 'Habla con el Herrero de tu aldea y golpea los Muñecos de Entrenamiento (3 veces).', targetMap: 'aldea', requiredHits: 3, rewardGold: 65, rewardXp: 80, rewardItems: [{ id: 'gema_esmeralda', qty: 1 }, { id: 'esencia_hierro', qty: 1 }] },
  { id: 3, title: 'Cap. 3 · Amenaza en el Bosque', objective: 'Explora el Bosque de la Fractura y derrota 5 Lobos Corruptos antes de que lleguen a las aldeas.', targetMap: 'bosque', requiredKills: 5, rewardGold: 130, rewardXp: 170, rewardItems: [{ id: 'gema_rubi', qty: 1 }, { id: 'pocion_vida', qty: 2 }] },
  { id: 4, title: 'Cap. 4 · Sombras en la Cueva', objective: 'Adéntrate en la Cueva del Vacío, derrota 4 Trasgos Sombríos y recoge 3 Cristales Morados.', targetMap: 'cueva', requiredKills: 4, requiredCrystals: 3, rewardGold: 220, rewardXp: 290, rewardItems: [{ id: 'gema_zafiro', qty: 1 }, { id: 'pocion_grande', qty: 1 }] },
  { id: 5, title: 'Cap. 5 · El Guardián Caído', objective: 'Derrota a Malakor, el Guardián Caído en la Cueva del Vacío y vuelve con el Tabernero.', targetMap: 'cueva', rewardGold: 450, rewardXp: 650, rewardItems: [{ id: 'gema_rubi', qty: 2 }, { id: 'gema_esmeralda', qty: 2 }, { id: 'gema_zafiro', qty: 1 }] },
  { id: 6, title: 'Cap. 6 · Cenizas del Desierto', objective: 'Viaja al Desierto de Ceniza (Nv. 30+) y derrota 6 Escorpiones de Ceniza y 4 Nómadas Corruptos.', targetMap: 'desierto', rewardGold: 560, rewardXp: 950, rewardItems: [{ id: 'gema_rubi', qty: 2 }, { id: 'pocion_grande', qty: 2 }] },
  { id: 7, title: 'Cap. 7 · El Señor de la Ceniza', objective: 'Enfrenta y derrota a Ignis, el Señor de la Ceniza en su cráter volcánico del Desierto.', targetMap: 'desierto', rewardGold: 780, rewardXp: 1450, rewardItems: [{ id: 'gema_zafiro', qty: 2 }, { id: 'elixir_forja', qty: 1 }] },
  { id: 8, title: 'Cap. 8 · Frontera de Escarcha', objective: 'Cruza a las Montañas Heladas (Nv. 50+), derrota 5 Lobos Invernales y 3 Gólems de Hielo.', targetMap: 'montanas', rewardGold: 950, rewardXp: 2100, rewardItems: [{ id: 'gema_esmeralda', qty: 3 }, { id: 'elixir_forja', qty: 2 }] },
  { id: 9, title: 'Cap. 9 · El Titán Congelado', objective: 'Derrota a Boreas, el Titán Congelado en la cima de las Montañas Heladas para abrir la Fortaleza.', targetMap: 'montanas', rewardGold: 1250, rewardXp: 2900, rewardItems: [{ id: 'gema_zafiro', qty: 3 }, { id: 'gema_rubi', qty: 2 }] },
  { id: 10, title: 'Cap. 10 · El Arquitecto de la Fractura', objective: 'Asalta la Fortaleza del Vacío (Nv. 70+), derrota 5 Caballeros del Vacío y vence a Vaelor.', targetMap: 'fortaleza', rewardGold: 2000, rewardXp: 4500, rewardItems: [{ id: 'gema_zafiro', qty: 4 }, { id: 'gema_rubi', qty: 4 }, { id: 'gema_esmeralda', qty: 4 }] }
];

export const ENEMY_TEMPLATES = {
  lobo: { kind: 'lobo', name: 'Lobo Corrupto', hp: 65, atk: 13, def: 4, xp: 36, speed: 124, radius: 17, aggroRange: 220, attackRange: 34, attackCd: 1.15, goldMin: 14, goldMax: 24, gemDropChance: 0.36, gemPool: ['gema_esmeralda', 'gema_rubi'] },
  trasgo: { kind: 'trasgo', name: 'Trasgo Sombrío', hp: 95, atk: 18, def: 7, xp: 64, speed: 102, radius: 16, aggroRange: 260, attackRange: 195, ranged: true, projColor: '#C084FC', attackCd: 1.6, goldMin: 20, goldMax: 34, gemDropChance: 0.42, gemPool: ['gema_esmeralda', 'gema_zafiro', 'gema_rubi'] },
  esqueleto: { kind: 'esqueleto', name: 'Esqueleto del Vacío', hp: 155, atk: 24, def: 13, xp: 98, speed: 92, radius: 19, aggroRange: 220, attackRange: 38, attackCd: 1.35, goldMin: 28, goldMax: 45, gemDropChance: 0.5, gemPool: ['gema_rubi', 'gema_zafiro', 'gema_esmeralda'] },
  malakor: { kind: 'malakor', name: 'Malakor, el Guardián Caído', level: 25, isBoss: true, hp: 520, atk: 32, def: 15, xp: 520, speed: 98, radius: 34, aggroRange: 340, attackRange: 58, attackCd: 1.35, specialCd: 4.8, goldMin: 240, goldMax: 320, gemDropChance: 1.0, gemPool: ['gema_zafiro', 'gema_rubi', 'gema_esmeralda'] },
  escorpion: { kind: 'escorpion', name: 'Escorpión de Ceniza', hp: 230, atk: 38, def: 18, xp: 165, speed: 155, radius: 17, aggroRange: 240, attackRange: 36, attackCd: 0.95, goldMin: 42, goldMax: 64, gemDropChance: 0.48, gemPool: ['gema_rubi', 'gema_esmeralda'] },
  nomada: { kind: 'nomada', name: 'Nómada Corrupto', hp: 210, atk: 42, def: 16, xp: 190, speed: 112, radius: 17, aggroRange: 280, attackRange: 220, ranged: true, projColor: '#F97316', attackCd: 1.45, goldMin: 48, goldMax: 72, gemDropChance: 0.52, gemPool: ['gema_rubi', 'gema_zafiro'] },
  ignis: { kind: 'ignis', name: 'Ignis, el Señor de la Ceniza', level: 50, isBoss: true, hp: 1150, atk: 54, def: 26, xp: 1050, speed: 104, radius: 36, aggroRange: 350, attackRange: 62, attackCd: 1.3, specialCd: 4.5, goldMin: 420, goldMax: 520, gemDropChance: 1.0, gemPool: ['gema_rubi', 'gema_zafiro'] },
  lobo_invernal: { kind: 'lobo_invernal', name: 'Lobo Invernal', hp: 360, atk: 56, def: 24, xp: 290, speed: 172, radius: 18, aggroRange: 260, attackRange: 36, attackCd: 0.9, goldMin: 68, goldMax: 95, gemDropChance: 0.54, gemPool: ['gema_esmeralda', 'gema_zafiro'] },
  golem_hielo: { kind: 'golem_hielo', name: 'Gólem de Hielo', hp: 620, atk: 62, def: 42, xp: 350, speed: 82, radius: 24, aggroRange: 230, attackRange: 46, attackCd: 1.6, goldMin: 82, goldMax: 115, gemDropChance: 0.6, gemPool: ['gema_zafiro', 'gema_rubi'] },
  boreas: { kind: 'boreas', name: 'Boreas, el Titán Congelado', level: 70, isBoss: true, hp: 1850, atk: 76, def: 44, xp: 1750, speed: 94, radius: 38, aggroRange: 360, attackRange: 66, attackCd: 1.35, specialCd: 4.6, goldMin: 620, goldMax: 760, gemDropChance: 1.0, gemPool: ['gema_zafiro', 'gema_esmeralda'] },
  caballero_vacio: { kind: 'caballero_vacio', name: 'Caballero del Vacío', hp: 720, atk: 88, def: 52, xp: 490, speed: 118, radius: 21, aggroRange: 260, attackRange: 44, attackCd: 1.2, goldMin: 110, goldMax: 150, gemDropChance: 0.65, gemPool: ['gema_rubi', 'gema_esmeralda', 'gema_zafiro'] },
  mago_sombrio: { kind: 'mago_sombrio', name: 'Mago Sombrío', hp: 560, atk: 96, def: 36, xp: 530, speed: 108, radius: 18, aggroRange: 300, attackRange: 250, ranged: true, projColor: '#A855F7', attackCd: 1.35, goldMin: 120, goldMax: 165, gemDropChance: 0.68, gemPool: ['gema_zafiro', 'gema_rubi'] },
  vaelor: { kind: 'vaelor', name: 'Vaelor, el Arquitecto de la Fractura', level: 90, isBoss: true, isFinalBoss: true, hp: 3100, atk: 112, def: 58, xp: 3400, speed: 110, radius: 40, aggroRange: 390, attackRange: 74, attackCd: 1.2, specialCd: 4.0, goldMin: 1200, goldMax: 1500, gemDropChance: 1.0, gemPool: ['gema_zafiro', 'gema_rubi', 'gema_esmeralda'] }
};

export function xpNeededForLevel(level) {
  if (level >= MAX_LEVEL) return 0;
  return Math.round(60 + (level - 1) * 32 + Math.pow(level - 1, 1.3) * 7);
}

export function petXpNeeded(level) {
  return Math.round(50 + (level - 1) * 40);
}

export function getTierUpgradeCost(piece) {
  const idx = EQUIP_TIERS.indexOf(piece?.tier || 1);
  if (idx === -1 || idx >= EQUIP_TIERS.length - 1) return null;
  return { gemId: 'gema_rubi', gemQty: 1 + Math.floor(idx / 3), gold: 55 + idx * 50, nextTier: EQUIP_TIERS[idx + 1] };
}

export function getPlusUpgradeCost(piece) {
  const curPlus = Number(piece?.plus || 0);
  if (curPlus >= 12) return null;
  const nextPlus = curPlus + 1;
  return { gemId: 'gema_esmeralda', gemQty: nextPlus >= 9 ? 2 : 1, gold: 30 + nextPlus * 28, nextPlus };
}

export function getPlusSuccessChance(nextPlus) {
  if (nextPlus <= 6) return 1.0;
  const table = { 7: 0.90, 8: 0.82, 9: 0.72, 10: 0.62, 11: 0.52, 12: 0.45 };
  return table[nextPlus] ?? 0.5;
}

export function getQualityUpgradeCost(piece, minQuality = 0) {
  const curQual = Math.max(Number(piece?.quality || 0), minQuality);
  if (curQual >= QUALITIES.length - 1) return null;
  const nextQuality = curQual + 1;
  return { gemId: 'gema_zafiro', gemQty: nextQuality >= 3 ? 2 : 1, gold: 80 + nextQuality * 105, nextQuality };
}

export function computeWeaponAtkBonus(weapon) {
  const tierIdx = Math.max(0, EQUIP_TIERS.indexOf(weapon?.tier || 1));
  const qual = QUALITIES[weapon?.quality || 0] || QUALITIES[0];
  return Math.round((tierIdx * 8 + (weapon?.plus || 0) * 3.5) * qual.mult);
}

export function computeArmorBonuses(armor) {
  const tierIdx = Math.max(0, EQUIP_TIERS.indexOf(armor?.tier || 1));
  const qual = QUALITIES[armor?.quality || 0] || QUALITIES[0];
  return {
    def: Math.round((tierIdx * 5 + (armor?.plus || 0) * 2.5) * qual.mult),
    hp: Math.round((tierIdx * 24 + (armor?.plus || 0) * 12) * qual.mult)
  };
}

export function normalizeGearPiece(rawPiece, fallbackQuality = 0) {
  return {
    tier: EQUIP_TIERS.includes(rawPiece?.tier) ? rawPiece.tier : 1,
    plus: Math.max(0, Math.min(12, Number(rawPiece?.plus || 0))),
    quality: Math.max(fallbackQuality, Math.min(4, Number(rawPiece?.quality ?? fallbackQuality))),
    enchant: rawPiece?.enchant && ENCHANTMENTS[rawPiece.enchant] ? rawPiece.enchant : null
  };
}

export function defaultGearUpgrades(legacyEquip = null) {
  const out = {};
  for (const s of WEARABLE_SLOTS) {
    out[s.id] = { tier: 1, plus: 0, quality: 0, enchant: null };
  }
  if (legacyEquip?.weapon) {
    out.arma = normalizeGearPiece(legacyEquip.weapon, 0);
  }
  if (legacyEquip?.armor) {
    out.pechera = normalizeGearPiece(legacyEquip.armor, 0);
  }
  return out;
}

// Cálculo unificado de estadísticas para cualquiera de las 11 ranuras vestibles o piezas de mochila
export function computeSlotBonuses(slotId, itemId, rawUpg = null) {
  const it = itemId && itemId !== 'base' ? ITEMS[itemId] : null;
  if (!itemId && slotId !== 'arma' && slotId !== 'pechera') {
    return { atk: 0, def: 0, hp: 0, mp: 0, crit: 0, speed: 0, quality: 0, plus: 0, tier: 1, enchant: null };
  }
  const baseQual = it?.quality || 0;
  const upg = normalizeGearPiece(rawUpg, baseQual);
  const tierIdx = Math.max(0, EQUIP_TIERS.indexOf(upg.tier));
  const qual = QUALITIES[upg.quality] || QUALITIES[0];
  const ench = upg.enchant ? ENCHANTMENTS[upg.enchant] : null;

  let atk = it?.atk || 0;
  let def = it?.def || 0;
  let hp = it?.hp || 0;
  let mp = it?.mp || 0;
  let crit = it?.crit || 0;
  let speed = it?.speed || 0;

  if (slotId === 'arma') {
    atk += tierIdx * 8 + upg.plus * 3.5;
  } else if (slotId === 'escudo') {
    def += tierIdx * 3.5 + upg.plus * 1.8;
    hp += tierIdx * 14 + upg.plus * 7;
  } else if (slotId === 'pechera') {
    def += tierIdx * 5 + upg.plus * 2.5;
    hp += tierIdx * 24 + upg.plus * 12;
  } else if (slotId === 'casco' || slotId === 'pierneras') {
    def += tierIdx * 2.4 + upg.plus * 1.25;
    hp += tierIdx * 12 + upg.plus * 6;
  } else if (slotId === 'guanteletes' || slotId === 'botas') {
    def += tierIdx * 1.8 + upg.plus * 0.95;
    atk += tierIdx * 1.2 + upg.plus * 0.65;
    hp += tierIdx * 8 + upg.plus * 4;
    if (slotId === 'botas') speed += Math.round(upg.plus * 0.8);
  } else if (slotId === 'guantes') {
    atk += tierIdx * 2.2 + upg.plus * 1.15;
    crit += Math.floor(upg.plus / 4);
  } else if (slotId === 'alas') {
    atk += tierIdx * 2.8 + upg.plus * 1.4;
    def += tierIdx * 2.0 + upg.plus * 1.0;
    hp += tierIdx * 12 + upg.plus * 6;
    mp += tierIdx * 6 + upg.plus * 3;
  } else if (slotId === 'collar' || slotId === 'anillo1' || slotId === 'anillo2') {
    atk += tierIdx * 2.4 + upg.plus * 1.2;
    hp += tierIdx * 8 + upg.plus * 4;
    mp += tierIdx * 6 + upg.plus * 3;
    crit += Math.floor((tierIdx + upg.plus) / 5);
  }

  // Escalar atributos primarios por multiplicador de Calidad (compensando calidad base de ítem si ya traía)
  const baseMult = QUALITIES[baseQual]?.mult || 1;
  const relMult = it ? Math.max(1, qual.mult / Math.max(1, baseMult * 0.82)) : qual.mult;

  atk = Math.round(atk * (slotId === 'arma' && !it ? qual.mult : relMult)) + (ench?.atk || 0);
  def = Math.round(def * (slotId === 'pechera' && !it ? qual.mult : relMult));
  hp = Math.round(hp * (slotId === 'pechera' && !it ? qual.mult : relMult)) + (ench?.hp || 0);
  mp = Math.round(mp * (it ? relMult : 1)) + (ench?.mp || 0);

  return {
    atk,
    def,
    hp,
    mp,
    crit,
    speed,
    quality: upg.quality,
    plus: upg.plus,
    tier: upg.tier,
    enchant: upg.enchant
  };
}

export const GEAR_AURA_TIERS = [
  { id: 'none', name: 'Sin Aura', minScore: 0, color: '#64748B', glow: '#64748B', level: 0 },
  { id: 'mejorada', name: 'Aura Mejorada', minScore: 100, color: '#22C55E', glow: '#4ADE80', level: 1 },
  { id: 'clasica', name: 'Aura Clásica', minScore: 250, color: '#EAB308', glow: '#FDE047', level: 2 },
  { id: 'epica', name: 'Aura Épica', minScore: 450, color: '#F97316', glow: '#FB923C', level: 3 },
  { id: 'legendaria', name: 'Aura Legendaria', minScore: 700, color: '#38BDF8', glow: '#A855F7', level: 4 },
  { id: 'mitica', name: 'Aura Mítica', minScore: 1000, color: '#FDE047', glow: '#C084FC', level: 5 }
];

export const WEAPON_AURA_TIERS = [
  { id: 'none', name: 'Sin Aura', minScore: 0, color: '#64748B', glow: '#64748B', level: 0 },
  { id: 'mejorada', name: 'Filo Mejorado', minScore: 40, color: '#22C55E', glow: '#4ADE80', level: 1 },
  { id: 'clasica', name: 'Brillo Clásico', minScore: 90, color: '#EAB308', glow: '#FDE047', level: 2 },
  { id: 'epica', name: 'Fulgor Épico', minScore: 150, color: '#F97316', glow: '#FB923C', level: 3 },
  { id: 'legendaria', name: 'Resplandor Legendario', minScore: 210, color: '#38BDF8', glow: '#A855F7', level: 4 },
  { id: 'mitica', name: 'Aura Mítica', minScore: 260, color: '#FDE047', glow: '#C084FC', level: 5 }
];

const QUALITY_SCORE_PTS = [10, 25, 45, 75, 120];

function computeSingleSlotScore(player, slotId) {
  const itemId = player.gearSlots?.[slotId] ?? (slotId === 'arma' || slotId === 'pechera' ? 'base' : null);
  if (!itemId) return 0;
  const it = itemId !== 'base' ? ITEMS[itemId] : null;
  const upg = normalizeGearPiece(player.gearUpgrades?.[slotId], it?.quality || 0);
  const tierIdx = Math.max(0, EQUIP_TIERS.indexOf(upg.tier));
  const qualPts = QUALITY_SCORE_PTS[upg.quality] || 10;
  const plusPts = upg.plus * 10;
  const tierPts = tierIdx * 4;
  const enchPts = upg.enchant ? 15 : 0;
  return qualPts + plusPts + tierPts + enchPts;
}

function resolveAuraTier(score, tiers) {
  let tier = tiers[0];
  let nextTier = tiers[1];
  for (let i = 0; i < tiers.length; i++) {
    if (score >= tiers[i].minScore) {
      tier = tiers[i];
      nextTier = tiers[i + 1] || null;
    }
  }
  return { score, tier, nextTier };
}

export function computeWeaponAuraScore(player) {
  if (!player) return { score: 0, tier: WEAPON_AURA_TIERS[0], nextTier: WEAPON_AURA_TIERS[1] };
  const score = computeSingleSlotScore(player, 'arma');
  return resolveAuraTier(score, WEAPON_AURA_TIERS);
}

export function computeGearAuraScore(player) {
  if (!player) return { score: 0, tier: GEAR_AURA_TIERS[0], nextTier: GEAR_AURA_TIERS[1] };
  let total = 0;
  for (const slot of WEARABLE_SLOTS) {
    if (slot.id === 'arma') continue;
    total += computeSingleSlotScore(player, slot.id);
  }
  return resolveAuraTier(total, GEAR_AURA_TIERS);
}

export function getRaceLabel(raceId, gender = 'male') {
  if (gender !== 'female') return raceId;
  const map = { Humano: 'Humana', Elfo: 'Elfa', Enano: 'Enana', Orco: 'Orca', 'Lobo Guerrero': 'Loba Guerrera', 'Nómada': 'Nómada' };
  return map[raceId] || raceId;
}

export function getClassLabel(classId, gender = 'male') {
  const cls = CLASSES[classId] || CLASSES.guerrero;
  if (gender !== 'female') return cls.name;
  const map = { guerrero: 'Guerrera', mago: 'Maga', arquero: 'Arquera' };
  return map[classId] || cls.name;
}

function defaultGearSlots() {
  return {
    casco: null, pechera: 'base', guanteletes: null, guantes: null, pierneras: null, botas: null,
    arma: 'base', alas: null, collar: null, anillo1: null, anillo2: null, mascota: 'lobo_blanco'
  };
}

export function createInitialSave({ name, faction, gender = 'male', race, heroClass }) {
  const cls = CLASSES[heroClass] || CLASSES.guerrero;
  const homeMap = faction === 'hierro' ? 'aldea_hierro' : 'aldea';
  const baseEquip = {
    weapon: { tier: 1, plus: 0, quality: 0, enchant: null },
    armor: { tier: 1, plus: 0, quality: 0, enchant: null }
  };
  return {
    version: 4,
    name: name.trim().slice(0, 15) || 'Héroe',
    faction,
    gender: gender === 'female' ? 'female' : 'male',
    race,
    heroClass,
    level: 1,
    xp: 0,
    currentMap: homeMap,
    visitedMaps: [homeMap],
    defeatedBosses: [],
    unlockedTitles: [],
    activeTitle: null,
    vaelorVictoryShown: false,
    x: 800,
    y: 720,
    hp: cls.hp,
    maxHp: cls.hp,
    mp: cls.mp,
    maxMp: cls.mp,
    gold: 85,
    equipment: baseEquip,
    gearSlots: defaultGearSlots(),
    gearUpgrades: defaultGearUpgrades(baseEquip),
    itemUpgrades: {},
    skillPoints: 1,
    skillLevels: [1, 1, 1],
    talentPoints: 1,
    talentLevels: {
      fuerza_bruta: 0, impetu: 0, golpe_letal: 0,
      determinacion: 0, pared_hierro: 0, mente_clara: 0
    },
    ownedPets: ['lobo_blanco'],
    activePet: 'lobo_blanco',
    petProgress: {
      lobo_blanco: { level: 1, xp: 0 },
      fantasma_hoz: { level: 1, xp: 0 },
      gato_volador: { level: 1, xp: 0 },
      dragon_negro: { level: 1, xp: 0 }
    },
    ownedMounts: ['corcel_guerra'],
    activeMount: 'corcel_guerra',
    openedChests: [],
    unlockedAchievements: [],
    backpack: [{ id: 'pocion_vida', qty: 3 }, { id: 'pocion_mana', qty: 2 }, { id: 'gema_esmeralda', qty: 1 }],
    quest: {
      currentId: 1, talkedBlacksmith: false, dummyHits: 0, wolvesKilled: 0,
      goblinsKilled: 0, crystalsCollected: 0, malakorDefeated: false,
      scorpionsKilled: 0, nomadsKilled: 0, ignisDefeated: false,
      iceWolvesKilled: 0, golemsKilled: 0, boreasDefeated: false,
      voidKnightsKilled: 0, vaelorDefeated: false, completedAll: false
    },
    stats: { enemiesDefeated: 0, wolvesTotal: 0, playTimeSec: 0 }
  };
}

const LEGACY_PET_MAP = {
  cachorro: 'lobo_blanco',
  espiritu: 'fantasma_hoz',
  fenix: 'gato_volador',
  golem: 'dragon_negro'
};

export function normalizeSave(raw) {
  if (!raw) return null;
  const cls = CLASSES[raw.heroClass] || CLASSES.guerrero;
  const homeMap = raw.faction === 'hierro' ? 'aldea_hierro' : 'aldea';
  const validMap = MAPS_META[raw.currentMap] ? raw.currentMap : homeMap;
  const visited = Array.isArray(raw.visitedMaps) && raw.visitedMaps.length > 0 ? [...raw.visitedMaps] : [homeMap];
  if (!visited.includes(validMap)) visited.push(validMap);
  if (!visited.includes(homeMap)) visited.push(homeMap);

  const migratedPets = (Array.isArray(raw.ownedPets) ? raw.ownedPets : ['lobo_blanco'])
    .map((id) => LEGACY_PET_MAP[id] || id)
    .filter((id) => Boolean(PETS[id]));
  if (migratedPets.length === 0) migratedPets.push('lobo_blanco');

  const rawActivePet = LEGACY_PET_MAP[raw.activePet] || raw.activePet;
  const activePet = rawActivePet && PETS[rawActivePet] ? rawActivePet : migratedPets[0];

  const ownedMounts = (Array.isArray(raw.ownedMounts) ? raw.ownedMounts : ['corcel_guerra'])
    .filter((id) => Boolean(MOUNTS[id]));
  if (!ownedMounts.includes('corcel_guerra')) ownedMounts.unshift('corcel_guerra');
  const activeMount = raw.activeMount && MOUNTS[raw.activeMount] && ownedMounts.includes(raw.activeMount)
    ? raw.activeMount
    : ownedMounts[0];

  const defeatedBosses = Array.isArray(raw.defeatedBosses)
    ? [...raw.defeatedBosses]
    : raw.quest?.malakorDefeated ? ['malakor'] : [];

  const unlockedTitles = Array.isArray(raw.unlockedTitles) ? [...raw.unlockedTitles] : [];
  for (const bId of defeatedBosses) {
    const tId = BOSS_META[bId]?.titleId;
    if (tId && !unlockedTitles.includes(tId)) unlockedTitles.push(tId);
  }

  const gearSlots = { ...defaultGearSlots(), ...(raw.gearSlots || {}), mascota: activePet };

  const legacyEquip = {
    weapon: {
      tier: EQUIP_TIERS.includes(raw.equipment?.weapon?.tier) ? raw.equipment.weapon.tier : 1,
      plus: Math.max(0, Math.min(12, Number(raw.equipment?.weapon?.plus ?? raw.weaponLevel ?? 0))),
      quality: Math.max(0, Math.min(4, Number(raw.equipment?.weapon?.quality || 0))),
      enchant: raw.equipment?.weapon?.enchant || null
    },
    armor: {
      tier: EQUIP_TIERS.includes(raw.equipment?.armor?.tier) ? raw.equipment.armor.tier : 1,
      plus: Math.max(0, Math.min(12, Number(raw.equipment?.armor?.plus || 0))),
      quality: Math.max(0, Math.min(4, Number(raw.equipment?.armor?.quality || 0))),
      enchant: raw.equipment?.armor?.enchant || null
    }
  };

  const gearUpgrades = defaultGearUpgrades(legacyEquip);
  if (raw.gearUpgrades && typeof raw.gearUpgrades === 'object') {
    for (const s of WEARABLE_SLOTS) {
      if (raw.gearUpgrades[s.id]) {
        const eqIt = gearSlots[s.id] && gearSlots[s.id] !== 'base' ? ITEMS[gearSlots[s.id]] : null;
        gearUpgrades[s.id] = normalizeGearPiece(raw.gearUpgrades[s.id], eqIt?.quality || 0);
      }
    }
  }
  // Mantener sincronía bidireccional con equipment.weapon / equipment.armor
  legacyEquip.weapon = { ...gearUpgrades.arma };
  legacyEquip.armor = { ...gearUpgrades.pechera };

  const itemUpgrades = {};
  if (raw.itemUpgrades && typeof raw.itemUpgrades === 'object') {
    for (const [itId, val] of Object.entries(raw.itemUpgrades)) {
      if (ITEMS[itId]) {
        itemUpgrades[itId] = normalizeGearPiece(val, ITEMS[itId].quality || 0);
      }
    }
  }

  return {
    version: 4,
    name: raw.name || 'Héroe',
    faction: raw.faction || 'alba',
    gender: raw.gender === 'female' ? 'female' : 'male',
    race: raw.race || 'Humano',
    heroClass: raw.heroClass || 'guerrero',
    level: Math.max(1, Math.min(MAX_LEVEL, Number(raw.level || 1))),
    xp: Math.max(0, Number(raw.xp || 0)),
    currentMap: validMap,
    visitedMaps: visited,
    defeatedBosses,
    unlockedTitles,
    activeTitle: raw.activeTitle && TITLES[raw.activeTitle] ? raw.activeTitle : (unlockedTitles[0] || null),
    vaelorVictoryShown: Boolean(raw.vaelorVictoryShown),
    x: raw.x ?? 800,
    y: raw.y ?? 720,
    hp: raw.hp ?? cls.hp,
    maxHp: raw.maxHp ?? cls.hp,
    mp: raw.mp ?? cls.mp,
    maxMp: raw.maxMp ?? cls.mp,
    gold: raw.gold ?? 60,
    equipment: legacyEquip,
    gearSlots,
    gearUpgrades,
    itemUpgrades,
    skillPoints: Number(raw.skillPoints ?? Math.max(1, Number(raw.level || 1))),
    skillLevels: Array.isArray(raw.skillLevels) && raw.skillLevels.length === 3 ? raw.skillLevels : [1, 1, 1],
    talentPoints: Number(raw.talentPoints ?? Math.max(1, Number(raw.level || 1))),
    talentLevels: {
      fuerza_bruta: 0, impetu: 0, golpe_letal: 0,
      determinacion: 0, pared_hierro: 0, mente_clara: 0,
      ...(raw.talentLevels || {})
    },
    ownedPets: [...new Set(migratedPets)],
    activePet,
    petProgress: {
      lobo_blanco: { level: 1, xp: 0 },
      fantasma_hoz: { level: 1, xp: 0 },
      gato_volador: { level: 1, xp: 0 },
      dragon_negro: { level: 1, xp: 0 },
      ...(raw.petProgress || {})
    },
    ownedMounts: [...new Set(ownedMounts)],
    activeMount,
    openedChests: Array.isArray(raw.openedChests) ? raw.openedChests : [],
    unlockedAchievements: Array.isArray(raw.unlockedAchievements) ? raw.unlockedAchievements : [],
    backpack: Array.isArray(raw.backpack) ? raw.backpack : [{ id: 'pocion_vida', qty: 2 }],
    quest: {
      currentId: 1, talkedBlacksmith: false, dummyHits: 0, wolvesKilled: 0,
      goblinsKilled: 0, crystalsCollected: 0, malakorDefeated: false,
      scorpionsKilled: 0, nomadsKilled: 0, ignisDefeated: false,
      iceWolvesKilled: 0, golemsKilled: 0, boreasDefeated: false,
      voidKnightsKilled: 0, vaelorDefeated: false, completedAll: false,
      ...(raw.quest || {}),
      // Si la partida previa terminó en la 5/5 pero aún no venció a Vaelor, continuar en el capítulo 6+
      ...(raw.quest?.completedAll && !defeatedBosses.includes('vaelor')
        ? {
            completedAll: false,
            currentId: defeatedBosses.includes('boreas') ? 10 : defeatedBosses.includes('ignis') ? 8 : 6
          }
        : {})
    },
    stats: { enemiesDefeated: 0, wolvesTotal: raw.quest?.wolvesKilled || 0, playTimeSec: 0, ...(raw.stats || {}) }
  };
}
