/**
 * Controlador de HUD Horizontal 16:9, Características (Equipo 12 ranuras / Habilidades / Talentos),
 * Mascotas de Valoria, Jefes de Valoria, Mapa Ilustrado, Mejoras, Tienda, Logros y Diálogos.
 * 100% Pixel Art 16-bit real (cero emojis del sistema, cero textos cortados, cero barras de scroll).
 */

import {
  MAX_LEVEL,
  CLASSES,
  ITEMS,
  PETS,
  MOUNTS,
  QUALITIES,
  ENCHANTMENTS,
  QUESTS,
  ACHIEVEMENTS,
  MAPS_META,
  FACTIONS,
  DEFENSE_SLOTS,
  OFFENSE_SLOTS,
  WEARABLE_SLOTS,
  TALENTS,
  TITLES,
  BOSS_META,
  getClassLabel,
  petXpNeeded,
  getTierUpgradeCost,
  getPlusUpgradeCost,
  getPlusSuccessChance,
  getQualityUpgradeCost,
  computeSlotBonuses,
  normalizeGearPiece
} from './data.js';
import { sfx } from '../audio.js';
import {
  getSkillIconSvg,
  drawDetailedHeroSprite,
  drawPetSprite,
  drawIllustratedWorldMap,
  drawMountPreviewCanvas
} from './preview.js';
import {
  pixelIcon,
  drawBossPortraitCard,
  drawPetPortraitBackdrop
} from './pixelArt.js';
import { onAssetsUpdated, getNpcAsset, getPetPortraitDataUrl, getAsset, drawUiBackdrop, drawFootAnchoredSprite } from './assetLoader.js';
import {
  AI_CHARACTERS_DEFS,
  getCharacterMemory,
  getAiState,
  chatWithAiCharacter,
  decideCharacterNextGoal,
  generateImmediateNpcReport,
  getDynamicPriceMultiplier,
  hasGeminiApiKey
} from './geminiAI.js';

let lastIconClass = null;
let lastPetIconKey = null;
let staticHudIconsMounted = false;
let selectedBagIndex = -1;
let activeBagFilter = 'all';
let selectedWorldMapId = 'aldea';
let worldMapNodes = [];
let selectedShopQty = 1;
let selectedPetShowcaseId = null;
let selectedMountShowcaseId = null;

// Estado interactivo del Yunque Rúnico (Ranura de Objeto + Ranura de Gema)
let forgeState = {
  targetKind: 'slot', // 'slot' | 'bag'
  slotId: 'arma',
  bagIndex: -1,
  gemId: 'gema_esmeralda'
};

export function setForgeTargetSlot(slotId) {
  if (slotId && WEARABLE_SLOTS.some((s) => s.id === slotId)) {
    forgeState.targetKind = 'slot';
    forgeState.slotId = slotId;
    forgeState.bagIndex = -1;
  }
}

export function setForgeFromBackpackItem(bagIndex, itemId) {
  const it = ITEMS[itemId];
  if (!it) return;
  if (it.type === 'gem') {
    forgeState.gemId = itemId;
  } else if (it.type === 'equipment') {
    forgeState.targetKind = 'bag';
    forgeState.bagIndex = bagIndex;
  }
}

function getQualityCssClass(qualIdx = 0) {
  if (qualIdx >= 4) return 'q-legendario';
  if (qualIdx === 3) return 'q-epico';
  if (qualIdx >= 1) return 'q-raro';
  return 'q-normal';
}

onAssetsUpdated(() => {
  staticHudIconsMounted = false;
  lastIconClass = null;
  lastPetIconKey = null;
});

function ensureStaticHudIcons() {
  if (staticHudIconsMounted) return;
  const map = [
    ['hud-boss-skull-ico', 'skull', 16],
    ['ico-hud-bosses', 'skull', 20],
    ['ico-hud-pause', 'pause', 18],
    ['ico-hud-potion', 'pocion_vida', 22],
    ['ico-hud-upgrades', 'anvil', 20],
    ['ico-hud-shop', 'coin', 20],
    ['ico-hud-mounts', 'montura', 20],
    ['ico-hud-backpack', 'backpack', 20]
  ];
  for (const [id, key, size] of map) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = pixelIcon(key, size);
  }
  staticHudIconsMounted = true;
}

export function formatQuestStatus(q) {
  if (q.completedAll) return 'Misiones completadas (Explora hasta Nv. 90)';
  if (q.currentId === 1) return '1/5: Habla con el Tabernero';
  if (q.currentId === 2) return q.talkedBlacksmith ? `2/5: Golpea los Muñecos (${q.dummyHits}/3)` : '2/5: Habla con el Herrero';
  if (q.currentId === 3) return `3/5: Lobos Corruptos (${q.wolvesKilled}/5)`;
  if (q.currentId === 4) return `4/5: Trasgos (${q.goblinsKilled}/4) · Cristales (${q.crystalsCollected}/3)`;
  if (q.currentId === 5) return q.malakorDefeated ? '5/5: Vuelve con el Tabernero' : '5/5: Derrota a Malakor en la Cueva';
  return '';
}

export function updateHudDom(snap) {
  ensureStaticHudIcons();
  const cls = CLASSES[snap.heroClass] || CLASSES.guerrero;

  if (lastIconClass !== snap.heroClass) {
    lastIconClass = snap.heroClass;
    const icoEl = document.getElementById('hud-class-icon');
    if (icoEl) icoEl.innerHTML = pixelIcon(snap.heroClass, 32);
    for (let i = 0; i < 4; i++) {
      const ico = document.getElementById(`ico-skill-${i}`);
      if (ico) ico.innerHTML = getSkillIconSvg(snap.heroClass, i, 44);
    }
  }

  const lvlEl = document.getElementById('hud-level-badge');
  if (lvlEl) lvlEl.textContent = `Nv.${snap.level}`;

  document.getElementById('hud-hero-name').textContent = snap.name;
  const hudGoldEl = document.getElementById('hud-gold');
  if (hudGoldEl) hudGoldEl.textContent = `${snap.gold} Oro`;
  const hudInlineGold = document.getElementById('hud-hero-gold');
  if (hudInlineGold) hudInlineGold.textContent = `${snap.gold} Oro`;

  const mmCoords = document.getElementById('minimap-coords');
  if (mmCoords && typeof snap.x === 'number') {
    mmCoords.textContent = `${Math.round(snap.x / 10)}, ${Math.round(snap.y / 10)}`;
  }
  const mmZoomBtn = document.getElementById('btn-minimap-zoom');
  if (mmZoomBtn && snap.minimapZoom) {
    mmZoomBtn.textContent = `${snap.minimapZoom}x`;
  }
  const mountDockBtn = document.getElementById('btn-hud-mounts');
  if (mountDockBtn) {
    mountDockBtn.classList.toggle('btn-gold', Boolean(snap.mounted));
  }

  const hpPct = Math.max(0, Math.min(100, (snap.hp / Math.max(1, snap.maxHp)) * 100));
  document.getElementById('hud-hp-fill').style.width = `${hpPct}%`;
  document.getElementById('hud-hp-text').textContent = `PV ${snap.hp}/${snap.maxHp}`;

  const mpPct = Math.max(0, Math.min(100, (snap.mp / Math.max(1, snap.maxMp)) * 100));
  const mpFill = document.getElementById('hud-mp-fill');
  if (mpFill) mpFill.style.width = `${mpPct}%`;
  const mpText = document.getElementById('hud-mp-text');
  if (mpText) mpText.textContent = `PM ${snap.mp}/${snap.maxMp}`;

  const xpPct = snap.level >= MAX_LEVEL ? 100 : Math.max(0, Math.min(100, (snap.xp / Math.max(1, snap.xpNeeded)) * 100));
  const xpFill = document.getElementById('hud-xp-fill');
  if (xpFill) xpFill.style.width = `${xpPct}%`;

  // Recuadro de Mascota activa con icono Pixel Art 16x16
  const petObj = snap.activePet ? PETS[snap.activePet] : null;
  const petKey = petObj ? petObj.id : 'mascota';
  if (lastPetIconKey !== petKey) {
    lastPetIconKey = petKey;
    const petIcoEl = document.getElementById('hud-pet-icon');
    if (petIcoEl) {
      const petPortrait = petObj ? getPetPortraitDataUrl(petKey) : null;
      petIcoEl.innerHTML = petPortrait
        ? `<img src="${petPortrait}" width="22" height="22" class="pixel-icon-svg" style="image-rendering:pixelated;object-fit:contain" alt="" aria-hidden="true" />`
        : pixelIcon(petKey, 20);
    }
  }
  if (petObj) {
    document.getElementById('hud-pet-name').textContent = petObj.name;
    document.getElementById('hud-pet-lvl').textContent = `Nv.${snap.petLevel}`;
    const pPct = Math.min(100, (snap.petXp / Math.max(1, snap.petXpNeeded)) * 100);
    document.getElementById('hud-pet-xp').style.width = `${pPct}%`;
  } else {
    document.getElementById('hud-pet-name').textContent = 'Sin mascota';
    document.getElementById('hud-pet-lvl').textContent = 'Abrir';
    document.getElementById('hud-pet-xp').style.width = '0%';
  }

  document.getElementById('hud-zone').textContent = snap.zone;
  document.getElementById('hud-quest-text').textContent = formatQuestStatus(snap.quest);

  // Reloj del ciclo Día / Tarde / Noche al lado del botón de Jefes
  const clockBadge = document.getElementById('hud-clock-badge');
  const clockText = document.getElementById('hud-clock-text');
  const clockPhase = document.getElementById('hud-clock-phase');
  if (clockBadge && clockText && typeof snap.timeOfDay === 'number') {
    const t = ((snap.timeOfDay % 1) + 1) % 1;
    let totalMins = 0;
    if (t < 0.55) {
      totalMins = 360 + (t / 0.55) * 720; // 06:00 -> 18:00
    } else if (t < 0.72) {
      totalMins = 1080 + ((t - 0.55) / 0.17) * 120; // 18:00 -> 20:00
    } else {
      totalMins = (1200 + ((t - 0.72) / 0.28) * 600) % 1440; // 20:00 -> 06:00
    }
    const hh = String(Math.floor(totalMins / 60) % 24).padStart(2, '0');
    const mm = String(Math.floor(totalMins % 60)).padStart(2, '0');
    clockText.textContent = `${hh}:${mm}`;
    const isNight = t > 0.72;
    const isDusk = t > 0.55 && !isNight;
    clockBadge.classList.toggle('is-night', isNight);
    clockBadge.classList.toggle('is-dusk', isDusk);
    if (clockPhase) clockPhase.textContent = isNight ? '☾' : isDusk ? '◐' : '☀';
  }
  document.getElementById('hud-potion-count').textContent = String(snap.potions);
  document.getElementById('hud-bag-count').textContent = `${snap.bagCount}/16`;

  cls.skills.forEach((sk, idx) => {
    const lbl = document.getElementById(`lbl-skill-${idx + 1}`);
    if (lbl) lbl.textContent = sk.short;
  });

  for (let i = 0; i < 4; i++) {
    const cdEl = document.getElementById(`cd-skill-${i}`);
    if (cdEl) {
      const rem = snap.cooldowns[i];
      const maxCd = i === 0 ? cls.basicCooldown : (cls.skills[i - 1]?.cooldown || 1);
      if (rem > 0.08) {
        cdEl.textContent = rem.toFixed(1);
        const deg = Math.round((rem / maxCd) * 360);
        cdEl.style.background = `conic-gradient(rgba(13,10,20,0.78) ${deg}deg, rgba(13,10,20,0.2) 0deg)`;
      } else {
        cdEl.textContent = '';
        cdEl.style.background = '';
      }
    }
  }

  // Barra metálica de Jefe con Calavera Pixel Art y Furia
  const bossWrap = document.getElementById('hud-boss-bar');
  if (snap.boss) {
    bossWrap.classList.remove('hidden');
    document.getElementById('hud-boss-name').textContent = snap.boss.name;
    document.getElementById('hud-boss-fury').classList.toggle('hidden', !snap.boss.fury);
    const bp = Math.max(0, (snap.boss.hp / snap.boss.maxHp) * 100);
    document.getElementById('hud-boss-fill').style.width = `${bp}%`;
    document.getElementById('hud-boss-text').textContent = `${snap.boss.hp} / ${snap.boss.maxHp}`;
  } else {
    bossWrap.classList.add('hidden');
  }

  const promptBtn = document.getElementById('btn-interact-prompt');
  if (snap.interactable) {
    promptBtn.classList.remove('hidden');
    promptBtn.textContent = snap.interactable.label;
  } else {
    promptBtn.classList.add('hidden');
  }
}

/* =========================================================
   VENTANA FLOTANTE DE ESTADÍSTICAS Y GRADO DE MEJORA (TOOLTIP RPG)
   ========================================================= */
function getUpgradeGradeColor(plus = 0, qualityIdx = 0) {
  // Priorizar el color más alto entre el grado +1..+12 y la calidad del objeto
  let plusTier = 0;
  if (plus >= 12) plusTier = 4;
  else if (plus >= 9) plusTier = 3;
  else if (plus >= 6) plusTier = 2;
  else if (plus >= 3) plusTier = 1;
  const tier = Math.max(plusTier, qualityIdx || 0);
  const palette = [
    '#38BDF8', // +0..+2 / Normal (Azul Arcano)
    '#22C55E', // +3..+5 / Mejorado (Verde Esmeralda)
    '#EAB308', // +6..+8 / Clásico (Dorado Clásico)
    '#C084FC', // +9..+11 / Épico (Morado Reliquia)
    '#FDE047'  // +12 / Legendario (Oro Legendario Brillante)
  ];
  return palette[Math.min(palette.length - 1, Math.max(0, tier))];
}

function ensureItemHoverTooltipEl() {
  let el = document.getElementById('valoria-item-tooltip');
  if (!el) {
    el = document.createElement('div');
    el.id = 'valoria-item-tooltip';
    el.className = 'valoria-item-tooltip hidden';
    document.body.appendChild(el);
  }
  return el;
}

export function hideItemHoverTooltip() {
  const el = document.getElementById('valoria-item-tooltip');
  if (el) el.classList.add('hidden');
}

function positionItemHoverTooltip(ev) {
  const el = document.getElementById('valoria-item-tooltip');
  if (!el || el.classList.contains('hidden')) return;
  const pad = 14;
  const rect = el.getBoundingClientRect();
  let x = (ev.clientX || 0) + 16;
  let y = (ev.clientY || 0) + 14;
  if (x + rect.width + pad > window.innerWidth) {
    x = Math.max(pad, (ev.clientX || 0) - rect.width - 14);
  }
  if (y + rect.height + pad > window.innerHeight) {
    y = Math.max(pad, window.innerHeight - rect.height - pad);
  }
  el.style.left = `${Math.round(x)}px`;
  el.style.top = `${Math.round(y)}px`;
}

function showItemHoverTooltip(ev, data) {
  if (!data) {
    hideItemHoverTooltip();
    return;
  }
  const el = ensureItemHoverTooltipEl();
  const statsHtml = (data.stats || [])
    .map(
      (s) => `<div class="vtt-stat-row">
        <span class="vtt-stat-lbl">${s.label}</span>
        <strong class="vtt-stat-val" style="color:${s.color || '#4ADE80'}">${s.value}</strong>
      </div>`
    )
    .join('');

  const iconContent = data.iconHtml || pixelIcon(data.iconKey, 28);
  el.style.borderColor = data.color || '#38BDF8';
  el.innerHTML = `
    <div class="vtt-header">
      <div class="vtt-icon">${iconContent}</div>
      <div class="vtt-title-wrap">
        <div class="vtt-name" style="color:${data.color || '#F8FAFC'}">${data.name}</div>
        <div class="vtt-sub">${data.subtitle || ''}</div>
      </div>
    </div>
    ${statsHtml ? `<div class="vtt-stats">${statsHtml}</div>` : ''}
    ${data.desc ? `<div class="vtt-desc">${data.desc}</div>` : ''}
    <div class="vtt-grade-footer" style="border-top-color:${data.color || '#334155'}44">
      <span class="vtt-grade-label">Grado</span>
      <span class="vtt-grade-badge" style="color:${data.color || '#FDE047'};border-color:${data.color || '#FDE047'}66">${data.gradeBadge || '+0'}</span>
    </div>
  `;
  el.classList.remove('hidden');
  positionItemHoverTooltip(ev);
}

