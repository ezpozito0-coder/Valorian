/**
 * Multijugador en tiempo real — Crónicas de la Fractura
 * Sincroniza posición, apariencia, combate PvP entre bandos y burbujas de chat transparentes
 * con el servidor Node.js (/api/mp/sync). Si se juega en modo estático sin servidor, falla en silencio.
 */

const CLIENT_ID = (() => {
  try {
    let id = sessionStorage.getItem('valoria_mp_client_id');
    if (!id) {
      id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem('valoria_mp_client_id', id);
    }
    return id;
  } catch {
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
})();

const remotePlayersMap = new Map();
const pendingChatOutbox = [];
const pendingHitOutbox = [];

let lastSyncMs = 0;
let syncInFlight = false;
let lastChatSeq = 0;
let totalOnlineCount = 1;
let serverMpAvailable = true;

export function getMultiplayerClientId() {
  return CLIENT_ID;
}

export function getTotalOnlineCount() {
  return totalOnlineCount;
}

export function getRemotePlayers() {
  return Array.from(remotePlayersMap.values());
}

export function sendMultiplayerChat(text) {
  const clean = String(text || '').trim();
  if (!clean) return;
  pendingChatOutbox.push({
    text: clean.slice(0, 140),
    ts: Date.now()
  });
}

export function sendMultiplayerHit(targetClientId, dmg) {
  if (!targetClientId || !dmg) return;
  pendingHitOutbox.push({
    targetClientId,
    dmg: Math.max(1, Math.round(dmg))
  });
}

export function updateRemotePlayers(dt) {
  for (const rp of remotePlayersMap.values()) {
    // Interpolación suave hacia la última coordenada recibida del servidor
    const dx = (rp.targetX ?? rp.x) - rp.x;
    const dy = (rp.targetY ?? rp.y) - rp.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 260) {
      rp.x = rp.targetX;
      rp.y = rp.targetY;
    } else if (dist > 0.5) {
      const factor = Math.min(1, dt * 12);
      rp.x += dx * factor;
      rp.y += dy * factor;
    }
    if (rp.attackAnimTimer > 0) rp.attackAnimTimer = Math.max(0, rp.attackAnimTimer - dt * 3.1);
    if (rp.hitFlash > 0) rp.hitFlash = Math.max(0, rp.hitFlash - dt);
    if (rp.chatBubble) {
      rp.chatBubble.timer -= dt;
      if (rp.chatBubble.timer <= 0) rp.chatBubble = null;
    }
  }
}

export async function syncMultiplayer(player, mapId, { onRemoteChat, onIncomingHit } = {}) {
  if (!player || !mapId || !serverMpAvailable) return;
  const now = performance.now();
  const hasUrgent = pendingChatOutbox.length > 0 || pendingHitOutbox.length > 0;
  if (syncInFlight || (!hasUrgent && now - lastSyncMs < 110)) return;

  syncInFlight = true;
  lastSyncMs = now;

  const chatsToSend = pendingChatOutbox.splice(0, pendingChatOutbox.length);
  const hitsToSend = pendingHitOutbox.splice(0, pendingHitOutbox.length);

  try {
    const res = await fetch('./api/mp/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: CLIENT_ID,
        lastChatSeq,
        state: {
          name: player.name,
          faction: player.faction,
          gender: player.gender || 'male',
          race: player.race,
          heroClass: player.heroClass,
          level: player.level,
          mapId,
          x: Math.round(player.x),
          y: Math.round(player.y),
          dirX: Number((player.dirX || 0).toFixed(2)),
          dirY: Number((player.dirY || 1).toFixed(2)),
          moving: Boolean(player.moving),
          mounted: Boolean(player.mounted),
          stealthActive: Boolean(player.stealthActive),
          attackAnimTimer: Number((player.attackAnimTimer || 0).toFixed(2)),
          hp: Math.round(player.hp),
          maxHp: Math.round(player.maxHp),
          activeTitle: player.activeTitle || null,
          activePet: player.activePet || null,
          gearSlots: player.gearSlots || {},
          equipment: player.equipment || {}
        },
        chats: chatsToSend,
        hits: hitsToSend
      })
    });

    if (res.status === 404) {
      serverMpAvailable = false;
      return;
    }
    if (!res.ok) return;

    const data = await res.json();
    totalOnlineCount = Math.max(1, Number(data.totalOnline) || 1);
    if (typeof data.chatSeq === 'number') {
      lastChatSeq = Math.max(lastChatSeq, data.chatSeq);
    }

    const activeIds = new Set();
    for (const rpData of data.players || []) {
      if (!rpData || rpData.clientId === CLIENT_ID) continue;
      activeIds.add(rpData.clientId);
      const existing = remotePlayersMap.get(rpData.clientId);
      if (existing) {
        existing.targetX = rpData.x;
        existing.targetY = rpData.y;
        existing.dirX = rpData.dirX;
        existing.dirY = rpData.dirY;
        existing.moving = rpData.moving;
        existing.mounted = rpData.mounted;
        existing.stealthActive = rpData.stealthActive;
        if (rpData.attackAnimTimer > existing.attackAnimTimer) {
          existing.attackAnimTimer = rpData.attackAnimTimer;
        }
        existing.hp = rpData.hp;
        existing.maxHp = rpData.maxHp;
        existing.level = rpData.level;
        existing.faction = rpData.faction;
        existing.activeTitle = rpData.activeTitle;
        existing.activePet = rpData.activePet;
        existing.gearSlots = rpData.gearSlots;
        existing.equipment = rpData.equipment;
        existing.name = rpData.name;
      } else {
        remotePlayersMap.set(rpData.clientId, {
          ...rpData,
          targetX: rpData.x,
          targetY: rpData.y,
          hitFlash: 0,
          chatBubble: null
        });
      }
    }

    for (const id of remotePlayersMap.keys()) {
      if (!activeIds.has(id)) remotePlayersMap.delete(id);
    }

    for (const msg of data.chatMessages || []) {
      if (!msg || msg.clientId === CLIENT_ID) continue;
      const sender = remotePlayersMap.get(msg.clientId);
      if (sender) {
        sender.chatBubble = { text: msg.text, timer: 5.5 };
      }
      onRemoteChat?.(msg.name || 'Aventurero', msg.text);
    }

    for (const hit of data.pvpHits || []) {
      if (hit?.dmg > 0) {
        onIncomingHit?.(hit.dmg, hit.fromName || 'Rival');
      }
    }
  } catch {
    // Silencioso si no hay conexión con el servidor
  } finally {
    syncInFlight = false;
  }
}

export function leaveMultiplayer() {
  remotePlayersMap.clear();
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify({ clientId: CLIENT_ID })], { type: 'application/json' });
      navigator.sendBeacon('./api/mp/leave', blob);
    }
  } catch {
    // ignore
  }
}