function buildItemTooltipDataForPlayer(p, it, qty = 1, slotOverride = null) {
  if (!it) return null;
  let upg = null;
  if (it.type === 'equipment') {
    if (slotOverride && p.gearUpgrades?.[slotOverride]) {
      upg = p.gearUpgrades[slotOverride];
    } else if (p.itemUpgrades?.[it.id]) {
      upg = p.itemUpgrades[it.id];
    } else if (it.slot && p.gearSlots?.[it.slot] === it.id && p.gearUpgrades?.[it.slot]) {
      upg = p.gearUpgrades[it.slot];
    }
  }
  const targetSlot = slotOverride || it.slot || 'pechera';
  const computed = it.type === 'equipment'
    ? computeSlotBonuses(targetSlot, it.id, upg)
    : null;

  const refPlus = computed ? computed.plus : 0;
  const qualIdx = computed ? computed.quality : (it.quality ?? (it.type === 'gem' ? 2 : it.type === 'consumable' ? 1 : 0));
  const qualObj = QUALITIES[qualIdx] || QUALITIES[0];
  const color = it.gemColor || getUpgradeGradeColor(refPlus, qualIdx);
  const stats = [];

  if (computed) {
    if (computed.atk) stats.push({ label: 'Ataque Total', value: `+${computed.atk} ATQ`, color: '#4ADE80' });
    if (computed.def) stats.push({ label: 'Defensa Total', value: `+${computed.def} DEF`, color: '#38BDF8' });
    if (computed.hp) stats.push({ label: 'Vida Máxima', value: `+${computed.hp} PV`, color: '#F87171' });
    if (computed.mp) stats.push({ label: 'Energía (PM)', value: `+${computed.mp} PM`, color: '#60A5FA' });
    if (computed.crit) stats.push({ label: 'Golpe Crítico', value: `+${computed.crit}%`, color: '#FDE047' });
    if (computed.speed) stats.push({ label: 'Velocidad', value: `+${computed.speed}`, color: '#FDE047' });
    stats.push({ label: 'Nivel de Forja', value: `Nv. ${computed.tier}`, color: '#E2E8F0' });
    if (computed.enchant && ENCHANTMENTS[computed.enchant]) {
      stats.push({ label: 'Encantamiento', value: ENCHANTMENTS[computed.enchant].name, color: ENCHANTMENTS[computed.enchant].color });
    }
  } else {
    if (it.heal) stats.push({ label: 'Restaura Vida', value: `+${it.heal} PV`, color: '#4ADE80' });
    if (it.mana) stats.push({ label: 'Restaura Energía', value: `+${it.mana} PM`, color: '#38BDF8' });
    if (it.speedBoost) stats.push({ label: 'Velocidad', value: `+45% (${it.speedBoost}s)`, color: '#FDE047' });
  }
  if (qty > 1) stats.push({ label: 'Cantidad', value: `x${qty}`, color: '#E2E8F0' });

  const gradeBadge = it.type === 'equipment'
    ? `+${refPlus} · ${qualObj.name}`
    : it.type === 'gem'
    ? 'Joya de Forja'
    : it.type === 'consumable'
    ? 'Consumible'
    : 'Material';

  return {
    iconKey: it.id,
    name: it.type === 'equipment' && refPlus > 0 ? `${it.name} +${refPlus}` : it.name,
    subtitle: it.type === 'equipment' ? `Equipo ${qualObj.name} · Ranura ${targetSlot.toUpperCase()}` : it.type === 'gem' ? 'Gema de Mejora' : 'Objeto de Mochila',
    color,
    stats,
    desc: it.desc,
    gradeBadge
  };
}

function equipOrUseFromBackpackIndex(engine, bagIndex, preferredGearSlot = null, { onToast, onSave, onClose } = {}) {
  const p = engine?.player;
  if (!p || !Array.isArray(p.backpack)) return false;
  const slot = p.backpack[bagIndex];
  if (!slot || !ITEMS[slot.id]) return false;
  const it = ITEMS[slot.id];

  if (it.type === 'equipment') {
    const isRingItem = Boolean(it.isRing || it.slot === 'anillo1' || it.slot === 'anillo2');
    let targetSlot = it.slot;
    if (isRingItem) {
      if (preferredGearSlot === 'anillo1' || preferredGearSlot === 'anillo2') {
        targetSlot = preferredGearSlot;
      } else if (!p.gearSlots.anillo1) {
        targetSlot = 'anillo1';
      } else if (!p.gearSlots.anillo2) {
        targetSlot = 'anillo2';
      } else {
        targetSlot = it.slot || 'anillo1';
      }
    }
    const prevItem = p.gearSlots[targetSlot];
    if (!p.itemUpgrades) p.itemUpgrades = {};
    if (!p.gearUpgrades) p.gearUpgrades = {};

    // Preservar mejora previa del ítem que vuelve a la mochila
    if (prevItem && ITEMS[prevItem] && p.gearUpgrades[targetSlot]) {
      p.itemUpgrades[prevItem] = { ...p.gearUpgrades[targetSlot] };
    }

    // Fusionar el mejor progreso entre la ranura y el ítem entrante
    const curSlotUpg = normalizeGearPiece(p.gearUpgrades[targetSlot], it.quality || 0);
    const incomingUpg = normalizeGearPiece(p.itemUpgrades[it.id], it.quality || 0);
    p.gearUpgrades[targetSlot] = {
      tier: Math.max(curSlotUpg.tier || 1, incomingUpg.tier || 1),
      plus: Math.max(curSlotUpg.plus || 0, incomingUpg.plus || 0),
      quality: Math.max(curSlotUpg.quality || 0, incomingUpg.quality || 0, it.quality || 0),
      enchant: incomingUpg.enchant || curSlotUpg.enchant || null
    };

    slot.qty -= 1;
    if (slot.qty <= 0) {
      p.backpack.splice(bagIndex, 1);
    }
    if (prevItem && ITEMS[prevItem]) {
      engine.addItemToBackpack(prevItem, 1);
    }
    p.gearSlots[targetSlot] = it.id;
    engine.recalcDerivedStats(true);
    sfx.playUpgrade();
    onToast?.(`¡Equipaste ${it.name}!`, 'success');
    onSave?.();
    return true;
  } else if (it.type === 'consumable') {
    if (engine.useConsumable(it.id)) {
      onSave?.();
      if (it.teleportVillage) onClose?.();
      return true;
    }
  }
  return false;
}

/* =========================================================
   VENTANA FLOTANTE IZQUIERDA (C): CARACTERÍSTICAS (EQUIPO / HABILIDADES / TALENTOS)
   ========================================================= */
export function renderCharacterModal(engine, activeTab, { onToast, onSave, onOpenUpgrades, onOpenPets, onOpenMounts, onClose, onRefreshAll }) {
  hideItemHoverTooltip();
  const body = document.getElementById('character-tab-body');
  if (!body) return;
  const p = engine.player;
  const cls = CLASSES[p.heroClass] || CLASSES.guerrero;
  const st = engine.getComputedStats();

  const refreshViews = () => {
    renderCharacterModal(engine, activeTab, { onToast, onSave, onOpenUpgrades, onOpenPets, onOpenMounts, onClose, onRefreshAll });
    onRefreshAll?.();
  };

  if (activeTab === 'equipo') {
    const getSlotInfo = (slotDef) => {
      const val = p.gearSlots?.[slotDef.id];
      const item = val && ITEMS[val] ? ITEMS[val] : null;
      const pet = slotDef.id === 'mascota' && p.activePet ? PETS[p.activePet] : null;
      const isBase = val === 'base' || (!val && (slotDef.id === 'arma' || slotDef.id === 'pechera'));
      const filled = Boolean(item || pet || isBase);
      const rawUpg = slotDef.id !== 'mascota' ? p.gearUpgrades?.[slotDef.id] : null;
      const computed = filled && slotDef.id !== 'mascota'
        ? computeSlotBonuses(slotDef.id, val || 'base', rawUpg)
        : null;
      const qualIdx = computed ? computed.quality : (pet ? 2 : 0);
      const plusLvl = computed ? computed.plus : 0;
      const enchantObj = computed?.enchant ? ENCHANTMENTS[computed.enchant] : null;
      const iconKey = item ? item.id : pet ? pet.id : slotDef.id;
      const displayName = item
        ? item.name
        : pet
        ? `${pet.name} (Nv.${p.petProgress?.[pet.id]?.level || 1})`
        : isBase
        ? (slotDef.id === 'arma' ? cls.weapon : cls.armor)
        : `${slotDef.label} (Vacío)`;

      let tooltipData = null;
      if (item) {
        tooltipData = buildItemTooltipDataForPlayer(p, item, 1, slotDef.id);
      } else if (pet) {
        const petLvl = p.petProgress?.[pet.id]?.level || 1;
        const petAtk = Math.round(pet.atkBase + (petLvl - 1) * pet.atkPerLvl);
        const petDef = Math.round(pet.defBase + (petLvl - 1) * pet.defPerLvl);
        const petHp = Math.round(pet.hpBase + (petLvl - 1) * pet.hpPerLvl);
        const color = getUpgradeGradeColor(petLvl, petLvl >= 15 ? 4 : petLvl >= 8 ? 3 : 2);
        tooltipData = {
          iconKey: pet.id,
          name: `${pet.name} (Nv.${petLvl})`,
          subtitle: 'Mascota Compañera (Clic para abrir Santuario)',
          color,
          stats: [
            { label: 'Bono de Ataque', value: `+${petAtk} ATQ`, color: '#4ADE80' },
            { label: 'Bono de Defensa', value: `+${petDef} DEF`, color: '#38BDF8' },
            { label: 'Bono de Vida', value: `+${petHp} PV`, color: '#F87171' },
            { label: 'Golpe Crítico', value: `+${pet.critBase}%`, color: '#FDE047' }
          ],
          desc: pet.desc,
          gradeBadge: `Nivel ${petLvl}`
        };
      } else if (isBase && computed) {
        const qual = QUALITIES[computed.quality] || QUALITIES[0];
        const color = getUpgradeGradeColor(computed.plus, computed.quality);
        const stats = [];
        if (computed.atk) stats.push({ label: 'Ataque', value: `+${computed.atk} ATQ`, color: '#4ADE80' });
        if (computed.def) stats.push({ label: 'Defensa', value: `+${computed.def} DEF`, color: '#38BDF8' });
        if (computed.hp) stats.push({ label: 'Vida Máxima', value: `+${computed.hp} PV`, color: '#4ADE80' });
        stats.push({ label: 'Nivel de Forja', value: `Nv. ${computed.tier}`, color: '#E2E8F0' });
        stats.push({ label: 'Calidad', value: `${qual.name} (x${qual.mult.toFixed(2)})`, color });
        if (enchantObj) stats.push({ label: 'Encantamiento', value: enchantObj.name, color: enchantObj.color });
        tooltipData = {
          iconKey,
          name: `${displayName}${computed.plus > 0 ? ` +${computed.plus}` : ''}`,
          subtitle: `${slotDef.label} Base · ${getClassLabel(p.heroClass, p.gender)}`,
          color,
          stats,
          desc: 'Haz clic y pulsa "Mejorar" para llevar esta pieza al Yunque Rúnico.',
          gradeBadge: `+${computed.plus} · ${qual.name}`
        };
      } else {
        tooltipData = {
          iconKey,
          name: `${slotDef.label} (Vacío)`,
          subtitle: 'Ranura disponible',
          color: '#64748B',
          stats: [],
          desc: 'Adquiere equipo en Mercado Real → Armería Base o derrota Jefes de Valoria.',
          gradeBadge: 'Vacío'
        };
      }

      return { filled, qualIdx, plusLvl, enchantObj, iconKey, displayName, tooltipData };
    };

    const slotTooltipMap = new Map();
    const renderSlot = (slotDef) => {
      const info = getSlotInfo(slotDef);
      if (info.tooltipData) slotTooltipMap.set(slotDef.id, info.tooltipData);
      const qClass = info.filled ? getQualityCssClass(info.qualIdx) : '';
      return `<button type="button" class="gear-slot-btn ${info.filled ? `equipped ${qClass}` : 'empty-slot'}" data-gear-slot="${slotDef.id}" data-slot-name="${info.displayName}" aria-label="${slotDef.label}">
        ${pixelIcon(info.iconKey, 24)}
        ${info.plusLvl > 0 ? `<span class="slot-plus-tag">+${info.plusLvl}</span>` : ''}
        ${info.enchantObj ? `<span class="slot-enchant-dot" style="color:${info.enchantObj.color};background:${info.enchantObj.color}"></span>` : ''}
      </button>`;
    };

    const unlockedTitles = p.unlockedTitles || [];
    const titleOptionsHtml = [
      `<option value="">${unlockedTitles.length ? 'Sin título visible' : 'Derrota Jefes para desbloquear Títulos'}</option>`,
      ...unlockedTitles.map((tId) => {
        const t = TITLES[tId];
        if (!t) return '';
        return `<option value="${t.id}" ${p.activeTitle === t.id ? 'selected' : ''}>👑 ${t.name} (${t.bonusText})</option>`;
      })
    ].join('');

    body.innerHTML = `
      <div class="equip-doll-panel compact-only-equip">
        <div class="equip-doll-grid">
          <div class="equip-col">${DEFENSE_SLOTS.map(renderSlot).join('')}</div>
          <div class="doll-center-wrap">
            <canvas id="char-doll-canvas" width="204" height="172"></canvas>
            <div class="char-title-bar">
              <select id="select-active-title" class="char-title-select" title="Título activo sobre tu héroe">
                ${titleOptionsHtml}
              </select>
            </div>
          </div>
          <div class="equip-col">${OFFENSE_SLOTS.map(renderSlot).join('')}</div>
        </div>

        <div class="char-stats-strip">
          <div class="char-stat-pill"><span>PV</span><strong>${st.maxHp}</strong></div>
          <div class="char-stat-pill"><span>PM</span><strong>${st.maxMp}</strong></div>
          <div class="char-stat-pill"><span>ATQ</span><strong style="color:#4ADE80">${st.atk}</strong></div>
          <div class="char-stat-pill"><span>DEF</span><strong style="color:#38BDF8">${st.def}</strong></div>
          <div class="char-stat-pill"><span>CRÍT</span><strong style="color:#FDE047">${st.crit}%</strong></div>
          <div class="char-stat-pill"><span>VEL</span><strong>${Math.round(st.speed / 20)}</strong></div>
        </div>

        <div class="char-slot-actions-bar">
          <span id="char-selected-slot-lbl" style="font-size:0.72rem;color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Selecciona una ranura para mejorar o gestionar</span>
          <div style="display:flex;gap:5px;flex-shrink:0">
            <button type="button" id="btn-char-unequip" class="btn btn-secondary btn-xs hidden">Quitar</button>
            <button type="button" id="btn-char-go-upgrades" class="btn btn-gold btn-xs">${pixelIcon('anvil', 14)} Yunque</button>
            <button type="button" id="btn-char-open-mounts" class="btn btn-secondary btn-xs">${pixelIcon('montura', 14)} Monturas</button>
          </div>
        </div>
      </div>
    `;

    const dollCanvas = document.getElementById('char-doll-canvas');
    if (dollCanvas) {
      const ctx = dollCanvas.getContext('2d');
      ctx.clearRect(0, 0, dollCanvas.width, dollCanvas.height);
      ctx.imageSmoothingEnabled = false;
      // Pedestal rúnico traslúcido en lugar de fondo opaco
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(102, 140, 42, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(102, 140, 38, 10, 0, 0, Math.PI * 2);
      ctx.stroke();

      drawDetailedHeroSprite(ctx, 102, 134, 2.85, {
        faction: p.faction, gender: p.gender, race: p.race, heroClass: p.heroClass,
        wings: p.gearSlots?.alas || null, gearSlots: p.gearSlots, equipment: p.equipment,
        dir: 0, attackTimer: 0
      }, performance.now() / 1000);
    }

    document.getElementById('select-active-title')?.addEventListener('change', (ev) => {
      p.activeTitle = ev.target.value || null;
      sfx.playCoin();
      onSave?.();
      onToast?.(p.activeTitle ? `Título activo: "${TITLES[p.activeTitle]?.name}"` : 'Título ocultado.', 'info');
    });

    const unequipBtn = document.getElementById('btn-char-unequip');
    const upgBtn = document.getElementById('btn-char-go-upgrades');
    const selLbl = document.getElementById('char-selected-slot-lbl');
    let selectedGearSlotId = null;

    // Permitir arrastrar objetos desde la Mochila (B) hacia cualquier ranura o al panel de Equipo para equiparlos
    const equipPanel = body.querySelector('.equip-doll-panel');
    const handleEquipDrop = (e, targetSlotId = null) => {
      e.preventDefault();
      e.stopPropagation();
      equipPanel?.classList.remove('drag-over');
      body.querySelectorAll('.gear-slot-btn').forEach((el) => el.classList.remove('drag-over'));
      const dragInfo = window.__valoriaBagDrag;
      if (!dragInfo || typeof dragInfo.bagIndex !== 'number') return;
      window.__valoriaBagDragHandled = true;
      if (equipOrUseFromBackpackIndex(engine, dragInfo.bagIndex, targetSlotId, { onToast, onSave, onClose })) {
        refreshViews();
      }
    };

    if (equipPanel) {
      equipPanel.addEventListener('dragover', (e) => {
        if (!window.__valoriaBagDrag) return;
        e.preventDefault();
        equipPanel.classList.add('drag-over');
      });
      equipPanel.addEventListener('dragleave', () => equipPanel.classList.remove('drag-over'));
      equipPanel.addEventListener('drop', (e) => handleEquipDrop(e, null));
    }

    body.querySelectorAll('.gear-slot-btn').forEach((btn) => {
      const slotId = btn.dataset.gearSlot;
      const showTip = (ev) => {
        const tData = slotTooltipMap.get(slotId);
        if (tData && ev) showItemHoverTooltip(ev, tData);
      };
      btn.addEventListener('mouseenter', (ev) => showTip(ev));
      btn.addEventListener('mousemove', (ev) => positionItemHoverTooltip(ev));
      btn.addEventListener('mouseleave', () => hideItemHoverTooltip());
      btn.addEventListener('focus', (ev) => showTip(ev));
      btn.addEventListener('blur', () => hideItemHoverTooltip());
      btn.addEventListener('dragover', (e) => {
        if (!window.__valoriaBagDrag) return;
        e.preventDefault();
        e.stopPropagation();
        btn.classList.add('drag-over');
      });
      btn.addEventListener('dragleave', () => btn.classList.remove('drag-over'));
      btn.addEventListener('drop', (e) => handleEquipDrop(e, slotId));
      btn.addEventListener('click', () => {
        hideItemHoverTooltip();
        if (slotId === 'mascota') {
          onOpenPets?.();
          return;
        }
        body.querySelectorAll('.gear-slot-btn').forEach((el) => el.classList.remove('active-slot'));
        btn.classList.add('active-slot');
        selectedGearSlotId = slotId;
        setForgeTargetSlot(slotId);
        if (selLbl) selLbl.textContent = btn.dataset.slotName || slotId;
        if (upgBtn) upgBtn.innerHTML = `${pixelIcon('anvil', 14)} Mejorar`;
        const curVal = p.gearSlots?.[slotId];
        if (unequipBtn) {
          if (curVal && curVal !== 'base') {
            unequipBtn.classList.remove('hidden');
            unequipBtn.textContent = 'Quitar';
          } else if (!curVal && (slotId === 'pechera' || slotId === 'arma')) {
            unequipBtn.classList.remove('hidden');
            unequipBtn.textContent = 'Equipar Base';
          } else {
            unequipBtn.classList.add('hidden');
          }
        }
      });
      btn.addEventListener('dblclick', () => {
        if (slotId === 'mascota') return onOpenPets?.();
        setForgeTargetSlot(slotId);
        onOpenUpgrades?.();
      });
    });

    if (unequipBtn) {
      unequipBtn.addEventListener('click', () => {
        if (!selectedGearSlotId) return;
        const curVal = p.gearSlots?.[selectedGearSlotId];
        if (curVal && curVal !== 'base') {
          if (ITEMS[curVal]) {
            if (!p.itemUpgrades) p.itemUpgrades = {};
            if (p.gearUpgrades?.[selectedGearSlotId]) {
              p.itemUpgrades[curVal] = { ...p.gearUpgrades[selectedGearSlotId] };
            }
            engine.addItemToBackpack(curVal, 1);
            onToast(`Desequipaste ${ITEMS[curVal].name} y volvió a tu mochila.`, 'info');
          }
          p.gearSlots[selectedGearSlotId] = (selectedGearSlotId === 'pechera' || selectedGearSlotId === 'arma') ? 'base' : null;
        } else if (selectedGearSlotId === 'pechera' || selectedGearSlotId === 'arma') {
          p.gearSlots[selectedGearSlotId] = 'base';
          onToast('Equipo base equipado.', 'success');
        }
        engine.recalcDerivedStats(true);
        sfx.playCoin();
        onSave();
        refreshViews();
      });
    }

    upgBtn?.addEventListener('click', () => {
      if (selectedGearSlotId) setForgeTargetSlot(selectedGearSlotId);
      onOpenUpgrades?.();
    });
    document.getElementById('btn-char-open-mounts')?.addEventListener('click', () => {
      if (onOpenMounts) onOpenMounts();
      else engine.toggleMount();
    });
    return;
  }

  if (activeTab === 'habilidades') {
    const resetCost = 200;
    body.innerHTML = `
      <div class="skills-tab-layout">
        <div class="bag-footer-bar" style="margin-bottom:6px">
          <strong>Puntos de Habilidad: <span style="color:#FDE047">${p.skillPoints || 0}</span></strong>
          <button type="button" id="btn-reset-skills" class="btn btn-secondary btn-xs">Restablecer (${resetCost} Oro)</button>
        </div>
        <div id="skills-list-rows" class="skills-glass-list"></div>
        <div style="font-size:0.68rem;color:#94a3b8;text-align:center;margin-top:4px">
          Arrastra cualquier medallón a la barra inferior (1–8) para personalizar tus atajos.
        </div>
      </div>
    `;
    const rowsWrap = document.getElementById('skills-list-rows');

    const attachHover = (el, tData) => {
      el.addEventListener('mouseenter', (ev) => showItemHoverTooltip(ev, tData));
      el.addEventListener('mousemove', (ev) => positionItemHoverTooltip(ev));
      el.addEventListener('mouseleave', () => hideItemHoverTooltip());
      el.addEventListener('dragstart', () => hideItemHoverTooltip());
    };

    // 1. Tarjeta de Ataque Básico
    const basicCard = document.createElement('div');
    basicCard.className = 'skill-glass-card icon-slot-card';
    basicCard.style.flexDirection = ' initial';
    basicCard.draggable = true;
    basicCard.dataset.skillIndex = '0';
    basicCard.innerHTML = `
      <div class="skill-medallion-box">
        ${getSkillIconSvg(p.heroClass, 0, 38)}
      </div>
      <div class="skill-card-info">
        <div class="skill-card-title-row">
          <strong class="skill-card-title">Ataque Básico (${cls.weapon})</strong>
        </div>
        <div class="skill-meta-tags">
          <span class="skill-meta-pill" style="color:#4ADE80">100% ATQ</span>
          <span class="skill-meta-pill" style="color:#38BDF8">0 PM</span>
          <span class="skill-meta-pill" style="color:#FDE047">CD ${cls.basicCooldown}s</span>
        </div>
      </div>
      <div class="skill-card-controls">
        <span class="vtt-grade-badge" style="font-size:0.68rem">Base</span>
      </div>
    `;
    attachHover(basicCard, {
      iconHtml: getSkillIconSvg(p.heroClass, 0, 28),
      name: `Ataque Básico (${cls.weapon})`,
      subtitle: `Técnica Base · ${getClassLabel(p.heroClass, p.gender)}`,
      color: '#38BDF8',
      stats: [
        { label: 'Daño Físico / Arcano', value: '100% ATQ', color: '#4ADE80' },
        { label: 'Costo de Energía', value: '0 PM', color: '#38BDF8' },
        { label: 'Tiempo de Recarga', value: `${cls.basicCooldown}s`, color: '#FDE047' }
      ],
      desc: 'Ataque principal de tu clase. Arrastra su medallón a cualquier casilla de la barra inferior.',
      gradeBadge: 'Base'
    });
    rowsWrap.appendChild(basicCard);

    // 2. Tarjetas traslúcidas de las 3 habilidades activas con pips de rango 1..5
    cls.skills.forEach((sk, idx) => {
      const lvl = p.skillLevels?.[idx] || 1;
      const effCd = Math.max(1.2, sk.cooldown - (lvl - 1) * 0.25).toFixed(1);
      const dmgBonusPct = (lvl - 1) * 14;
      const skColor = getUpgradeGradeColor(lvl * 2, lvl >= 5 ? 4 : lvl >= 3 ? 3 : 1);
      let pipsHtml = '';
      for (let r = 1; r <= 5; r++) {
        pipsHtml += `<span class="rank-pip ${r <= lvl ? 'filled' : ''}"></span>`;
      }

      const card = document.createElement('div');
      card.className = 'skill-glass-card icon-slot-card';
      card.draggable = true;
      card.dataset.skillIndex = String(idx + 1);
      card.innerHTML = `
        <div class="skill-medallion-box" style="border-color:${skColor}">
          ${getSkillIconSvg(p.heroClass, idx + 1, 38)}
        </div>
        <div class="skill-card-info">
          <div class="skill-card-title-row">
            <strong class="skill-card-title" style="color:${skColor}">${sk.name}</strong>
          </div>
          <div class="skill-meta-tags">
            <span class="skill-meta-pill" style="color:#38BDF8">${sk.mpCost} PM</span>
            <span class="skill-meta-pill" style="color:#4ADE80">CD ${effCd}s</span>
            ${dmgBonusPct > 0 ? `<span class="skill-meta-pill" style="color:#FDE047">+${dmgBonusPct}% Poder</span>` : ''}
          </div>
          <div class="skill-rank-pips">${pipsHtml}</div>
        </div>
        <div class="skill-card-controls">
          <span style="font-family:var(--font-pixel);font-size:0.7rem;color:${skColor}">Nv.${lvl}/5</span>
          <button type="button" class="btn btn-gold btn-xs" data-upg-skill="${idx}" ${lvl >= 5 || (p.skillPoints || 0) <= 0 ? 'disabled' : ''}>
            ${lvl >= 5 ? 'Máx.' : '+ Subir'}
          </button>
        </div>
      `;

      attachHover(card, {
        iconHtml: getSkillIconSvg(p.heroClass, idx + 1, 28),
        name: `${sk.name} (Nv.${lvl}/5)`,
        subtitle: `Habilidad Activa · ${getClassLabel(p.heroClass, p.gender)}`,
        color: skColor,
        stats: [
          { label: 'Rango Actual', value: `Nv. ${lvl} / 5`, color: skColor },
          { label: 'Costo de Energía', value: `${sk.mpCost} PM`, color: '#38BDF8' },
          { label: 'Enfriamiento', value: `${effCd}s`, color: '#4ADE80' }
        ],
        desc: `${sk.desc} (Arrastra la tarjeta a la barra de acción inferior).`,
        gradeBadge: `Rango ${lvl}/5`
      });

      card.querySelector('[data-upg-skill]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        hideItemHoverTooltip();
        p.skillLevels[idx] = lvl + 1;
        p.skillPoints -= 1;
        sfx.playUpgrade();
        onSave();
        renderCharacterModal(engine, 'habilidades', { onToast, onSave, onOpenUpgrades, onOpenPets, onOpenMounts, onClose, onRefreshAll });
      });
      rowsWrap.appendChild(card);
    });

    document.getElementById('btn-reset-skills')?.addEventListener('click', () => {
      if (p.gold < resetCost) return onToast('Necesitas 200 Oro para restablecer habilidades.', 'error');
      const spent = p.skillLevels.reduce((acc, v) => acc + Math.max(0, v - 1), 0);
      if (spent === 0) return onToast('Tus habilidades ya están en nivel base.');
      p.gold -= resetCost;
      p.skillLevels = [1, 1, 1];
      p.skillPoints += spent;
      sfx.playCoin();
      onToast('Puntos de habilidad restablecidos.', 'success');
      onSave();
      renderCharacterModal(engine, 'habilidades', { onToast, onSave, onOpenUpgrades, onOpenPets, onOpenMounts, onClose, onRefreshAll });
    });
    return;
  }

  // Pestaña Talentos: 2 Árboles Visuales Conectados (Senda de Furia y Senda del Baluarte)
  const resetCost = 250;
  const tl = p.talentLevels || {};
  body.innerHTML = `
    <div class="skills-tab-layout">
      <div class="bag-footer-bar" style="margin-bottom:6px">
        <strong>Puntos de Talento: <span style="color:#FDE047">${p.talentPoints || 0}</span></strong>
        <button type="button" id="btn-reset-talents" class="btn btn-secondary btn-xs">Reiniciar (${resetCost} Oro)</button>
      </div>
      <div class="talent-trees-dual">
        <div class="talent-tree-col furia">
          <div class="talent-tree-head" style="color:#FB923C">${pixelIcon('flame', 15)} SENDA FURIA</div>
          <div id="branch-furia" style="width:100%;display:flex;flex-direction:column;align-items:center"></div>
        </div>
        <div class="talent-tree-col baluarte">
          <div class="talent-tree-head" style="color:#38BDF8">${pixelIcon('shield', 15)} SENDA BALUARTE</div>
          <div id="branch-baluarte" style="width:100%;display:flex;flex-direction:column;align-items:center"></div>
        </div>
      </div>
      <div class="talent-passive-summary">
        <span>Pasivas Activas:</span>
        <strong style="color:#4ADE80">+${(tl.fuerza_bruta || 0) * 4} ATQ</strong>
        <strong style="color:#FDE047">+${(tl.golpe_letal || 0) * 3}% CRÍT</strong>
        <strong style="color:#F87171">+${(tl.determinacion || 0) * 25} PV</strong>
        <strong style="color:#38BDF8">+${(tl.pared_hierro || 0) * 3} DEF</strong>
        <strong style="color:#60A5FA">+${(tl.mente_clara || 0) * 18} PM</strong>
      </div>
    </div>
  `;

  const renderBranch = (list, elId, branchTitle) => {
    const wrap = document.getElementById(elId);
    list.forEach((node, idx) => {
      const lvl = p.talentLevels?.[node.id] || 0;
      const prevLvl = idx === 0 ? 5 : (p.talentLevels?.[list[idx - 1].id] || 0);
      const prereqMet = idx === 0 || prevLvl >= 1;
      const tColor = getUpgradeGradeColor(lvl * 2, lvl >= 5 ? 4 : lvl >= 3 ? 3 : lvl > 0 ? 1 : 0);

      if (idx > 0) {
        const line = document.createElement('div');
        line.className = `talent-connector-line ${prevLvl > 0 ? 'lit' : ''}`;
        wrap.appendChild(line);
      }

      const row = document.createElement('div');
      row.className = `talent-node-row ${lvl > 0 ? 'unlocked' : ''}`;
      if (!prereqMet) row.style.opacity = '0.55';
      const canAdd = prereqMet && lvl < node.maxLevel && (p.talentPoints || 0) > 0;

      row.innerHTML = `
        <div class="talent-node-ico" style="border-color:${lvl > 0 ? tColor : 'rgba(148,163,184,0.35)'}">
          ${pixelIcon(node.icon, 24)}
        </div>
        <div class="talent-node-meta">
          <div class="talent-node-name">${node.name}</div>
          <div class="talent-node-rank">${lvl}/${node.maxLevel} · <span style="color:#94a3b8;font-family:sans-serif;font-size:0.63rem">${node.desc.replace(' por nivel', '')}</span></div>
        </div>
        <button type="button" class="btn btn-gold btn-xs" style="padding:2px 7px" ${canAdd ? '' : 'disabled'}>+</button>
      `;

      const statBonusText = node.atk
        ? `+${lvl * node.atk} ATQ`
        : node.speed
        ? `+${lvl * node.speed} Velocidad`
        : node.crit
        ? `+${lvl * node.crit}% Crítico`
        : node.hp
        ? `+${lvl * node.hp} PV`
        : node.def
        ? `+${lvl * node.def} DEF`
        : `+${lvl * (node.mp || 18)} PM`;

      const tData = {
        iconKey: node.icon,
        name: `${node.name} (${lvl}/${node.maxLevel})`,
        subtitle: `${branchTitle}${!prereqMet ? ' · Requiere 1 pto en el nodo anterior' : ''}`,
        color: tColor,
        stats: [
          { label: 'Bono Actual', value: statBonusText, color: '#4ADE80' },
          { label: 'Por Rango', value: node.desc, color: '#38BDF8' }
        ],
        desc: 'Talento pasivo permanente en tu árbol de maestría.',
        gradeBadge: `Rango ${lvl}/${node.maxLevel}`
      };
      row.addEventListener('mouseenter', (ev) => showItemHoverTooltip(ev, tData));
      row.addEventListener('mousemove', (ev) => positionItemHoverTooltip(ev));
      row.addEventListener('mouseleave', () => hideItemHoverTooltip());

      const upgradeNode = (e) => {
        e?.stopPropagation();
        if (!canAdd) return;
        hideItemHoverTooltip();
        p.talentLevels[node.id] = lvl + 1;
        p.talentPoints -= 1;
        engine.recalcDerivedStats(true);
        sfx.playUpgrade();
        onSave();
        renderCharacterModal(engine, 'talentos', { onToast, onSave, onOpenUpgrades, onOpenPets, onOpenMounts, onClose, onRefreshAll });
      };
      row.querySelector('button')?.addEventListener('click', upgradeNode);
      row.addEventListener('click', upgradeNode);
      wrap.appendChild(row);
    });
  };

  renderBranch(TALENTS.furia, 'branch-furia', 'Senda de Furia');
  renderBranch(TALENTS.baluarte, 'branch-baluarte', 'Senda del Baluarte');

  document.getElementById('btn-reset-talents')?.addEventListener('click', () => {
    if (p.gold < resetCost) return onToast('Necesitas 250 Oro para reiniciar talentos.', 'error');
    const spent = Object.values(p.talentLevels).reduce((a, b) => a + b, 0);
    if (spent === 0) return onToast('No tienes puntos de talento asignados.');
    p.gold -= resetCost;
    Object.keys(p.talentLevels).forEach((k) => { p.talentLevels[k] = 0; });
    p.talentPoints += spent;
    engine.recalcDerivedStats(false);
    sfx.playCoin();
    onToast('Talentos reiniciados.', 'success');
    onSave();
    renderCharacterModal(engine, 'talentos', { onToast, onSave, onOpenUpgrades, onOpenPets, onOpenMounts, onClose, onRefreshAll });
  });
}

/* =========================================================
   VENTANA FLOTANTE DERECHA (B): MOCHILA TRASLÚCIDA CON FILTROS Y RAREZAS
   ========================================================= */
export function renderBackpackModal(engine, { onToast, onSave, onClose, onRefreshCharacter, onOpenUpgrades } = {}) {
  hideItemHoverTooltip();
  const body = document.getElementById('backpack-modal-body');
  const titleEl = document.getElementById('backpack-modal-title');
  if (!body || !engine?.player) return;
  const p = engine.player;

  if (titleEl) titleEl.textContent = `Mochila (${p.backpack.length}/16)`;

  const rubies = engine.getItemQty('gema_rubi');
  const emeralds = engine.getItemQty('gema_esmeralda');
  const sapphires = engine.getItemQty('gema_zafiro');

  body.innerHTML = `
    <div class="bag-panel compact-only-bag">
      <div class="bag-filter-pills">
        <button type="button" class="bag-filter-pill ${activeBagFilter === 'all' ? 'active' : ''}" data-bag-filter="all">Todo</button>
        <button type="button" class="bag-filter-pill ${activeBagFilter === 'equipment' ? 'active' : ''}" data-bag-filter="equipment">Equipo</button>
        <button type="button" class="bag-filter-pill ${activeBagFilter === 'gem' ? 'active' : ''}" data-bag-filter="gem">Gemas</button>
        <button type="button" class="bag-filter-pill ${activeBagFilter === 'consumable' ? 'active' : ''}" data-bag-filter="consumable">Pociones</button>
      </div>
      <div id="char-bag-grid" class="backpack-grid"></div>
      <div class="bag-gems-strip">
        <span style="color:#FDE047;display:inline-flex;align-items:center;gap:4px">${pixelIcon('coin', 14)} ${p.gold} Oro</span>
        <span style="display:inline-flex;align-items:center;gap:8px;color:#E2E8F0">
          <span title="Rubíes">${pixelIcon('gema_rubi', 13)} ${rubies}</span>
          <span title="Esmeraldas">${pixelIcon('gema_esmeralda', 13)} ${emeralds}</span>
          <span title="Zafiros">${pixelIcon('gema_zafiro', 13)} ${sapphires}</span>
        </span>
      </div>
      <div class="bag-quick-bar">
        <button type="button" id="btn-char-drop" class="btn btn-secondary btn-xs" disabled>Botar</button>
        <div style="display:flex;gap:5px;align-items:center">
          <button type="button" id="btn-bag-to-forge" class="btn btn-secondary btn-xs" disabled>${pixelIcon('anvil', 13)} Al Yunque</button>
          <button type="button" id="btn-char-use-equip" class="btn btn-gold btn-xs" disabled>Usar / Equipar</button>
        </div>
      </div>
    </div>
  `;

  const bagGrid = document.getElementById('char-bag-grid');
  const dropBtn = document.getElementById('btn-char-drop');
  const forgeBtn = document.getElementById('btn-bag-to-forge');
  const useBtn = document.getElementById('btn-char-use-equip');
  const bagModalCard = document.querySelector('#modal-backpack .modal-card');
  const charModalEl = document.getElementById('modal-character');
  const charModalCard = document.querySelector('#modal-character .modal-card');
  const upgModalEl = document.getElementById('modal-upgrades');
  const upgModalCard = document.querySelector('#modal-upgrades .modal-card');
  selectedBagIndex = -1;

  body.querySelectorAll('[data-bag-filter]').forEach((fBtn) => {
    fBtn.addEventListener('click', () => {
      activeBagFilter = fBtn.dataset.bagFilter || 'all';
      renderBackpackModal(engine, { onToast, onSave, onClose, onRefreshCharacter, onOpenUpgrades });
    });
  });

  const refreshBoth = () => {
    renderBackpackModal(engine, { onToast, onSave, onClose, onRefreshCharacter, onOpenUpgrades });
    onRefreshCharacter?.();
  };

  const triggerDropToGround = (bagIdx) => {
    hideItemHoverTooltip();
    const dropped = engine.dropBackpackItem ? engine.dropBackpackItem(bagIdx, 1) : false;
    if (!dropped && p.backpack[bagIdx]) {
      p.backpack[bagIdx].qty -= 1;
      if (p.backpack[bagIdx].qty <= 0) p.backpack.splice(bagIdx, 1);
      onToast?.('Objeto descartado de la mochila.', 'info');
    }
    onSave?.();
    refreshBoth();
  };

  const matchesFilter = (it) => {
    if (!it || activeBagFilter === 'all') return true;
    if (activeBagFilter === 'gem') return it.type === 'gem' || it.type === 'material';
    return it.type === activeBagFilter;
  };

  for (let i = 0; i < 16; i++) {
    const slot = p.backpack[i];
    const b = document.createElement('button');
    b.type = 'button';
    const it = slot && ITEMS[slot.id] ? ITEMS[slot.id] : null;
    const dimmed = it && !matchesFilter(it);
    const savedUpg = it?.type === 'equipment' ? p.itemUpgrades?.[it.id] : null;
    const effQual = it?.type === 'equipment'
      ? Math.max(it.quality || 0, savedUpg?.quality || 0)
      : it?.type === 'gem'
      ? 2
      : 0;
    const qClass = it ? getQualityCssClass(effQual) : '';
    const plusVal = savedUpg?.plus || 0;

    b.className = `bag-slot ${it ? `filled ${qClass}` : 'empty'}`;
    if (dimmed) b.style.opacity = '0.24';

    if (it) {
      const tData = buildItemTooltipDataForPlayer(p, it, slot.qty);
      b.dataset.name = it.name;
      b.setAttribute('aria-label', it.name);
      b.draggable = true;
      b.innerHTML = `
        ${pixelIcon(it.id, 26)}
        ${plusVal > 0 ? `<span class="slot-plus-tag">+${plusVal}</span>` : ''}
        <span class="bag-slot-qty">${slot.qty}</span>
      `;
      b.addEventListener('mouseenter', (ev) => showItemHoverTooltip(ev, tData));
      b.addEventListener('mousemove', (ev) => positionItemHoverTooltip(ev));
      b.addEventListener('mouseleave', () => hideItemHoverTooltip());
      b.addEventListener('dragstart', () => {
        hideItemHoverTooltip();
        window.__valoriaBagDrag = { bagIndex: i, itemId: it.id };
        window.__valoriaBagDragHandled = false;
      });
      b.addEventListener('dragend', (ev) => {
        hideItemHoverTooltip();
        const wasHandled = Boolean(window.__valoriaBagDragHandled);
        window.__valoriaBagDrag = null;
        window.__valoriaBagDragHandled = false;
        if (wasHandled) return;

        const cx = ev.clientX || 0;
        const cy = ev.clientY || 0;
        if (cx <= 0 && cy <= 0) return;

        // Si se soltó sobre la barra inferior estilo WoW, no botar al suelo
        const wowBar = document.getElementById('wow-actionbar');
        if (wowBar) {
          const wRect = wowBar.getBoundingClientRect();
          if (cx >= wRect.left && cx <= wRect.right && cy >= wRect.top && cy <= wRect.bottom) {
            return;
          }
        }

        // Si se soltó sobre la Forja Rúnica abierta, colocar en la ranura de Objeto o Gema
        if (upgModalEl && !upgModalEl.classList.contains('hidden') && upgModalCard) {
          const uRect = upgModalCard.getBoundingClientRect();
          if (cx >= uRect.left && cx <= uRect.right && cy >= uRect.top && cy <= uRect.bottom) {
            if (it.type === 'equipment' || it.type === 'gem') {
              setForgeFromBackpackItem(i, it.id);
              renderUpgradesModal(engine, 'anvil', onToast, onSave);
              return;
            }
          }
        }

        // Si se soltó sobre la ventana izquierda de Características (C), equiparlo directamente
        if (charModalEl && !charModalEl.classList.contains('hidden') && charModalCard) {
          const cRect = charModalCard.getBoundingClientRect();
          if (cx >= cRect.left && cx <= cRect.right && cy >= cRect.top && cy <= cRect.bottom) {
            if (equipOrUseFromBackpackIndex(engine, i, null, { onToast, onSave, onClose })) {
              refreshBoth();
            }
            return;
          }
        }

        // Si se soltó fuera de la ventana de Mochila (en el suelo del mapa), botarlo al suelo
        if (bagModalCard) {
          const bRect = bagModalCard.getBoundingClientRect();
          const isOutsideBag = cx < bRect.left - 10 || cx > bRect.right + 10 || cy < bRect.top - 10 || cy > bRect.bottom + 10;
          if (isOutsideBag) {
            triggerDropToGround(i);
          }
        }
      });
      b.addEventListener('click', () => {
        bagGrid.querySelectorAll('.bag-slot').forEach((el) => el.classList.remove('selected-bag'));
        b.classList.add('selected-bag');
        selectedBagIndex = i;
        if (dropBtn) dropBtn.disabled = false;
        if (forgeBtn) {
          forgeBtn.disabled = !(it.type === 'equipment' || it.type === 'gem');
        }
        if (useBtn) {
          useBtn.disabled = !(it.type === 'consumable' || it.type === 'equipment');
          useBtn.textContent = it.type === 'equipment' ? 'Equipar' : it.teleportVillage ? 'Viajar' : 'Usar';
        }
      });
      b.addEventListener('dblclick', () => {
        hideItemHoverTooltip();
        if (it.type === 'gem') {
          setForgeFromBackpackItem(i, it.id);
          if (onOpenUpgrades) onOpenUpgrades();
          else {
            document.getElementById('modal-upgrades')?.classList.remove('hidden');
            renderUpgradesModal(engine, 'anvil', onToast, onSave);
          }
          return;
        }
        if (equipOrUseFromBackpackIndex(engine, i, null, { onToast, onSave, onClose })) {
          refreshBoth();
        }
      });
    } else {
      b.innerHTML = '';
    }
    bagGrid.appendChild(b);
  }

  dropBtn?.addEventListener('click', () => {
    if (selectedBagIndex < 0 || !p.backpack[selectedBagIndex]) return;
    triggerDropToGround(selectedBagIndex);
  });

  forgeBtn?.addEventListener('click', () => {
    if (selectedBagIndex < 0 || !p.backpack[selectedBagIndex]) return;
    const slot = p.backpack[selectedBagIndex];
    hideItemHoverTooltip();
    setForgeFromBackpackItem(selectedBagIndex, slot.id);
    if (onOpenUpgrades) onOpenUpgrades();
    else {
      document.getElementById('modal-upgrades')?.classList.remove('hidden');
      renderUpgradesModal(engine, 'anvil', onToast, onSave);
    }
  });

  useBtn?.addEventListener('click', () => {
    if (selectedBagIndex < 0 || !p.backpack[selectedBagIndex]) return;
    hideItemHoverTooltip();
    if (equipOrUseFromBackpackIndex(engine, selectedBagIndex, null, { onToast, onSave, onClose })) {
      refreshBoth();
    }
  });
}

/* =========================================================
   SANTUARIO DE MASCOTAS (EXCLUSIVO COMPAÑEROS)
   ========================================================= */
export function renderPetsModal(engine, onToast, onSave) {
  hideItemHoverTooltip();
  const grid = document.getElementById('pets-grid');
  if (!grid || !engine?.player) return;
  const p = engine.player;
  document.getElementById('pets-gold').textContent = `${p.gold} Oro`;

  if (!selectedPetShowcaseId || !PETS[selectedPetShowcaseId]) {
    selectedPetShowcaseId = p.activePet || 'lobo_blanco';
  }
  const pet = PETS[selectedPetShowcaseId];
  const owned = (p.ownedPets || []).includes(pet.id);
  const isActive = p.activePet === pet.id;
  const prog = p.petProgress?.[pet.id] || { level: 1, xp: 0 };
  const xpNeed = Math.max(1, petXpNeeded(prog.level));
  const xpPct = Math.min(100, Math.round((prog.xp / xpNeed) * 100));
  const atk = Math.round(pet.atkBase + (prog.level - 1) * pet.atkPerLvl);
  const def = Math.round(pet.defBase + (prog.level - 1) * pet.defPerLvl);
  const hp = Math.round(pet.hpBase + (prog.level - 1) * pet.hpPerLvl);
  const petColor = owned ? getUpgradeGradeColor(prog.level, prog.level >= 15 ? 4 : prog.level >= 8 ? 3 : 2) : '#94A3B8';

  const rosterHtml = Object.values(PETS)
    .map((pt) => {
      const own = (p.ownedPets || []).includes(pt.id);
      const pr = p.petProgress?.[pt.id] || { level: 1 };
      const sel = pt.id === pet.id;
      const act = p.activePet === pt.id;
      return `
        <button type="button" class="companion-roster-item ${sel ? 'selected' : ''} ${own ? '' : 'locked'}" data-pet-pick="${pt.id}">
          <span class="shop-card-ico" style="width:40px;height:40px">${pixelIcon(pt.id, 28)}</span>
          <span style="flex:1;min-width:0">
            <strong style="font-family:var(--font-pixel);font-size:0.82rem;display:block">${pt.name}</strong>
            <small style="color:${own ? '#38BDF8' : '#FDE047'};font-size:0.68rem">${own ? `Nv.${pr.level}${act ? ' · Activa' : ''}` : `Adoptar · ${pt.price} Oro`}</small>
          </span>
          ${act ? '<span class="slot-enchant-dot" style="position:static;color:#4ADE80;background:#4ADE80"></span>' : ''}
        </button>
      `;
    })
    .join('');

  grid.innerHTML = `
    <div class="companion-roster-list">${rosterHtml}</div>
    <div class="companion-stage-panel">
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <canvas id="active-pet-showcase-canvas" class="companion-canvas-box" width="232" height="192"></canvas>
        <div style="width:100%;display:flex;justify-content:space-between;font-size:0.72rem">
          <strong style="color:${petColor};font-family:var(--font-pixel)">Nivel ${prog.level}</strong>
          <span style="color:#94a3b8">EXP ${prog.xp}/${xpNeed}</span>
        </div>
        <div class="hud-xp-wrap" style="width:100%;height:8px !important"><div class="hud-xp-fill gold" style="width:${owned ? xpPct : 0}%"></div></div>
      </div>
      <div class="pet-showcase-right">
        <div class="pet-showcase-header">
          <strong class="pixel-heading" style="font-size:1.15rem;color:${petColor}">${pet.name}</strong>
          <span class="vtt-grade-badge" style="color:${petColor};border-color:${petColor}66">${isActive ? 'Compañera Activa' : owned ? 'En tu Santuario' : 'Sin adoptar'}</span>
        </div>
        <p class="pet-showcase-desc">${pet.desc}</p>
        <div class="pet-stats-detail-grid">
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Ataque</span><strong style="color:#4ADE80">+${atk} ATQ</strong></div>
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Defensa</span><strong style="color:#38BDF8">+${def} DEF</strong></div>
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Vida Máxima</span><strong style="color:#F87171">+${hp} PV</strong></div>
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Crítico</span><strong style="color:#FDE047">+${pet.critBase}%</strong></div>
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Recolección</span><strong>${pet.collectGems ? 'Oro y Gemas' : 'Oro'}</strong></div>
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Regeneración</span><strong style="color:#4ADE80">${pet.healPerTick > 0 ? `+${pet.healPerTick} PV / 4s` : '—'}</strong></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:4px">
          ${
            !owned
              ? `<button type="button" id="btn-pet-action" class="btn btn-gold btn-sm" ${p.gold < pet.price ? 'disabled' : ''}>Adoptar (${pet.price} Oro)</button>`
              : `<button type="button" id="btn-pet-action" class="btn btn-gold btn-sm" ${isActive ? 'disabled' : ''}>${isActive ? 'Invocada' : 'Invocar Compañera'}</button>`
          }
        </div>
      </div>
    </div>
  `;

  const cv = document.getElementById('active-pet-showcase-canvas');
  if (cv) {
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(116, 160, 54, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    if (!owned) ctx.filter = 'grayscale(0.85) brightness(0.7)';
    drawPetSprite(ctx, pet.id, 116, 128, 5.0, performance.now() / 1000);
    ctx.restore();
  }

  grid.querySelectorAll('[data-pet-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedPetShowcaseId = btn.dataset.petPick;
      renderPetsModal(engine, onToast, onSave);
    });
  });

  document.getElementById('btn-pet-action')?.addEventListener('click', () => {
    if (!owned) {
      if (p.gold < pet.price) return;
      p.gold -= pet.price;
      p.ownedPets.push(pet.id);
      sfx.playBuy();
      onToast?.(`¡Adoptaste a ${pet.name}!`, 'success');
      engine.checkAchievements();
    } else {
      sfx.playCoin();
      onToast?.(`${pet.name} ahora te acompaña.`, 'info');
    }
    p.activePet = pet.id;
    p.gearSlots.mascota = pet.id;
    engine.recalcDerivedStats(true);
    onSave?.();
    renderPetsModal(engine, onToast, onSave);
  });
}

/* =========================================================
   ESTABLO REAL: VENTANA DEDICADA DE MONTURAS
   ========================================================= */
let mountPreviewRaf = null;

export function stopMountPreviewLoop() {
  if (mountPreviewRaf) cancelAnimationFrame(mountPreviewRaf);
  mountPreviewRaf = null;
}

export function renderMountsModal(engine, onToast, onSave) {
  hideItemHoverTooltip();
  stopMountPreviewLoop();
  const grid = document.getElementById('mounts-grid');
  if (!grid || !engine?.player) return;
  const p = engine.player;
  if (!p.ownedMounts) p.ownedMounts = ['corcel_guerra'];
  if (!p.activeMount) p.activeMount = 'corcel_guerra';
  document.getElementById('mounts-gold').textContent = `${p.gold} Oro`;

  if (!selectedMountShowcaseId || !MOUNTS[selectedMountShowcaseId]) {
    selectedMountShowcaseId = p.activeMount;
  }
  const m = MOUNTS[selectedMountShowcaseId];
  const owned = p.ownedMounts.includes(m.id);
  const isActive = p.activeMount === m.id;
  const speedPct = Math.round((m.speedMult - 1) * 100);

  const rosterHtml = Object.values(MOUNTS)
    .map((mt) => {
      const own = p.ownedMounts.includes(mt.id);
      const sel = mt.id === m.id;
      const act = p.activeMount === mt.id;
      return `
        <button type="button" class="companion-roster-item ${sel ? 'selected' : ''} ${own ? '' : 'locked'}" data-mount-pick="${mt.id}">
          <span class="shop-card-ico" style="width:40px;height:40px;border-color:${mt.auraColor}">${pixelIcon(mt.id, 28)}</span>
          <span style="flex:1;min-width:0">
            <strong style="font-family:var(--font-pixel);font-size:0.8rem;display:block">${mt.name}</strong>
            <small style="color:${own ? '#4ADE80' : '#FDE047'};font-size:0.68rem">${mt.speedPctText} · ${own ? (act ? 'Equipada' : 'En establo') : `${mt.price} Oro`}</small>
          </span>
        </button>
      `;
    })
    .join('');

  grid.innerHTML = `
    <div class="companion-roster-list">${rosterHtml}</div>
    <div class="companion-stage-panel">
      <canvas id="mount-preview-canvas" class="companion-canvas-box" width="232" height="192"></canvas>
      <div class="pet-showcase-right">
        <div class="pet-showcase-header">
          <strong class="pixel-heading" style="font-size:1.1rem;color:${m.auraColor}">${m.name}</strong>
          <span class="vtt-grade-badge" style="color:${m.auraColor};border-color:${m.auraColor}66">${isActive ? (p.mounted ? 'Cabalgando' : 'Equipada') : owned ? 'En Establo' : 'Bloqueada'}</span>
        </div>
        <p class="pet-showcase-desc">${m.desc}</p>
        <div style="font-size:0.72rem;color:#cbd5e1">Velocidad de galope</div>
        <div class="hud-xp-wrap" style="height:10px !important"><div class="hud-xp-fill gold" style="width:${Math.min(100, speedPct * 1.2)}%"></div></div>
        <div class="pet-stats-detail-grid">
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Velocidad</span><strong style="color:#4ADE80">${m.speedPctText}</strong></div>
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Vida Pasiva</span><strong style="color:#F87171">+${m.hpBonus} PV</strong></div>
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Ataque Pasivo</span><strong style="color:#FDE047">+${m.atkBonus} ATQ</strong></div>
          <div class="pet-stat-box"><span class="vtt-stat-lbl">Defensa Pasiva</span><strong style="color:#38BDF8">+${m.defBonus} DEF</strong></div>
        </div>
        <small style="color:#94a3b8;font-size:0.7rem">Los bonos pasivos se aplican con la montura equipada. Pulsa <strong>Z</strong> para montar/desmontar; atacar te desmonta.</small>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${
            !owned
              ? `<button type="button" id="btn-mount-buy" class="btn btn-gold btn-sm" ${p.gold < m.price ? 'disabled' : ''}>Comprar (${m.price} Oro)</button>`
              : `<button type="button" id="btn-mount-equip" class="btn ${isActive ? 'btn-secondary' : 'btn-gold'} btn-sm" ${isActive ? 'disabled' : ''}>${isActive ? 'Equipada' : 'Equipar Montura'}</button>
                 <button type="button" id="btn-mount-ride" class="btn btn-gold btn-sm" ${isActive ? '' : 'disabled'}>${p.mounted && isActive ? 'Desmontar (Z)' : 'Montar ahora (Z)'}</button>`
          }
        </div>
      </div>
    </div>
  `;

  const cv = document.getElementById('mount-preview-canvas');
  const drawFrame = () => {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.save();
    if (!owned) ctx.filter = 'grayscale(0.8) brightness(0.75)';
    drawMountPreviewCanvas(cv, m, p, performance.now() / 1000);
    ctx.restore();
  };
  drawFrame();
  const loop = () => {
    if (!cv || !document.body.contains(cv) || document.getElementById('modal-mounts')?.classList.contains('hidden')) {
      mountPreviewRaf = null;
      return;
    }
    drawFrame();
    mountPreviewRaf = requestAnimationFrame(loop);
  };
  mountPreviewRaf = requestAnimationFrame(loop);

  grid.querySelectorAll('[data-mount-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMountShowcaseId = btn.dataset.mountPick;
      renderMountsModal(engine, onToast, onSave);
    });
  });

  document.getElementById('btn-mount-buy')?.addEventListener('click', () => {
    if (p.gold < m.price) return;
    p.gold -= m.price;
    p.ownedMounts.push(m.id);
    p.activeMount = m.id;
    engine.recalcDerivedStats(true);
    sfx.playBuy();
    onToast?.(`¡Nueva montura en tu establo: ${m.name}!`, 'success');
    onSave?.();
    renderMountsModal(engine, onToast, onSave);
  });

  document.getElementById('btn-mount-equip')?.addEventListener('click', () => {
    p.activeMount = m.id;
    engine.recalcDerivedStats(true);
    sfx.playCoin();
    onToast?.(`${m.name} equipada.`, 'info');
    onSave?.();
    renderMountsModal(engine, onToast, onSave);
  });

  document.getElementById('btn-mount-ride')?.addEventListener('click', () => {
    const wasPaused = engine.paused;
    if (wasPaused) engine.setPaused(false);
    engine.toggleMount();
    if (wasPaused) engine.setPaused(true);
    onSave?.();
    renderMountsModal(engine, onToast, onSave);
  });
}

/* =========================================================
   JEFES DE VALORIA (4 RETRATOS PIXEL ART EN 1 FILA DE 4 COLUMNAS)
   ========================================================= */
export function renderBossesModal(engine) {
  const grid = document.getElementById('bosses-grid');
  const p = engine.player;
  grid.innerHTML = '';

  for (const b of Object.values(BOSS_META)) {
    const defeated = p.defeatedBosses.includes(b.id);
    const dropItem = ITEMS[b.dropItemId];
    const titleObj = TITLES[b.titleId];

    const card = document.createElement('div');
    card.className = `rpg-portrait-card ${defeated ? 'highlight' : ''}`;
    card.innerHTML = `
      <div class="rpg-portrait-stage" style="height:190px"><canvas width="180" height="190" data-boss-preview="${b.id}"></canvas></div>
      <div class="boss-skull-badge">${pixelIcon(defeated ? 'crown' : 'skull_red', 18)}</div>
      <div class="wood-name-plate">
        <div style="font-size:1rem;letter-spacing:0.04em">${b.name.toUpperCase()}</div>
        <div style="font-size:0.75rem;color:#E2E8F0">${b.levelRange} · ${defeated ? 'Vencido' : 'Pendiente'}</div>
      </div>
      <small style="color:#FDE047;display:inline-flex;align-items:center;justify-content:center;gap:4px">
        ${dropItem ? pixelIcon(dropItem.id, 14) : ''} ${dropItem?.name || ''}
      </small>
      <small style="color:#4ADE80;font-size:0.72rem">${titleObj?.name} (${titleObj?.bonusText})</small>
    `;
    grid.appendChild(card);

    const cv = card.querySelector('canvas');
    if (cv) drawBossPortraitCard(cv, b.id, performance.now() / 1000);
  }
}

/* =========================================================
   MAPA ILUSTRADO DE VALORIA (VIAJE RÁPIDO)
   ========================================================= */
export function renderWorldMapModal(engine, onClose) {
  const canvas = document.getElementById('worldmap-canvas');
  const bar = document.getElementById('worldmap-detail-bar');
  const p = engine.player;
  if (!MAPS_META[selectedWorldMapId]) selectedWorldMapId = p.currentMap;

  const paint = () => {
    worldMapNodes = drawIllustratedWorldMap(canvas, MAPS_META, p, selectedWorldMapId, performance.now() / 1000);
    const m = MAPS_META[selectedWorldMapId];
    const visited = p.visitedMaps.includes(m.id);
    const isCurrent = p.currentMap === m.id;
    const locked = p.level < m.reqLevel;
    const boss = m.bossId ? BOSS_META[m.bossId] : null;
    const bossDone = boss && p.defeatedBosses.includes(boss.id);

    bar.innerHTML = `
      <div>
        <strong>${m.order}. ${m.name}</strong>
        <span class="worldmap-lvl">${m.levelRange}</span>
        ${boss ? `<small style="margin-left:8px;color:${bossDone ? '#FDE047' : '#FCA5A5'};display:inline-flex;align-items:center;gap:4px">${pixelIcon(bossDone ? 'crown' : 'skull', 14)} Jefe: ${boss.name} (${bossDone ? 'Vencido' : 'Pendiente'})</small>` : ''}
        <p style="font-size:0.8rem;color:var(--text-muted);margin-top:2px">${m.desc}</p>
      </div>
    `;

    const btn = document.createElement('button');
    btn.type = 'button';
    if (isCurrent) {
      btn.className = 'btn btn-secondary btn-sm';
      btn.textContent = 'Aquí estás';
      btn.disabled = true;
    } else if (!locked) {
      btn.className = 'btn btn-gold btn-sm';
      btn.textContent = 'Viajar ahora';
      btn.addEventListener('click', () => {
        engine.fastTravelTo(m.id);
        onClose();
      });
    } else {
      btn.className = 'btn btn-secondary btn-sm';
      btn.textContent = `Bloqueado (Req. Nv.${m.reqLevel})`;
      btn.disabled = true;
    }
    bar.appendChild(btn);
  };

  paint();
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const hit = worldMapNodes.find((n) => cx >= n.x && cx <= n.x + n.w && cy >= n.y && cy <= n.y + n.h);
    if (hit) {
      selectedWorldMapId = hit.id;
      paint();
    }
  };
}

/* =========================================================
   FORJA RÚNICA INTERACTIVA (RANURA OBJETO + RANURA GEMA) Y TIENDA
   ========================================================= */
export function renderUpgradesModal(engine, tabOrPieceKey, onToast, onSave) {
  hideItemHoverTooltip();
  const container = document.getElementById('upgrades-content');
  if (!container || !engine?.player) return;
  const p = engine.player;
  const cls = CLASSES[p.heroClass] || CLASSES.guerrero;

  if (tabOrPieceKey === 'weapon') {
    forgeState.targetKind = 'slot';
    forgeState.slotId = 'arma';
  } else if (tabOrPieceKey === 'armor') {
    forgeState.targetKind = 'slot';
    forgeState.slotId = 'pechera';
  }
  const activeTab = tabOrPieceKey === 'craft' ? 'craft' : 'anvil';

  document.querySelectorAll('[data-upgrade-tab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.upgradeTab === activeTab);
  });
  const goldEl = document.getElementById('upgrades-gold');
  if (goldEl) goldEl.textContent = `${p.gold} Oro`;

  if (!p.gearUpgrades) p.gearUpgrades = {};
  if (!p.itemUpgrades) p.itemUpgrades = {};

  // Pestaña 2: Artesanía con recursos del mundo
  if (activeTab === 'craft') {
    const woods = engine.getItemQty('madera_roble');
    const stones = engine.getItemQty('piedra_runica');
    const ores = engine.getItemQty('mineral_hierro');
    const essences = engine.getItemQty('esencia_hierro');
    const disguiseId = p.faction === 'alba' ? 'disfraz_hierro' : 'disfraz_alba';

    const recipes = [
      {
        id: 'elixir_forja',
        name: 'Elixir Maestro de Forja',
        icon: 'elixir_forja',
        desc: 'Restaura 420 PV y 140 PM en combate.',
        costText: '1 Madera + 1 Piedra Rúnica',
        canCraft: woods >= 1 && stones >= 1,
        craft: () => {
          engine.consumeItem('madera_roble', 1);
          engine.consumeItem('piedra_runica', 1);
          engine.addItemToBackpack('elixir_forja', 1);
          onToast?.('¡Fabricaste 1x Elixir Maestro de Forja!', 'success');
        }
      },
      {
        id: 'anillo_valor',
        name: 'Anillo del Valor',
        icon: 'anillo_valor',
        desc: 'Joya artesanal (+6 ATQ, +30 PV) equipable en Anillo 1 o 2.',
        costText: '2 Mineral + 1 Piedra + 45 Oro',
        canCraft: ores >= 2 && stones >= 1 && p.gold >= 45,
        craft: () => {
          p.gold -= 45;
          engine.consumeItem('mineral_hierro', 2);
          engine.consumeItem('piedra_runica', 1);
          engine.addItemToBackpack('anillo_valor', 1);
          onToast?.('¡Forjaste Anillo del Valor!', 'success');
        }
      },
      {
        id: 'collar_runico',
        name: 'Amuleto Rúnico del Alba',
        icon: 'collar_runico',
        desc: 'Colgante tallado (+5 ATQ, +32 PM, +2% Crítico).',
        costText: '2 Piedra Rúnica + 1 Esencia + 55 Oro',
        canCraft: stones >= 2 && (essences >= 1 || ores >= 1) && p.gold >= 55,
        craft: () => {
          p.gold -= 55;
          engine.consumeItem('piedra_runica', 2);
          if (essences >= 1) engine.consumeItem('esencia_hierro', 1);
          else engine.consumeItem('mineral_hierro', 1);
          engine.addItemToBackpack('collar_runico', 1);
          onToast?.('¡Tallaste Amuleto Rúnico del Alba!', 'success');
        }
      },
      {
        id: disguiseId,
        name: ITEMS[disguiseId]?.name || 'Disfraz de Infiltración',
        icon: disguiseId,
        desc: 'Cruza el Portal Vigilado de las Montañas Heladas sin alertar centinelas.',
        costText: '1 Madera + 1 Mineral + 60 Oro',
        canCraft: woods >= 1 && ores >= 1 && p.gold >= 60,
        craft: () => {
          p.gold -= 60;
          engine.consumeItem('madera_roble', 1);
          engine.consumeItem('mineral_hierro', 1);
          engine.addItemToBackpack(disguiseId, 1);
          onToast?.(`¡Fabricaste ${ITEMS[disguiseId]?.name}!`, 'success');
        }
      }
    ];

    container.innerHTML = `
      <div class="bag-gems-strip" style="margin-top:0;margin-bottom:8px">
        <span>Recursos de Artesanía:</span>
        <span style="display:flex;gap:12px;flex-wrap:wrap">
          <span style="color:#FDE047">🪵 Madera: ${woods}</span>
          <span style="color:#CBD5E1">🪨 Piedra: ${stones}</span>
          <span style="color:#38BDF8">⛏️ Mineral: ${ores}</span>
          <span style="color:#FB923C">⚒️ Esencia: ${essences}</span>
        </span>
      </div>
      <div class="shop-cards-grid"></div>
    `;
    const grid = container.querySelector('.shop-cards-grid');
    for (const r of recipes) {
      const card = document.createElement('div');
      card.className = 'shop-glass-card';
      card.innerHTML = `
        <div class="shop-card-top">
          <div class="shop-card-ico">${pixelIcon(r.icon, 30)}</div>
          <div>
            <div class="shop-card-title">${r.name}</div>
            <div class="shop-card-sub">${r.desc}</div>
          </div>
        </div>
        <div class="shop-card-foot">
          <span class="shop-price-pill" style="font-size:0.72rem">${r.costText}</span>
          <button type="button" class="btn btn-gold btn-xs" ${r.canCraft ? '' : 'disabled'}>Fabricar</button>
        </div>
      `;
      card.querySelector('button')?.addEventListener('click', () => {
        if (!r.canCraft) return;
        r.craft();
        sfx.playUpgrade();
        onSave?.();
        renderUpgradesModal(engine, 'craft', onToast, onSave);
      });
      grid.appendChild(card);
    }
    return;
  }

  // Pestaña 1: YUNQUE DE MEJORA INTERACTIVO ([OBJETO] + [GEMA]) PARA LAS 11 PIEZAS Y MOCHILA
  // Validar objetivo seleccionado
  if (forgeState.targetKind === 'bag') {
    const bagEntry = p.backpack[forgeState.bagIndex];
    if (!bagEntry || ITEMS[bagEntry.id]?.type !== 'equipment') {
      forgeState.targetKind = 'slot';
      forgeState.slotId = 'arma';
    }
  }

  // Resolver datos del objeto colocado en la Ranura Principal
  let targetSlotId = 'arma';
  let targetItemId = null;
  let targetName = '';
  let targetIconKey = 'arma';
  let targetEmpty = false;
  let targetUpgRef = null;
  let minBaseQuality = 0;

  if (forgeState.targetKind === 'bag') {
    const bagEntry = p.backpack[forgeState.bagIndex];
    const it = ITEMS[bagEntry.id];
    targetSlotId = it.slot || 'pechera';
    targetItemId = it.id;
    targetName = `${it.name} (Mochila)`;
    targetIconKey = it.id;
    minBaseQuality = it.quality || 0;
    if (!p.itemUpgrades[it.id]) {
      p.itemUpgrades[it.id] = normalizeGearPiece(null, minBaseQuality);
    }
    targetUpgRef = p.itemUpgrades[it.id];
  } else {
    targetSlotId = forgeState.slotId || 'arma';
    const slotMeta = WEARABLE_SLOTS.find((s) => s.id === targetSlotId) || WEARABLE_SLOTS[0];
    const eqVal = p.gearSlots?.[targetSlotId] ?? (targetSlotId === 'arma' || targetSlotId === 'pechera' ? 'base' : null);
    if (!eqVal) {
      targetEmpty = true;
      targetName = `${slotMeta.label} (Sin equipar)`;
      targetIconKey = slotMeta.id;
    } else if (eqVal === 'base') {
      targetItemId = 'base';
      targetName = targetSlotId === 'arma' ? cls.weapon : cls.armor;
      targetIconKey = targetSlotId;
    } else if (ITEMS[eqVal]) {
      targetItemId = eqVal;
      targetName = ITEMS[eqVal].name;
      targetIconKey = eqVal;
      minBaseQuality = ITEMS[eqVal].quality || 0;
    }
    if (!p.gearUpgrades[targetSlotId]) {
      p.gearUpgrades[targetSlotId] = normalizeGearPiece(null, minBaseQuality);
    }
    targetUpgRef = p.gearUpgrades[targetSlotId];
  }

  const gemChoices = [
    { id: 'gema_esmeralda', short: 'Esmeralda', roleLabel: '+1..+12' },
    { id: 'gema_rubi', short: 'Rubí', roleLabel: 'Nivel' },
    { id: 'gema_zafiro', short: 'Zafiro', roleLabel: 'Calidad' },
    { id: 'gema_fuego', short: 'Ígnea', roleLabel: 'Fuego' },
    { id: 'gema_hielo', short: 'Glacial', roleLabel: 'Hielo' },
    { id: 'gema_naturaleza', short: 'Silvestre', roleLabel: 'Vida' }
  ];
  if (!ITEMS[forgeState.gemId]) forgeState.gemId = 'gema_esmeralda';
  const activeGem = ITEMS[forgeState.gemId];
  const ownedActiveGem = engine.getItemQty(forgeState.gemId);

  // Calcular Antes -> Después según el Objeto + Gema colocados
  const curStats = !targetEmpty ? computeSlotBonuses(targetSlotId, targetItemId, targetUpgRef) : null;
  let nextUpgPreview = curStats ? { ...normalizeGearPiece(targetUpgRef, minBaseQuality) } : null;
  let reqGold = 0;
  let reqGemQty = 1;
  let successChance = 1.0;
  let actionLabel = 'Forjar Mejora';
  let statusNote = '';
  let canExecute = false;

  if (targetEmpty) {
    statusNote = 'Esta ranura aún no tiene una pieza equipada. Equipa un objeto desde tu Mochila o cómpralo en Mercado Real → Armería Base.';
  } else if (activeGem.forgeRole === 'tier') {
    const tc = getTierUpgradeCost(nextUpgPreview);
    if (tc) {
      nextUpgPreview.tier = tc.nextTier;
      reqGold = tc.gold;
      reqGemQty = tc.gemQty;
      actionLabel = `Subir a Nv.${tc.nextTier}`;
      canExecute = p.gold >= reqGold && ownedActiveGem >= reqGemQty;
    } else {
      statusNote = 'Esta pieza ya alcanzó el Nivel Máximo de Forja (Nv. 90).';
    }
  } else if (activeGem.forgeRole === 'plus') {
    const pc = getPlusUpgradeCost(nextUpgPreview);
    if (pc) {
      nextUpgPreview.plus = pc.nextPlus;
      reqGold = pc.gold;
      reqGemQty = pc.gemQty;
      successChance = getPlusSuccessChance(pc.nextPlus);
      actionLabel = `Reforzar a +${pc.nextPlus}`;
      canExecute = p.gold >= reqGold && ownedActiveGem >= reqGemQty;
    } else {
      statusNote = '¡Esta pieza ya posee el Brillo Supremo (+12)!';
    }
  } else if (activeGem.forgeRole === 'quality') {
    const qc = getQualityUpgradeCost(nextUpgPreview, minBaseQuality);
    if (qc) {
      nextUpgPreview.quality = qc.nextQuality;
      reqGold = qc.gold;
      reqGemQty = qc.gemQty;
      actionLabel = `Evolucionar a ${QUALITIES[qc.nextQuality]?.name}`;
      canExecute = p.gold >= reqGold && ownedActiveGem >= reqGemQty;
    } else {
      statusNote = '¡Esta pieza ya es de Calidad Legendaria!';
    }
  } else if (activeGem.forgeRole === 'enchant') {
    const enchKey = activeGem.enchantId || 'fire';
    const enchDef = ENCHANTMENTS[enchKey];
    if (nextUpgPreview.enchant === enchKey) {
      statusNote = `Esta pieza ya está imbuida con ${enchDef.name}.`;
    } else {
      nextUpgPreview.enchant = enchKey;
      reqGold = 140;
      reqGemQty = 1;
      actionLabel = `Imbuir ${enchDef.name}`;
      canExecute = p.gold >= reqGold && ownedActiveGem >= reqGemQty;
    }
  }

  const nextStats = !targetEmpty && nextUpgPreview
    ? computeSlotBonuses(targetSlotId, targetItemId, nextUpgPreview)
    : null;

  // Renderizar bandeja izquierda (11 ranuras vestibles + equipo en mochila)
  const equippedTrayHtml = WEARABLE_SLOTS.map((slotDef) => {
    const eqVal = p.gearSlots?.[slotDef.id] ?? (slotDef.id === 'arma' || slotDef.id === 'pechera' ? 'base' : null);
    const hasPiece = Boolean(eqVal);
    const info = hasPiece ? computeSlotBonuses(slotDef.id, eqVal, p.gearUpgrades?.[slotDef.id]) : null;
    const isSel = forgeState.targetKind === 'slot' && forgeState.slotId === slotDef.id;
    const qClass = info ? getQualityCssClass(info.quality) : '';
    const iconKey = eqVal && eqVal !== 'base' ? eqVal : slotDef.id;
    return `
      <button type="button" class="forge-tray-slot ${qClass} ${isSel ? 'selected' : ''}" draggable="${hasPiece}" data-forge-pick-slot="${slotDef.id}" title="${slotDef.label}" style="${hasPiece ? '' : 'opacity:0.42'}">
        ${pixelIcon(iconKey, 22)}
        ${info && info.plus > 0 ? `<span class="slot-plus-tag">+${info.plus}</span>` : ''}
        <span class="forge-tray-lbl">${slotDef.label}</span>
      </button>
    `;
  }).join('');

  const bagEquipItems = p.backpack
    .map((entry, idx) => ({ entry, idx, it: ITEMS[entry.id] }))
    .filter((x) => x.it && x.it.type === 'equipment');

  const bagTrayHtml = bagEquipItems.length
    ? bagEquipItems
        .map(({ idx, it }) => {
          const bUpg = p.itemUpgrades?.[it.id];
          const bQual = Math.max(it.quality || 0, bUpg?.quality || 0);
          const isSel = forgeState.targetKind === 'bag' && forgeState.bagIndex === idx;
          return `
            <button type="button" class="forge-tray-slot ${getQualityCssClass(bQual)} ${isSel ? 'selected' : ''}" draggable="true" data-forge-pick-bag="${idx}" title="${it.name} (En mochila)">
              ${pixelIcon(it.id, 22)}
              ${bUpg?.plus > 0 ? `<span class="slot-plus-tag">+${bUpg.plus}</span>` : ''}
              <span class="forge-tray-lbl">Mochila</span>
            </button>
          `;
        })
        .join('')
    : '';

  const gemPickerHtml = gemChoices
    .map((g) => {
      const qty = engine.getItemQty(g.id);
      const isAct = forgeState.gemId === g.id;
      return `
        <button type="button" class="forge-gem-btn ${isAct ? 'active' : ''}" draggable="true" data-forge-pick-gem="${g.id}" title="${ITEMS[g.id]?.desc || ''}">
          ${pixelIcon(g.id, 20)}
          <strong>${g.short} (${qty})</strong>
          <span>${g.roleLabel}</span>
        </button>
      `;
    })
    .join('');

  const diffRows = [];
  if (curStats && nextStats) {
    const pushDiff = (label, k, suffix = '') => {
      const a = curStats[k] || 0;
      const b = nextStats[k] || 0;
      if (a === 0 && b === 0) return;
      const delta = b - a;
      diffRows.push(`
        <div class="forge-diff-row">
          <span style="color:#cbd5e1">${label}</span>
          <span>
            <strong>${a}${suffix}</strong>
            ${delta !== 0 ? `<span class="forge-diff-arrow"> → ${b}${suffix} (+${delta}${suffix})</span>` : ''}
          </span>
        </div>
      `);
    };
    pushDiff('Nivel Forja', 'tier');
    pushDiff('Refuerzo', 'plus');
    pushDiff('Ataque', 'atk');
    pushDiff('Defensa', 'def');
    pushDiff('Vida Máx.', 'hp');
    pushDiff('Energía PM', 'mp');
    pushDiff('Crítico', 'crit', '%');
    pushDiff('Velocidad', 'speed');
    if (curStats.quality !== nextStats.quality) {
      diffRows.push(`
        <div class="forge-diff-row">
          <span style="color:#cbd5e1">Calidad</span>
          <span class="forge-diff-arrow">${QUALITIES[curStats.quality]?.name} → ${QUALITIES[nextStats.quality]?.name}</span>
        </div>
      `);
    }
    if (curStats.enchant !== nextStats.enchant && nextStats.enchant) {
      diffRows.push(`
        <div class="forge-diff-row">
          <span style="color:#cbd5e1">Elemento</span>
          <span class="forge-diff-arrow">${ENCHANTMENTS[nextStats.enchant]?.name}</span>
        </div>
      `);
    }
  }

  const curQualObj = curStats ? (QUALITIES[curStats.quality] || QUALITIES[0]) : QUALITIES[0];

  container.innerHTML = `
    <div class="forge-anvil-workspace">
      <!-- 1. Bandeja Izquierda: Las 11 Ranuras + Mochila -->
      <div class="forge-gear-tray">
        <strong class="gold-title">1. Elige o Arrastra Equipo</strong>
        <small style="color:#94a3b8;font-size:0.69rem">Haz clic o arrastra cualquiera de tus 11 ranuras o piezas en mochila al Yunque.</small>
        <div class="forge-tray-grid">
          ${equippedTrayHtml}
          ${bagTrayHtml}
        </div>
      </div>

      <!-- 2. Cámara Central del Yunque: [Ranura Objeto] + [Ranura Gema] -->
      <div class="forge-altar-chamber">
        <div style="text-align:center">
          <strong class="gold-title" style="font-size:0.95rem">2. Altar de Fusión Rúnica</strong>
          <div style="font-size:0.72rem;color:#cbd5e1;margin-top:2px">Coloca el <strong>Objeto</strong> y la <strong>Gema</strong> para potenciarlo</div>
        </div>

        <div class="forge-pedestal-row">
          <div id="forge-socket-item" class="forge-drop-socket ${!targetEmpty ? `filled ${getQualityCssClass(curStats?.quality || 0)}` : ''}" title="Arrastra aquí una pieza de equipo">
            ${pixelIcon(targetIconKey, 34)}
            ${curStats && curStats.plus > 0 ? `<span class="slot-plus-tag">+${curStats.plus}</span>` : ''}
            <span class="forge-socket-caption">${!targetEmpty ? 'OBJETO LISTO' : 'VACÍO'}</span>
          </div>

          <span class="forge-energy-plus">+</span>

          <div id="forge-socket-gem" class="forge-drop-socket filled" style="border-color:${activeGem.gemColor || '#fbbf24'}" title="Arrastra o elige una Gema abajo">
            ${pixelIcon(activeGem.id, 32)}
            <span class="slot-plus-tag" style="color:${ownedActiveGem > 0 ? '#4ADE80' : '#F87171'}">x${ownedActiveGem}</span>
            <span class="forge-socket-caption">${activeGem.name.split(' ')[0].toUpperCase()}</span>
          </div>
        </div>

        <div style="width:100%">
          <div style="font-size:0.7rem;color:#94a3b8;margin-bottom:5px;text-align:center">Selecciona o arrastra la Gema catalizadora:</div>
          <div class="forge-gem-picker" style="grid-template-columns:repeat(3, minmax(0, 1fr))">
            ${gemPickerHtml}
          </div>
        </div>
      </div>

      <!-- 3. Panel Derecho: Previsualización Antes -> Después y Forjar -->
      <div class="forge-preview-panel">
        <strong class="gold-title">3. Resultado de Forja</strong>
        <div style="padding:6px 8px;border-radius:6px;background:rgba(6,10,18,0.58);border:1px solid ${curQualObj.color}55">
          <div style="font-family:var(--font-pixel);font-size:0.88rem;color:${curQualObj.color}">
            ${targetName} ${curStats && curStats.plus > 0 ? `+${curStats.plus}` : ''}
          </div>
          <div style="font-size:0.7rem;color:#94a3b8">
            ${curStats ? `Nv.${curStats.tier} · Calidad ${curQualObj.name}` : 'Ranura sin pieza equipada'}
          </div>
        </div>

        ${
          statusNote
            ? `<div class="forge-stat-diff-box" style="color:#cbd5e1;font-size:0.75rem;line-height:1.4">${statusNote}</div>`
            : `
              <div class="forge-stat-diff-box">
                ${diffRows.join('') || '<span style="color:#94a3b8;font-size:0.74rem">Selecciona gema compatible.</span>'}
              </div>
              <div class="forge-stat-diff-box" style="gap:4px">
                <div class="forge-diff-row">
                  <span style="color:#94a3b8">Gema requerida</span>
                  <strong style="color:${ownedActiveGem >= reqGemQty ? '#4ADE80' : '#F87171'}">${reqGemQty}x ${activeGem.name} (Tienes ${ownedActiveGem})</strong>
                </div>
                <div class="forge-diff-row">
                  <span style="color:#94a3b8">Costo de Forja</span>
                  <strong style="color:${p.gold >= reqGold ? '#FDE047' : '#F87171'}">${reqGold} Oro</strong>
                </div>
                <div class="forge-diff-row">
                  <span style="color:#94a3b8">Probabilidad</span>
                  <strong style="color:${successChance >= 1 ? '#4ADE80' : '#FBBF24'}">${Math.round(successChance * 100)}% ${successChance < 1 ? '(Sin rotura)' : 'Seguro'}</strong>
                </div>
              </div>
            `
        }

        <button type="button" id="btn-execute-forge" class="btn btn-gold" style="margin-top:auto;width:100%;padding:9px 12px" ${canExecute ? '' : 'disabled'}>
          ${pixelIcon('anvil', 16)} ${actionLabel}
        </button>
      </div>
    </div>
  `;

  // Eventos de selección por clic y Drag & Drop hacia las 2 ranuras del Yunque
  container.querySelectorAll('[data-forge-pick-slot]').forEach((btn) => {
    const sId = btn.dataset.forgePickSlot;
    btn.addEventListener('click', () => {
      forgeState.targetKind = 'slot';
      forgeState.slotId = sId;
      forgeState.bagIndex = -1;
      renderUpgradesModal(engine, 'anvil', onToast, onSave);
    });
    btn.addEventListener('dragstart', (ev) => {
      ev.dataTransfer?.setData('text/plain', JSON.stringify({ kind: 'slot', slotId: sId }));
    });
  });

  container.querySelectorAll('[data-forge-pick-bag]').forEach((btn) => {
    const bIdx = Number(btn.dataset.forgePickBag);
    btn.addEventListener('click', () => {
      forgeState.targetKind = 'bag';
      forgeState.bagIndex = bIdx;
      renderUpgradesModal(engine, 'anvil', onToast, onSave);
    });
    btn.addEventListener('dragstart', (ev) => {
      ev.dataTransfer?.setData('text/plain', JSON.stringify({ kind: 'bag', bagIndex: bIdx }));
    });
  });

  container.querySelectorAll('[data-forge-pick-gem]').forEach((btn) => {
    const gId = btn.dataset.forgePickGem;
    btn.addEventListener('click', () => {
      forgeState.gemId = gId;
      renderUpgradesModal(engine, 'anvil', onToast, onSave);
    });
    btn.addEventListener('dragstart', (ev) => {
      ev.dataTransfer?.setData('text/plain', JSON.stringify({ kind: 'gem', gemId: gId }));
    });
  });

  const itemSocket = document.getElementById('forge-socket-item');
  const gemSocket = document.getElementById('forge-socket-gem');

  const wireSocketDrop = (socketEl, acceptRole) => {
    if (!socketEl) return;
    socketEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      socketEl.classList.add('drag-over');
    });
    socketEl.addEventListener('dragleave', () => socketEl.classList.remove('drag-over'));
    socketEl.addEventListener('drop', (e) => {
      e.preventDefault();
      socketEl.classList.remove('drag-over');
      // 1. Si viene desde la Mochila Flotante abierta
      if (window.__valoriaBagDrag) {
        const { bagIndex, itemId } = window.__valoriaBagDrag;
        window.__valoriaBagDragHandled = true;
        setForgeFromBackpackItem(bagIndex, itemId);
        renderUpgradesModal(engine, 'anvil', onToast, onSave);
        return;
      }
      // 2. Si viene desde la bandeja interna del Yunque
      try {
        const payload = JSON.parse(e.dataTransfer?.getData('text/plain') || '{}');
        if (payload.kind === 'slot' && acceptRole === 'item') {
          forgeState.targetKind = 'slot';
          forgeState.slotId = payload.slotId;
        } else if (payload.kind === 'bag' && acceptRole === 'item') {
          forgeState.targetKind = 'bag';
          forgeState.bagIndex = payload.bagIndex;
        } else if (payload.kind === 'gem') {
          forgeState.gemId = payload.gemId;
        }
        renderUpgradesModal(engine, 'anvil', onToast, onSave);
      } catch (_) {}
    });
  };

  wireSocketDrop(itemSocket, 'item');
  wireSocketDrop(gemSocket, 'gem');

  document.getElementById('btn-execute-forge')?.addEventListener('click', () => {
    if (!canExecute || !targetUpgRef || !nextUpgPreview) return;
    if (p.gold < reqGold || !engine.consumeItem(forgeState.gemId, reqGemQty)) return;
    p.gold -= reqGold;

    const roll = Math.random();
    if (roll <= successChance) {
      targetUpgRef.tier = nextUpgPreview.tier;
      targetUpgRef.plus = nextUpgPreview.plus;
      targetUpgRef.quality = nextUpgPreview.quality;
      targetUpgRef.enchant = nextUpgPreview.enchant;
      engine.recalcDerivedStats(true);
      sfx.playUpgrade();
      engine.checkAchievements();
      onToast?.(`¡Forja exitosa! ${targetName} mejorado con ${activeGem.name}.`, 'success');
    } else {
      sfx.playHit?.(p.gender);
      onToast?.(`La energía rúnica se disipó al intentar +${nextUpgPreview.plus}, pero tu ${targetName} sigue intacto.`, 'error');
    }

    onSave?.();
    renderUpgradesModal(engine, 'anvil', onToast, onSave);
    if (!document.getElementById('modal-backpack')?.classList.contains('hidden')) {
      renderBackpackModal(engine, { onToast, onSave });
    }
    if (!document.getElementById('modal-character')?.classList.contains('hidden')) {
      const activeCharTab = document.querySelector('[data-char-tab].active')?.dataset.charTab || 'equipo';
      renderCharacterModal(engine, activeCharTab, { onToast, onSave, onOpenUpgrades: () => {}, onOpenPets: () => {} });
    }
  });
}

export function renderShopModal(engine, shopTab, onToast, onSave, onOpenPets) {
  hideItemHoverTooltip();
  const container = document.getElementById('shop-content');
  if (!container || !engine?.player) return;
  const p = engine.player;
  document.getElementById('shop-gold').textContent = `${p.gold} Oro`;
  container.innerHTML = '';

  const qtyGroup = document.getElementById('shop-qty-group');
  if (qtyGroup) {
    qtyGroup.style.display = (shopTab === 'consumables' || shopTab === 'specials') ? 'inline-flex' : 'none';
    qtyGroup.querySelectorAll('[data-shop-qty]').forEach((qb) => {
      const val = Number(qb.dataset.shopQty || 1);
      qb.classList.toggle('active', val === selectedShopQty);
      qb.onclick = () => {
        selectedShopQty = val;
        renderShopModal(engine, shopTab, onToast, onSave, onOpenPets);
      };
    });
  }

  const grid = document.createElement('div');
  grid.className = 'shop-cards-grid';
  container.appendChild(grid);

  // Pestaña Vender Mochila
  if (shopTab === 'sell') {
    const sellables = p.backpack
      .map((slot, idx) => ({ slot, idx, it: ITEMS[slot.id] }))
      .filter((x) => x.it && x.it.type !== 'quest_material');

    if (sellables.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:24px;text-align:center;color:#94a3b8">No tienes objetos vendibles en tu mochila en este momento.</div>`;
      return;
    }

    for (const { slot, idx, it } of sellables) {
      const unitSell = Math.max(8, Math.round((it.price || 60) * 0.55));
      const card = document.createElement('div');
      card.className = 'shop-glass-card';
      card.innerHTML = `
        <div class="shop-card-top">
          <div class="shop-card-ico">${pixelIcon(it.id, 30)}</div>
          <div>
            <div class="shop-card-title">${it.name} <span style="color:#fde047">x${slot.qty}</span></div>
            <div class="shop-card-sub">${it.desc}</div>
          </div>
        </div>
        <div class="shop-card-foot">
          <span class="shop-price-pill">+${unitSell} Oro c/u</span>
          <div style="display:flex;gap:4px">
            <button type="button" class="btn btn-secondary btn-xs" data-sell-one>Vender 1</button>
            ${slot.qty > 1 ? `<button type="button" class="btn btn-gold btn-xs" data-sell-all>Todo (+${unitSell * slot.qty})</button>` : ''}
          </div>
        </div>
      `;
      card.querySelector('[data-sell-one]')?.addEventListener('click', () => {
        p.backpack[idx].qty -= 1;
        if (p.backpack[idx].qty <= 0) p.backpack.splice(idx, 1);
        p.gold += unitSell;
        sfx.playCoin();
        onToast?.(`Vendiste 1x ${it.name} por +${unitSell} Oro.`, 'success');
        onSave?.();
        renderShopModal(engine, shopTab, onToast, onSave, onOpenPets);
      });
      card.querySelector('[data-sell-all]')?.addEventListener('click', () => {
        const gain = unitSell * slot.qty;
        p.backpack.splice(idx, 1);
        p.gold += gain;
        sfx.playCoin();
        onToast?.(`Vendiste ${slot.qty}x ${it.name} por +${gain} Oro.`, 'success');
        onSave?.();
        renderShopModal(engine, shopTab, onToast, onSave, onOpenPets);
      });
      grid.appendChild(card);
    }
    return;
  }

  // Pestaña Compañeros (Mascotas + Monturas)
  if (shopTab === 'pets') {
    for (const pet of Object.values(PETS)) {
      const owned = p.ownedPets.includes(pet.id);
      const equipped = p.activePet === pet.id;
      const prog = p.petProgress?.[pet.id] || { level: 1 };
      const card = document.createElement('div');
      card.className = 'shop-glass-card';
      card.innerHTML = `
        <div class="shop-card-top">
          <div class="shop-card-ico" style="border-color:${equipped ? '#fde047' : 'rgba(214,172,84,0.45)'}">${pixelIcon(pet.id, 32)}</div>
          <div>
            <div class="shop-card-title">${pet.name} ${owned ? `<small style="color:#38bdf8">Nv.${prog.level}</small>` : ''}</div>
            <div class="shop-card-sub">${pet.desc}</div>
          </div>
        </div>
        <div class="shop-card-foot">
          <span class="shop-price-pill">${owned ? 'Mascota Adquirida' : `${pet.price} Oro`}</span>
          <button type="button" class="btn ${!owned || equipped ? 'btn-gold' : 'btn-secondary'} btn-xs" ${(!owned && p.gold < pet.price) || equipped ? 'disabled' : ''}>
            ${!owned ? 'Adoptar' : equipped ? 'Activa' : 'Equipar'}
          </button>
        </div>
      `;
      card.querySelector('button')?.addEventListener('click', () => {
        if (!owned) {
          if (p.gold < pet.price) return;
          p.gold -= pet.price;
          p.ownedPets.push(pet.id);
          sfx.playBuy();
          onToast?.(`¡Adoptaste y equipaste a ${pet.name}!`, 'success');
          engine.checkAchievements();
        } else {
          sfx.playCoin();
          onToast?.(`${pet.name} equipada.`, 'info');
        }
        p.activePet = pet.id;
        p.gearSlots.mascota = pet.id;
        engine.recalcDerivedStats(true);
        onSave?.();
        renderShopModal(engine, shopTab, onToast, onSave, onOpenPets);
      });
      grid.appendChild(card);
    }

    for (const mnt of Object.values(MOUNTS)) {
      if (mnt.price <= 0) continue;
      const ownedM = (p.ownedMounts || ['corcel_guerra']).includes(mnt.id);
      const activeM = p.activeMount === mnt.id;
      const card = document.createElement('div');
      card.className = 'shop-glass-card';
      card.innerHTML = `
        <div class="shop-card-top">
          <div class="shop-card-ico" style="border-color:${mnt.auraColor || '#fde047'}">${pixelIcon(mnt.id, 32)}</div>
          <div>
            <div class="shop-card-title">${mnt.name}</div>
            <div class="shop-card-sub">${mnt.speedPctText} · ${mnt.desc}</div>
          </div>
        </div>
        <div class="shop-card-foot">
          <span class="shop-price-pill">${ownedM ? 'Montura en Establo' : `${mnt.price} Oro`}</span>
          <button type="button" class="btn ${!ownedM || activeM ? 'btn-gold' : 'btn-secondary'} btn-xs" ${(!ownedM && p.gold < mnt.price) || activeM ? 'disabled' : ''}>
            ${!ownedM ? 'Comprar' : activeM ? 'Equipada' : 'Seleccionar'}
          </button>
        </div>
      `;
      card.querySelector('button')?.addEventListener('click', () => {
        if (!p.ownedMounts) p.ownedMounts = ['corcel_guerra'];
        if (!ownedM) {
          if (p.gold < mnt.price) return;
          p.gold -= mnt.price;
          p.ownedMounts.push(mnt.id);
          sfx.playBuy();
          onToast?.(`¡Nueva montura desbloqueada: ${mnt.name}!`, 'success');
        } else {
          sfx.playCoin();
          onToast?.(`${mnt.name} preparada para cabalgar (Tecla Z).`, 'info');
        }
        p.activeMount = mnt.id;
        engine.recalcDerivedStats(true);
        onSave?.();
        renderShopModal(engine, shopTab, onToast, onSave, onOpenPets);
      });
      grid.appendChild(card);
    }
    return;
  }

  // Pestañas de objetos: Consumibles, Gemas y Forja, Armería Base
  const priceMult = getDynamicPriceMultiplier(p.faction);
  const disguiseId = p.faction === 'alba' ? 'disfraz_hierro' : 'disfraz_alba';
  const listIds =
    shopTab === 'consumables'
      ? ['pocion_vida', 'pocion_grande', 'pocion_mana', 'pocion_velocidad', 'elixir_forja']
      : shopTab === 'specials'
      ? ['gema_esmeralda', 'gema_rubi', 'gema_zafiro', 'gema_fuego', 'gema_hielo', 'gema_naturaleza', 'pergamino_aldea']
      : [
          'casco_acero',
          'guanteletes_acero',
          'guantes_cuero',
          'pierneras_forja',
          'botas_explorador',
          'capa_viajero',
          'collar_runico',
          'anillo_valor',
          'anillo_sabiduria',
          disguiseId
        ];

  const buyMult = (shopTab === 'consumables' || shopTab === 'specials') ? selectedShopQty : 1;

  for (const id of listIds) {
    const item = ITEMS[id];
    if (!item) continue;
    const unitPrice = Math.max(5, Math.round((item.price || 50) * priceMult));
    const totalPrice = unitPrice * buyMult;
    const inBag = p.backpack.find((s) => s.id === id)?.qty || 0;
    const isEquipped = item.type === 'equipment' && Object.values(p.gearSlots || {}).includes(id);

    const card = document.createElement('div');
    card.className = 'shop-glass-card';
    card.innerHTML = `
      <div class="shop-card-top">
        <div class="shop-card-ico ${item.type === 'equipment' ? getQualityCssClass(item.quality || 1) : ''}">
          ${pixelIcon(item.id, 30)}
        </div>
        <div style="min-width:0">
          <div class="shop-card-title">
            ${item.name}
            ${inBag > 0 ? `<small style="color:#fde047">x${inBag}</small>` : isEquipped ? `<small style="color:#4ade80">Equipado</small>` : ''}
          </div>
          <div class="shop-card-sub">${item.desc}</div>
        </div>
      </div>
      <div class="shop-card-foot">
        <span class="shop-price-pill">${totalPrice} Oro ${buyMult > 1 ? `<small style="color:#94a3b8">(x${buyMult})</small>` : ''}</span>
        <button type="button" class="btn btn-gold btn-xs" ${p.gold < totalPrice ? 'disabled' : ''}>
          Comprar ${buyMult > 1 ? `x${buyMult}` : ''}
        </button>
      </div>
    `;

    const tData = buildItemTooltipDataForPlayer(p, item, buyMult);
    card.addEventListener('mouseenter', (ev) => showItemHoverTooltip(ev, tData));
    card.addEventListener('mousemove', (ev) => positionItemHoverTooltip(ev));
    card.addEventListener('mouseleave', () => hideItemHoverTooltip());

    card.querySelector('button')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (p.gold < totalPrice) return;
      hideItemHoverTooltip();

      // Si es equipo y la ranura está vacía, ofrecer auto-equipado limpio
      if (item.type === 'equipment' && buyMult === 1) {
        const slotCandidate = item.isRing
          ? (!p.gearSlots.anillo1 ? 'anillo1' : !p.gearSlots.anillo2 ? 'anillo2' : null)
          : (!p.gearSlots[item.slot] ? item.slot : null);

        if (slotCandidate) {
          p.gold -= totalPrice;
          p.gearSlots[slotCandidate] = item.id;
          if (!p.gearUpgrades[slotCandidate]) {
            p.gearUpgrades[slotCandidate] = normalizeGearPiece(null, item.quality || 1);
          } else {
            p.gearUpgrades[slotCandidate].quality = Math.max(p.gearUpgrades[slotCandidate].quality || 0, item.quality || 1);
          }
          engine.recalcDerivedStats(true);
          sfx.playBuy();
          onToast?.(`¡Compraste y equipaste ${item.name}!`, 'success');
          onSave?.();
          renderShopModal(engine, shopTab, onToast, onSave, onOpenPets);
          return;
        }
      }

      if (engine.addItemToBackpack(id, buyMult)) {
        p.gold -= totalPrice;
        sfx.playBuy();
        onToast?.(`Compraste ${buyMult}x ${item.name} por ${totalPrice} Oro.`, 'success');
        onSave?.();
        renderShopModal(engine, shopTab, onToast, onSave, onOpenPets);
      }
    });
    grid.appendChild(card);
  }
}

export function renderAchievementsModal(saveData) {
  const list = document.getElementById('achievements-list');
  list.innerHTML = '';
  const unlockedSet = new Set(saveData?.unlockedAchievements || []);
  for (const ach of ACHIEVEMENTS) {
    const isDone = saveData ? unlockedSet.has(ach.id) || ach.check(saveData) : false;
    const prog = saveData ? ach.progress(saveData) : '0';
    const card = document.createElement('div');
    card.className = `achievement-card ${isDone ? 'unlocked' : ''}`;
    card.innerHTML = `<span class="ach-icon">${pixelIcon(ach.icon, 24)}</span><div class="ach-info"><strong>${ach.title}</strong><small>${ach.desc}</small></div><span class="ach-status">${isDone ? '✓ Logrado' : prog}</span>`;
    list.appendChild(card);
  }
}

let bannerTimer = null;
export function showZoneBanner(title, subtitle) {
  const el = document.getElementById('zone-banner');
  if (!el) return;
  document.getElementById('zone-banner-title').textContent = title;
  document.getElementById('zone-banner-sub').textContent = subtitle || '';
  el.classList.remove('hidden');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

export function buildNpcDialog(npc, engine, { onClose, onOpenUpgrades, onSave }) {
  const q = engine.player.quest;
  const isFem = engine.player.gender === 'female';
  document.getElementById('dialog-npc-name').textContent = npc.name;
  const bodyEl = document.getElementById('dialog-text');
  const actionsEl = document.getElementById('dialog-actions');
  actionsEl.innerHTML = '';

  const setDialogWithPortrait = (msgText) => {
    bodyEl.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px">
        <canvas id="dialog-npc-portrait" width="68" height="68" style="flex-shrink:0;background:#10141d;border:2px solid #f2b63d;outline:1px solid #0a0d12;image-rendering:pixelated"></canvas>
        <div id="dialog-msg-span" style="flex:1;line-height:1.45;white-space:pre-line"></div>
      </div>
    `;
    const span = document.getElementById('dialog-msg-span');
    if (span) span.textContent = msgText;
    const cv = document.getElementById('dialog-npc-portrait');
    const npcImg = getNpcAsset(npc.kind);
    if (cv && npcImg) {
      const pctx = cv.getContext('2d');
      pctx.imageSmoothingEnabled = false;
      pctx.fillStyle = '#151c28';
      pctx.fillRect(0, 0, 68, 68);
      const totalW = npcImg.width || 64;
      const totalH = npcImg.height || 64;
      const isSheet = totalW >= totalH * 2.2;
      const iw = isSheet ? Math.floor(totalW / 4) : totalW;
      const ih = totalH;
      const r = Math.min(60 / iw, 60 / ih);
      const dw = Math.round(iw * r);
      const dh = Math.round(ih * r);
      pctx.drawImage(npcImg, 0, 0, iw, ih, Math.round((68 - dw) / 2), Math.round((68 - dh) / 2), dw, dh);
    }
  };

  if (npc.kind === 'tabernero') {
    if (q.currentId === 1) {
      setDialogWithPortrait(
        isFem
          ? '¡Bienvenida a Valoria, aventurera! Toma estas pociones de PV y PM y ve a hablar con el Herrero.'
          : '¡Bienvenido a Valoria, aventurero! Toma estas pociones de PV y PM y ve a hablar con el Herrero.'
      );
      const btn = document.createElement('button');
      btn.className = 'btn btn-gold';
      btn.textContent = 'Aceptar Pociones y Misión 2';
      btn.addEventListener('click', () => { engine.completeQuest(1); onSave(); onClose(); });
      actionsEl.appendChild(btn);
    } else if (q.currentId === 5 && q.malakorDefeated && !q.completedAll) {
      setDialogWithPortrait('¡Derrotaste a Malakor! Reclama tu recompensa y prepárate para el Desierto de Ceniza (Nv. 30).');
      const btn = document.createElement('button');
      btn.className = 'btn btn-gold';
      btn.textContent = 'Reclamar Recompensa';
      btn.addEventListener('click', () => { engine.completeQuest(5); onSave(); onClose(); });
      actionsEl.appendChild(btn);
    } else {
      const cur = QUESTS.find((x) => x.id === q.currentId);
      setDialogWithPortrait(
        q.completedAll
          ? (isFem ? '¡Salud, Salvadora! Desafía a Ignis, Boreas y Vaelor para conquistar sus equipos exclusivos.' : '¡Salud, Salvador! Desafía a Ignis, Boreas y Vaelor para conquistar sus equipos exclusivos.')
          : `Misión actual: ${cur?.title}\n${cur?.objective}`
      );
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary';
      btn.textContent = 'Cerrar';
      btn.addEventListener('click', onClose);
      actionsEl.appendChild(btn);
    }
    return;
  }

  if (npc.kind === 'herrero') {
    if (q.currentId === 2 && !q.talkedBlacksmith) {
      q.talkedBlacksmith = true;
      engine.updateNpcMarkers();
      onSave();
      setDialogWithPortrait(
        isFem
          ? '¡Bienvenida a la forja! Prueba tus golpes en los Muñecos de Entrenamiento (3 veces) y usa Gemas + Oro en Mejoras.'
          : '¡Bienvenido a la forja! Prueba tus golpes en los Muñecos de Entrenamiento (3 veces) y usa Gemas + Oro en Mejoras.'
      );
    } else {
      setDialogWithPortrait(isFem ? '¿Lista para potenciar tu equipo con Gemas y Oro?' : '¿Listo para potenciar tu equipo con Gemas y Oro?');
    }
    const forgeBtn = document.createElement('button');
    forgeBtn.className = 'btn btn-gold';
    forgeBtn.textContent = 'Abrir Mejoras';
    forgeBtn.addEventListener('click', () => { onClose(); onOpenUpgrades(); });
    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn btn-secondary';
    closeBtn.textContent = 'Salir';
    closeBtn.addEventListener('click', onClose);
    actionsEl.appendChild(forgeBtn);
    actionsEl.appendChild(closeBtn);
    return;
  }

  // Diálogo interactivo con Gemini Flash + IA Local para los 4 héroes IA, guardias del portal y mercader
  const player = engine.player;
  const mem = getCharacterMemory(npc.aiId || npc.id);
  const aiState = getAiState();
  const factionKey = npc.faction || player.faction || 'alba';
  const factionName = factionKey === 'alba' ? 'Guardia del Alba' : 'Clanes de Hierro';
  const rep = aiState.factionReputation?.[factionKey] ?? 15;
  const priceMult = getDynamicPriceMultiplier(factionKey, npc.aiId || npc.id);
  const def = AI_CHARACTERS_DEFS[npc.aiId || npc.id];

  setDialogWithPortrait(npc.dialog || def?.personality || 'Saludos, viajero de Valoria.');

  const aiPanel = document.createElement('div');
  aiPanel.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(15,23,42,0.88);border:1px solid rgba(245,158,11,0.35);font-size:11px;color:#e2e8f0;';
  aiPanel.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;margin-bottom:6px;">
      <span><strong>Bando:</strong> ${factionName} (Rep: ${rep})</span>
      <span><strong>Amistad:</strong> ${mem.friendship ?? 15}/100</span>
      <span><strong>Oficio:</strong> ${npc.profession || def?.profession || 'Habitante'}</span>
      <span><strong>Economía:</strong> x${priceMult.toFixed(2)}</span>
      <span style="color:${hasGeminiApiKey() ? '#4ade80' : '#fbbf24'};"><strong>IA:</strong> ${hasGeminiApiKey() ? 'Gemini Flash Activo' : 'IA Local (Configura clave en Pausa)'}</span>
    </div>
    ${npc.isAiHero ? `<div style="font-size:10px;color:#94a3b8;margin-bottom:6px;">PV: ${Math.round(npc.hp || 1800)}/${npc.maxHp || 1800} · Hambre: ${Math.round(mem.hunger || 18)}% · Energía: ${Math.round(mem.energy || 85)}% · Tarea: ${npc.goal || 'patrullar'}</div>` : ''}
    <div style="display:flex;gap:6px;">
      <input id="npc-ai-chat-input" type="text" placeholder="Escribe para conversar, regatear, pedir misión o ayuda..." style="flex:1;padding:6px 8px;border-radius:6px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font-size:12px;" />
      <button id="npc-ai-chat-send" class="btn btn-gold btn-xs" type="button">Hablar</button>
    </div>
  `;
  bodyEl.appendChild(aiPanel);

  const replyBox = document.getElementById('dialog-msg-span') || bodyEl;

  const sendChatMessage = async (msgText) => {
    const clean = (msgText || '').trim();
    if (!clean) return;
    replyBox.textContent = 'Pensando...';
    const res = await chatWithAiCharacter(npc, player, clean, {
      mapName: engine.map?.name || 'Valoria',
      weather: engine.map?.weather || 'clear'
    });
    replyBox.textContent = `"${res.reply}"`;
    npc.chatBubble = { text: res.reply, timer: 6.0 };
    if (res.becomeHostile) {
      npc.hostile = true;
      npc.emotion = 'enojo';
      engine.callFactionReinforcements(npc);
    } else if (res.joinAsCompanion) {
      npc.isCompanion = true;
      npc.emotion = 'siguiendo';
      engine.addFloatingText(npc.x, npc.y - 26, '¡Te acompaño!', '#38bdf8');
    } else if (Number(res.haggleDiscountPct) > 0) {
      engine.addFloatingText(npc.x, npc.y - 26, '¡Descuento otorgado!', '#4ade80');
    } else if (res.offerQuest) {
      npc.activeDynamicQuest = res.offerQuest;
      engine.callbacks.onToast?.(`Nueva misión de ${npc.shortName || npc.name}: ${res.offerQuest.title}`, 'info');
    }
  };

  setTimeout(() => {
    const inp = document.getElementById('npc-ai-chat-input');
    const sendBtn = document.getElementById('npc-ai-chat-send');
    if (sendBtn && inp) {
      sendBtn.addEventListener('click', () => {
        sendChatMessage(inp.value);
        inp.value = '';
      });
      inp.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          sendChatMessage(inp.value);
          inp.value = '';
        }
      });
    }
  }, 0);

  // Botón de misión dinámica / entrega
  const questBtn = document.createElement('button');
  questBtn.className = 'btn btn-gold btn-xs';
  const activeQ = npc.activeDynamicQuest || mem.activeQuest;
  questBtn.textContent = activeQ ? `Entregar: ${activeQ.title}` : 'Pedir Misión';
  questBtn.addEventListener('click', () => {
    const qObj = npc.activeDynamicQuest || mem.activeQuest;
    if (qObj) {
      const reqId = qObj.reqItem || qObj.itemId;
      const reqQty = qObj.reqQty || qObj.qty || 2;
      if (reqId && engine.getItemQty(reqId) >= reqQty) {
        engine.consumeItem(reqId, reqQty);
        player.gold += (qObj.rewardGold || 140);
        if (qObj.rewardItem) engine.addItemToBackpack(qObj.rewardItem, 1);
        npc.activeDynamicQuest = null;
        mem.activeQuest = null;
        replyBox.textContent = `"¡Excelente trabajo! Aquí tienes tus ${qObj.rewardGold || 140} de Oro."`;
        engine.addFloatingText(player.x, player.y - 26, `+${qObj.rewardGold || 140} Oro`, '#fbbf24');
        questBtn.textContent = 'Pedir Misión';
        onSave?.();
      } else if (!reqId) {
        player.gold += (qObj.rewardGold || 160);
        npc.activeDynamicQuest = null;
        mem.activeQuest = null;
        replyBox.textContent = `"¡Gracias por defender la zona! Toma ${qObj.rewardGold || 160} de Oro."`;
        questBtn.textContent = 'Pedir Misión';
        onSave?.();
      } else {
        replyBox.textContent = `"Aún te falta conseguir ${reqQty}x ${ITEMS[reqId]?.name || reqId}."`;
      }
    } else {
      sendChatMessage('¿Tienes alguna misión o necesitas madera, mineral o ayuda?');
    }
  });
  actionsEl.appendChild(questBtn);

  // Botón de regatear
  const haggleBtn = document.createElement('button');
  haggleBtn.className = 'btn btn-secondary btn-xs';
  haggleBtn.textContent = 'Regatear Precios';
  haggleBtn.addEventListener('click', () => {
    sendChatMessage('Somos aliados del bando, ¿puedes darme una rebaja y buen precio hoy?');
  });
  actionsEl.appendChild(haggleBtn);

  // Botón de acompañante
  if (npc.isAiHero) {
    const followBtn = document.createElement('button');
    followBtn.className = 'btn btn-secondary btn-xs';
    followBtn.textContent = npc.isCompanion ? 'Dejar de Seguirme' : 'Acompañarme (60 Oro / Amistad)';
    followBtn.addEventListener('click', () => {
      if (npc.isCompanion) {
        npc.isCompanion = false;
        mem.companionUntil = 0;
        npc.emotion = 'feliz';
        replyBox.textContent = '"De acuerdo, volveré a mis labores en la zona."';
        followBtn.textContent = 'Acompañarme (60 Oro / Amistad)';
      } else if ((mem.friendship || 0) >= 20 || player.gold >= 60) {
        if ((mem.friendship || 0) < 20) player.gold -= 60;
        npc.isCompanion = true;
        mem.companionUntil = Date.now() + 180000;
        npc.emotion = 'siguiendo';
        replyBox.textContent = '"¡Cuenta con mi arma! Te cubriré las espaldas en cualquier mapa."';
        followBtn.textContent = 'Dejar de Seguirme';
        onSave?.();
      } else {
        replyBox.textContent = '"Necesitas al menos 60 de Oro o mayor amistad conmigo para que te escolte."';
      }
    });
    actionsEl.appendChild(followBtn);

    // Botón para pedir reporte directo a mejoras_npc.md
    const reportBtn = document.createElement('button');
    reportBtn.className = 'btn btn-secondary btn-xs';
    reportBtn.textContent = 'Guardar Reporte en mejoras_npc.md';
    reportBtn.addEventListener('click', async () => {
      replyBox.textContent = 'Observando el mundo y guardando sugerencia en mejoras_npc.md...';
      const repText = await generateImmediateNpcReport(npc, {
        weather: engine.map?.weather,
        severeWeather: engine.weatherSevere,
        mapName: engine.map?.name
      });
      replyBox.textContent = `"${repText}" (Guardado en mejoras_npc.md)`;
    });
    actionsEl.appendChild(reportBtn);
  }

  // Si es mercader, abrir tienda o comprar disfraz
  if (npc.kind === 'mercader') {
    const shopBtn = document.createElement('button');
    shopBtn.className = 'btn btn-gold btn-xs';
    shopBtn.textContent = 'Abrir Tienda';
    shopBtn.addEventListener('click', () => {
      onClose();
      renderShopModal(engine, 'consumables', engine.callbacks.onToast, onSave, () => {});
      document.getElementById('modal-shop')?.classList.remove('hidden');
    });
    actionsEl.appendChild(shopBtn);

    const disguiseId = player.faction === 'alba' ? 'disfraz_hierro' : 'disfraz_alba';
    const disgBtn = document.createElement('button');
    disgBtn.className = 'btn btn-secondary btn-xs';
    disgBtn.textContent = `Comprar ${ITEMS[disguiseId]?.name || 'Disfraz'} (120 Oro)`;
    disgBtn.addEventListener('click', () => {
      if (player.gold < 120) {
        replyBox.textContent = '"Necesitas 120 de Oro para adquirir este disfraz de infiltración."';
        return;
      }
      if (engine.addItemToBackpack(disguiseId, 1)) {
        player.gold -= 120;
        onSave?.();
        replyBox.textContent = `"Aquí tienes tu ${ITEMS[disguiseId]?.name}. Equípalo desde la mochila (B) para cruzar el Portal de Hielo e infiltrarte en ${player.faction === 'alba' ? 'Bastión de Hierro' : 'Villa Alba'} sin ser atacado."`;
      }
    });
    actionsEl.appendChild(disgBtn);
  }

  const closeBtn = document.createElement('button');
  closeBtn.className = 'btn btn-secondary btn-xs';
  closeBtn.textContent = 'Cerrar';
  closeBtn.addEventListener('click', onClose);
  actionsEl.appendChild(closeBtn);
}
