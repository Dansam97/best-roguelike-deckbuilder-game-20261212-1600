// Canvas rendering for every screen. Layout rects come from
// hitRegions() so what the player sees is exactly what input.js clicks.
// The cover composition is deliberate: enemies + intent bubbles, a big
// hand, energy orb, deck/discard counters, HP/block and a minimap all
// share the combat screen.
import { VIEW_W, VIEW_H, PALETTE, NODE_KINDS, GAME_TITLE } from "./config.js";
import { cardDef, cardName, cardText } from "./cards.js";
import { intentLabel } from "./enemies.js";
import { RELIC_DEFS } from "./relics.js";
import { reachableNodes } from "./map.js";

export const CARD_W = 152;
export const CARD_H = 212;

export function cardRects(count) {
  const gap = 10;
  const total = count * CARD_W + (count - 1) * gap;
  const startX = (VIEW_W - total) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: startX + i * (CARD_W + gap), y: VIEW_H - CARD_H - 14, w: CARD_W, h: CARD_H,
  }));
}

export function enemyRects(count) {
  const xs = count === 1 ? [820] : count === 2 ? [680, 950] : [535, 745, 955];
  return xs.slice(0, count).map((cx) => ({ x: cx - 95, y: 205, w: 190, h: 215, cx }));
}

export function mapNodePos(node, rowLength = 4) {
  if (node.kind === "boss") return { x: VIEW_W / 2, y: 152 };
  const x = VIEW_W / 2 - (rowLength - 1) * 100 + node.index * 200 + (node.floor % 2) * 24;
  const y = 652 - node.floor * 60;
  return { x, y };
}

function minimapNodePos(node) {
  if (node.kind === "boss") return { x: 1155, y: 102 };
  return { x: 1075 + node.index * 52, y: 246 - node.floor * 16 };
}

export function hitRegions(run) {
  const regions = [];
  if (run.screen === "title") {
    regions.push({ id: "start", x: 490, y: 470, w: 300, h: 72, label: "▶  SET SAIL" });
  } else if (run.screen === "map") {
    reachableNodes(run).forEach((node) => {
      const p = mapNodePos(node, node.kind === "boss" ? 1 : run.map.floors[node.floor].length);
      regions.push({ id: "node", data: node.id, x: p.x - 34, y: p.y - 34, w: 68, h: 68 });
    });
  } else if (run.screen === "combat") {
    cardRects(run.combat.hand.length).forEach((r, i) => regions.push({ id: "card", data: i, ...r }));
    enemyRects(run.combat.enemies.length).forEach((r, i) => regions.push({ id: "enemy", data: i, ...r }));
    regions.push({ id: "endTurn", x: 1078, y: 556, w: 178, h: 66, label: "END TURN ⏎" });
  } else if (run.screen === "reward") {
    cardRects(3).forEach((r, i) => regions.push({
      id: "rewardCard", data: i, x: r.x, y: 250, w: CARD_W, h: CARD_H,
    }));
    regions.push({ id: "skipReward", x: 540, y: 540, w: 200, h: 54, label: "Skip card" });
  } else if (run.screen === "rest") {
    regions.push({ id: "restHeal", x: 180, y: 250, w: 380, h: 190, label: "♥ Rest & Heal" });
    run.deck.filter((c) => !c.upgraded).slice(0, 8).forEach((card, i) => {
      regions.push({
        id: "restUpgrade", data: run.deck.indexOf(card),
        x: 660 + (i % 2) * 230, y: 250 + Math.floor(i / 2) * 56, w: 215, h: 48,
        label: `⬆ ${cardName(card)}`,
      });
    });
  } else if (run.screen === "shop") {
    cardRects(3).forEach((r, i) => regions.push({
      id: "shopCard", data: i, x: r.x - 140, y: 210, w: CARD_W, h: CARD_H,
    }));
    regions.push({ id: "shopRelic", x: 880, y: 210, w: 300, h: 96, label: "Relic" });
    regions.push({ id: "shopHeal", x: 880, y: 322, w: 300, h: 72, label: "Heal 25" });
    regions.push({ id: "shopRemove", x: 880, y: 410, w: 300, h: 72, label: "Remove a basic" });
    regions.push({ id: "leaveShop", x: 540, y: 580, w: 200, h: 56, label: "Leave shop" });
  } else if (run.screen === "win" || run.screen === "lose") {
    regions.push({ id: "restart", x: 490, y: 540, w: 300, h: 68, label: "↻  NEW RUN" });
  }
  regions.push({ id: "mute", x: 1212, y: 8, w: 56, h: 44, label: "♪" });
  return regions;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = "center", weight = "bold") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `${size}px Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  const words = str.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      cy += lineHeight;
      line = word;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

export function drawBackground(ctx, run) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "#7fd4e8");
  grad.addColorStop(0.45, "#2e8fb0");
  grad.addColorStop(1, PALETTE.deepSea);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun, distant islets, wave lines: an original bright seascape.
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath(); ctx.arc(1120, 96, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(11,53,80,0.35)";
  [[120, 300, 220], [980, 330, 300], [520, 285, 160]].forEach(([x, y, w]) => {
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, 26, 0, Math.PI, 0); ctx.fill();
  });
  ctx.strokeStyle = "rgba(191,238,242,0.55)";
  ctx.lineWidth = 3;
  for (let row = 0; row < 5; row++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 32) {
      const y = 430 + row * 52 + Math.sin(x / 70 + row * 1.7) * 6;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  if (run) drawTopBar(ctx, run);
}

function drawTopBar(ctx, run) {
  ctx.fillStyle = "rgba(11,53,80,0.88)";
  ctx.fillRect(0, 0, VIEW_W, 62);
  text(ctx, `♥ ${run.hp}/${run.maxHp}`, 92, 32, 27, "#ff9d8a", "center");
  text(ctx, `◈ ${run.gold} gold`, 250, 32, 23, PALETTE.gold, "center");
  text(ctx, `Floor ${Math.min(run.floor + 1, 9)}/9`, 420, 32, 22, PALETTE.foam, "center");
  text(ctx, `Deck ${run.deck.length}`, 545, 32, 22, PALETTE.foam, "center");
  const relicIcons = run.relics.map((id) => RELIC_DEFS[id].icon).join(" ");
  text(ctx, `Relics ${relicIcons}`, 760, 32, 22, "#d9c8f5", "center");
  text(ctx, `Seed ${run.seed}`, 1010, 32, 16, "rgba(191,238,242,0.8)", "center", "normal");
}

export function drawCard(ctx, card, rect, opts = {}) {
  const def = cardDef(card);
  const lift = opts.selected ? -26 : opts.hover ? -14 : 0;
  const { x, w, h } = rect;
  const y = rect.y + lift;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = opts.selected || opts.hover ? 18 : 8;
  ctx.shadowOffsetY = 5;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = def.type === "attack" ? PALETTE.cardAttack
    : def.type === "power" ? PALETTE.cardPower : PALETTE.cardSkill;
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 14);
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.strokeStyle = opts.selected ? PALETTE.gold : PALETTE.ink;
  ctx.stroke();
  if (opts.dim) {
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = "rgba(23,48,63,0.45)";
    ctx.fill();
  }
  // Cost orb
  ctx.beginPath(); ctx.arc(x + 24, y + 24, 19, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.sea; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.parchment; ctx.stroke();
  text(ctx, String(def.cost), x + 24, y + 25, 24, "#ffffff");
  text(ctx, cardName(card), x + w / 2 + 12, y + 25, 15, PALETTE.ink);
  // Art panel
  rr(ctx, x + 12, y + 48, w - 24, 62, 10);
  ctx.fillStyle = "rgba(255,246,221,0.85)";
  ctx.fill();
  text(ctx, def.art, x + w / 2, y + 80, 44, PALETTE.sea);
  text(ctx, def.type.toUpperCase(), x + w / 2, y + 124, 13, "#5a4632");
  wrapText(ctx, cardText(card), x + w / 2, y + 146, w - 22, 17, 14, PALETTE.ink);
  if (opts.keyHint) text(ctx, opts.keyHint, x + w - 16, y + h - 14, 13, "#5a4632");
}

function drawKeeper(ctx, run, cx, cy) {
  const c = run.combat;
  // Lighthouse behind the keeper
  ctx.fillStyle = "#f7f3e8";
  ctx.beginPath();
  ctx.moveTo(cx - 95, cy + 130); ctx.lineTo(cx - 62, cy - 150);
  ctx.lineTo(cx - 18, cy - 150); ctx.lineTo(cx + 2, cy + 130); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.fillRect(cx - 78, cy - 95, 62, 34);
  ctx.fillRect(cx - 66, cy - 5, 66, 34);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(cx - 40, cy - 168, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(242,181,68,0.25)";
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy - 168); ctx.lineTo(cx + 330, cy - 235); ctx.lineTo(cx + 330, cy - 95);
  ctx.closePath(); ctx.fill();
  // Keeper: coat, head, hat, lantern
  ctx.fillStyle = "#14666b";
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy + 128); ctx.lineTo(cx - 22, cy + 18);
  ctx.lineTo(cx + 30, cy + 18); ctx.lineTo(cx + 44, cy + 128); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(cx + 4, cy - 8, 25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(cx - 28, cy - 38, 64, 10);
  ctx.fillRect(cx - 14, cy - 62, 38, 26);
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx + 30, cy + 45); ctx.lineTo(cx + 72, cy + 66); ctx.stroke();
  ctx.fillStyle = "#fff3b0";
  rr(ctx, cx + 58, cy + 58, 30, 38, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, "YOU — Keeper", cx + 4, cy + 152, 17, "#ffffff");
  if (c) {
    // HP + block plate, big and legible
    rr(ctx, cx - 92, cy + 168, 200, 46, 12);
    ctx.fillStyle = "rgba(11,53,80,0.92)"; ctx.fill();
    text(ctx, `♥ ${run.hp}/${run.maxHp}`, cx - 38, cy + 192, 24, "#ff9d8a");
    text(ctx, `⬟ ${c.playerBlock}`, cx + 58, cy + 192, 24, PALETTE.foam);
    const statuses = [];
    if (c.playerMight) statuses.push(`▲Might ${c.playerMight}`);
    if (c.playerWeak) statuses.push(`▼Weak ${c.playerWeak}`);
    if (c.playerBrine) statuses.push(`☣Brine ${c.playerBrine}`);
    if (statuses.length) text(ctx, statuses.join("  "), cx + 4, cy + 232, 16, "#ffe9a8");
  }
}

function drawEnemy(ctx, enemy, rect, targeted) {
  const cx = rect.cx;
  const cy = 335;
  if (enemy.hp <= 0) {
    text(ctx, "✝ sunk", cx, cy, 24, "rgba(255,255,255,0.6)");
    return;
  }
  // Intent bubble: the most important telegraph on screen.
  const label = intentLabel(enemy.intent, enemy.might);
  const attacking = enemy.intent && enemy.intent.kind === "attack";
  rr(ctx, cx - 82, 128, 164, 52, 16);
  ctx.fillStyle = attacking ? "#c0392b" : "#175a7a";
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  text(ctx, label, cx, 155, 26, "#ffffff");
  ctx.fillStyle = attacking ? "#c0392b" : "#175a7a";
  ctx.beginPath();
  ctx.moveTo(cx - 12, 180); ctx.lineTo(cx + 12, 180); ctx.lineTo(cx, 198);
  ctx.closePath(); ctx.fill();

  ctx.save();
  if (targeted) { ctx.shadowColor = PALETTE.gold; ctx.shadowBlur = 26; }
  ctx.fillStyle = enemy.color;
  const s = enemy.shape;
  if (s === "crab" || s === "turtle") {
    ctx.beginPath(); ctx.ellipse(cx, cy + 30, 82, 56, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx - 88, cy - 8, 30, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 88, cy - 8, 30, 0, Math.PI * 2); ctx.fill();
  } else if (s === "eel" || s === "siren") {
    ctx.beginPath(); ctx.ellipse(cx, cy + 55, 42, 78, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 18, cy - 42, 36, 0, Math.PI * 2); ctx.fill();
  } else if (s === "gull" || s === "imp") {
    ctx.beginPath(); ctx.ellipse(cx, cy + 25, 62, 48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 38, cy - 28, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(cx + 64, cy - 30); ctx.lineTo(cx + 102, cy - 18); ctx.lineTo(cx + 62, cy - 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = enemy.color;
    ctx.beginPath(); ctx.ellipse(cx - 62, cy - 12, 52, 18, -0.6, 0, Math.PI * 2); ctx.fill();
  } else {
    // warden / ox / wraith / auditor: robed clerk silhouette
    ctx.beginPath();
    ctx.moveTo(cx - 62, cy + 95); ctx.lineTo(cx - 38, cy - 30);
    ctx.lineTo(cx + 38, cy - 30); ctx.lineTo(cx + 62, cy + 95);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy - 58, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.parchment;
    rr(ctx, cx - 30, cy + 5, 60, 74, 6); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(cx - 20, cy + 22 + i * 15); ctx.lineTo(cx + 20, cy + 22 + i * 15); ctx.stroke();
    }
  }
  ctx.restore();
  // Eyes sit on the head of each silhouette, not floating above it.
  const eyeY = s === "crab" || s === "turtle" ? cy + 2
    : s === "gull" || s === "imp" ? cy - 34
    : s === "eel" || s === "siren" ? cy - 48 : cy - 58;
  const eyeX = s === "gull" || s === "imp" ? cx + 34 : s === "eel" || s === "siren" ? cx + 16 : cx;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(eyeX - 15, eyeY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(eyeX + 15, eyeY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath(); ctx.arc(eyeX - 15, eyeY, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(eyeX + 15, eyeY, 5, 0, Math.PI * 2); ctx.fill();

  text(ctx, enemy.name, cx, cy + 118, 19, "#ffffff");
  // HP bar + block
  rr(ctx, cx - 80, cy + 132, 160, 24, 8);
  ctx.fillStyle = "rgba(11,53,80,0.9)"; ctx.fill();
  rr(ctx, cx - 77, cy + 135, 154 * Math.max(0, enemy.hp / enemy.maxHp), 18, 6);
  ctx.fillStyle = "#e74c3c"; ctx.fill();
  text(ctx, `${enemy.hp}/${enemy.maxHp}`, cx, cy + 145, 16, "#ffffff");
  if (enemy.block > 0) text(ctx, `⬟${enemy.block}`, cx + 98, cy + 145, 19, PALETTE.foam);
  const st = [];
  if (enemy.brine) st.push(`☣${enemy.brine}`);
  if (enemy.weak) st.push(`▼${enemy.weak}`);
  if (enemy.exposed) st.push(`◇${enemy.exposed}`);
  if (enemy.might) st.push(`▲${enemy.might}`);
  if (st.length) text(ctx, st.join(" "), cx, cy + 172, 17, "#ffe9a8");
}

function drawMinimap(ctx, run) {
  rr(ctx, 1046, 70, 222, 194, 14);
  ctx.fillStyle = "rgba(11,53,80,0.82)"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(191,238,242,0.7)"; ctx.stroke();
  text(ctx, "MAP → ♛ BOSS", 1157, 82, 14, PALETTE.foam);
  const reachable = new Set(reachableNodes(run).map((n) => n.id));
  const nodes = [...run.map.floors.flat(), run.map.boss];
  ctx.strokeStyle = "rgba(191,238,242,0.4)";
  ctx.lineWidth = 1.5;
  nodes.forEach((node) => {
    const p = minimapNodePos(node);
    node.next.forEach((id) => {
      const target = nodes.find((n) => n.id === id);
      const q = minimapNodePos(target);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    });
  });
  nodes.forEach((node) => {
    const p = minimapNodePos(node);
    const isCurrent = run.currentNodeId === node.id;
    ctx.beginPath(); ctx.arc(p.x, p.y, node.kind === "boss" ? 11 : 8, 0, Math.PI * 2);
    ctx.fillStyle = node.visited ? "#8fb8c9" : NODE_KINDS[node.kind].color;
    ctx.fill();
    if (isCurrent || reachable.has(node.id)) {
      ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    }
    text(ctx, NODE_KINDS[node.kind].icon, p.x, p.y + 1, node.kind === "boss" ? 13 : 10, "#ffffff");
  });
}

function drawButton(ctx, region, fill = PALETTE.gold) {
  rr(ctx, region.x, region.y, region.w, region.h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
  text(ctx, region.label, region.x + region.w / 2, region.y + region.h / 2, 22, PALETTE.ink);
}

function drawCombat(ctx, run, ui) {
  const c = run.combat;
  drawKeeper(ctx, run, 205, 300);
  const rects = enemyRects(c.enemies.length);
  c.enemies.forEach((enemy, i) => drawEnemy(ctx, enemy, rects[i], ui.selected !== null && enemy.hp > 0));
  drawMinimap(ctx, run);
  // Turn + log
  text(ctx, `Turn ${c.turn}`, 640, 86, 24, "#ffffff");
  const lastLog = c.log[c.log.length - 1];
  if (lastLog) text(ctx, lastLog, 640, 112, 16, "rgba(255,246,221,0.95)", "center", "normal");
  if (ui.selected !== null) {
    text(ctx, "Choose a target (click enemy) — Esc to cancel", 640, 152, 19, PALETTE.gold);
  }
  // Energy orb
  ctx.beginPath(); ctx.arc(86, 612, 52, 0, Math.PI * 2);
  ctx.fillStyle = "#f39c2c"; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, 86, 606, 32, "#ffffff");
  text(ctx, "ENERGY", 86, 634, 13, "#ffffff");
  // Deck / discard counters
  rr(ctx, 18, 398, 118, 52, 10);
  ctx.fillStyle = "rgba(11,53,80,0.9)"; ctx.fill();
  text(ctx, `Deck ${c.drawPile.length}`, 77, 425, 19, PALETTE.foam);
  rr(ctx, 1144, 398, 118, 52, 10);
  ctx.fillStyle = "rgba(11,53,80,0.9)"; ctx.fill();
  text(ctx, `Discard ${c.discardPile.length}`, 1203, 425, 18, "#d9c8f5");
  // Hand
  const handRects = cardRects(c.hand.length);
  c.hand.forEach((card, i) => {
    drawCard(ctx, card, handRects[i], {
      selected: ui.selected === i,
      hover: ui.hoverCard === i,
      dim: cardDef(card).cost > c.energy,
      keyHint: String(i + 1),
    });
  });
  drawButton(ctx, hitRegions(run).find((r) => r.id === "endTurn"), PALETTE.coral);
  drawFloaters(ctx, run, ui);
}

function drawFloaters(ctx, run, ui) {
  const c = run.combat;
  if (!c) return;
  const now = ui.now || Date.now();
  c.floaters.forEach((f) => {
    const age = (now - f.born) / 1000;
    if (age > 1.3) return;
    const base = f.side === "player"
      ? { x: 220, y: 250 }
      : { x: enemyRects(c.enemies.length)[f.index]?.cx || 800, y: 240 };
    ctx.globalAlpha = Math.max(0, 1 - age / 1.3);
    text(ctx, f.text, base.x, base.y - age * 55, 34, f.color);
    ctx.globalAlpha = 1;
  });
}

function drawMapScreen(ctx, run, ui) {
  text(ctx, "CHART YOUR COURSE", VIEW_W / 2, 90, 32, "#ffffff");
  const nodes = [...run.map.floors.flat(), run.map.boss];
  const posOf = (node) => mapNodePos(node, node.kind === "boss" ? 1 : run.map.floors[node.floor].length);
  ctx.strokeStyle = "rgba(255,246,221,0.55)";
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  nodes.forEach((node) => {
    const p = posOf(node);
    node.next.forEach((id) => {
      const q = posOf(nodes.find((n) => n.id === id));
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    });
  });
  ctx.setLineDash([]);
  const reachable = new Set(reachableNodes(run).map((n) => n.id));
  nodes.forEach((node) => {
    const p = posOf(node);
    const isBoss = node.kind === "boss";
    const r = isBoss ? 40 : 30;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = node.visited ? "#8fb8c9" : NODE_KINDS[node.kind].color;
    ctx.fill();
    ctx.lineWidth = reachable.has(node.id) ? 5 : 3;
    ctx.strokeStyle = reachable.has(node.id) ? "#ffffff" : PALETTE.ink;
    ctx.stroke();
    text(ctx, node.visited ? "✓" : NODE_KINDS[node.kind].icon, p.x, p.y + 1, isBoss ? 34 : 26, "#ffffff");
    if (isBoss) text(ctx, "THE DROWNED AUDITOR ♛", p.x + 56, p.y, 20, "#ffffff", "left");
    else if (reachable.has(node.id)) text(ctx, NODE_KINDS[node.kind].label, p.x, p.y + 46, 15, "#ffffff");
  });
  if (run.message) text(ctx, run.message, 24, 90, 15, PALETTE.parchment, "left", "normal");
  const legend = Object.values(NODE_KINDS).map((k) => `${k.icon} ${k.label}`).join("    ");
  text(ctx, legend, VIEW_W / 2, 694, 18, PALETTE.parchment);
  drawKeeper(ctx, run, 120, 430);
}

function drawReward(ctx, run) {
  text(ctx, "VICTORY!", VIEW_W / 2, 108, 44, "#ffffff");
  text(ctx, `+${run.reward.gold} gold salvaged — choose 1 card for your deck`, VIEW_W / 2, 152, 23, PALETTE.parchment);
  if (run.reward.relic) {
    text(ctx, `Elite relic: ${RELIC_DEFS[run.reward.relic].icon} ${RELIC_DEFS[run.reward.relic].name} — ${RELIC_DEFS[run.reward.relic].text}`,
      VIEW_W / 2, 192, 21, PALETTE.gold);
  }
  hitRegions(run).filter((r) => r.id === "rewardCard").forEach((r) => {
    drawCard(ctx, run.reward.cards[r.data], r, {});
  });
  drawButton(ctx, hitRegions(run).find((r) => r.id === "skipReward"), PALETTE.foam);
  text(ctx, `Deck ${run.deck.length} cards  •  ♥ ${run.hp}/${run.maxHp}  •  ◈ ${run.gold}`, VIEW_W / 2, 650, 20, "#ffffff");
}

function drawRest(ctx, run) {
  text(ctx, "REST SITE — a dry ledge above the tide", VIEW_W / 2, 110, 34, "#ffffff");
  text(ctx, run.message, VIEW_W / 2, 152, 19, PALETTE.parchment, "center", "normal");
  const heal = hitRegions(run).find((r) => r.id === "restHeal");
  rr(ctx, heal.x, heal.y, heal.w, heal.h, 18);
  ctx.fillStyle = "rgba(87,199,133,0.92)"; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
  text(ctx, "♥ REST", heal.x + heal.w / 2, heal.y + 58, 34, PALETTE.ink);
  text(ctx, `Heal ${Math.round(run.maxHp * 0.3)} HP`, heal.x + heal.w / 2, heal.y + 112, 24, PALETTE.ink);
  text(ctx, `now ♥ ${run.hp}/${run.maxHp}`, heal.x + heal.w / 2, heal.y + 150, 20, PALETTE.ink);
  text(ctx, "— or upgrade a card —", 880, 222, 21, "#ffffff");
  hitRegions(run).filter((r) => r.id === "restUpgrade").forEach((r) => drawButton(ctx, r, PALETTE.parchment));
}

function drawShop(ctx, run) {
  text(ctx, "THE GULL-MERCHANT'S SHOP", VIEW_W / 2, 100, 36, "#ffffff");
  text(ctx, `${run.message}   You have ◈ ${run.gold} gold.`, VIEW_W / 2, 140, 19, PALETTE.parchment, "center", "normal");
  hitRegions(run).filter((r) => r.id === "shopCard").forEach((r) => {
    const item = run.shop.cards[r.data];
    drawCard(ctx, item.card, r, { dim: item.sold || run.gold < item.price });
    text(ctx, item.sold ? "SOLD" : `◈ ${item.price}`, r.x + r.w / 2, r.y + r.h + 26, 24,
      item.sold ? "#cccccc" : PALETTE.gold);
  });
  const panels = [
    ["shopRelic", run.shop.relic
      ? `${RELIC_DEFS[run.shop.relic.id].icon} ${RELIC_DEFS[run.shop.relic.id].name} — ◈${run.shop.relic.price}`
      : "No relic left",
     run.shop.relic ? RELIC_DEFS[run.shop.relic.id].text : ""],
    ["shopHeal", `♥ Heal 25 HP — ◈${run.shop.healPrice}`, run.shop.healSold ? "SOLD" : ""],
    ["shopRemove", `✂ Remove a basic card — ◈${run.shop.removePrice}`, run.shop.removeSold ? "SOLD" : "thins your deck"],
  ];
  panels.forEach(([id, label, sub]) => {
    const r = hitRegions(run).find((x) => x.id === id);
    rr(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fillStyle = "rgba(255,246,221,0.94)"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
    wrapText(ctx, label, r.x + r.w / 2, r.y + 28, r.w - 20, 20, 18, PALETTE.ink);
    if (sub) text(ctx, sub, r.x + r.w / 2, r.y + r.h - 20, 15, "#5a4632", "center", "normal");
  });
  drawButton(ctx, hitRegions(run).find((r) => r.id === "leaveShop"), PALETTE.foam);
}

function drawTitle(ctx, run) {
  drawKeeper(ctx, { ...run, combat: null }, 250, 330);
  text(ctx, GAME_TITLE.toUpperCase(), 760, 190, 64, "#ffffff");
  text(ctx, "A lighthouse keeper's roguelike deckbuilder", 760, 245, 25, PALETTE.parchment, "center", "normal");
  wrapText(ctx,
    "Chart a branching map of reef rooms, read enemy intents, and build a deck of Riptide, Brine and Bulwark cards. Sink the Drowned Auditor before your lamp goes out.",
    760, 305, 620, 28, 20, "#ffffff");
  text(ctx, "Click cards / keys 1-9  •  Space = End Turn  •  Esc = pause  •  M = mute", 760, 410, 18, PALETTE.foam);
  drawButton(ctx, hitRegions(run).find((r) => r.id === "start"));
  text(ctx, `Seed ${run.seed} — same seed, same sea. Add ?seed=word to share a run.`, 760, 590, 16, "rgba(255,255,255,0.85)", "center", "normal");
}

function drawEnd(ctx, run) {
  const won = run.screen === "win";
  drawKeeper(ctx, { ...run, combat: null }, 250, 330);
  text(ctx, won ? "THE LAMP STILL BURNS!" : "THE TIDE TAKES THE LAMP", 780, 170, 46, "#ffffff");
  text(ctx, won
    ? "The Drowned Auditor is sunk. The ledger balances at last."
    : "Your cards scatter on the reef. The sea keeps the ledger… this time.",
  780, 222, 21, PALETTE.parchment, "center", "normal");
  const lines = [
    `Seed: ${run.seed}`,
    `Battles won: ${run.stats.battlesWon}    Cards played: ${run.stats.cardsPlayed}`,
    `Deck size: ${run.deck.length}    Relics: ${run.relics.length}    Gold: ◈ ${run.gold}`,
    `HP remaining: ♥ ${run.hp}/${run.maxHp}    Floor reached: ${Math.min(run.floor + 1, 9)}/9`,
  ];
  lines.forEach((line, i) => text(ctx, line, 780, 300 + i * 44, 24, "#ffffff"));
  drawButton(ctx, hitRegions(run).find((r) => r.id === "restart"));
}

export function drawGame(ctx, run, ui = {}) {
  drawBackground(ctx, run.screen === "title" ? null : run);
  if (run.screen === "title") drawTitle(ctx, run);
  else if (run.screen === "map") drawMapScreen(ctx, run, ui);
  else if (run.screen === "combat") drawCombat(ctx, run, ui);
  else if (run.screen === "reward") drawReward(ctx, run);
  else if (run.screen === "rest") drawRest(ctx, run);
  else if (run.screen === "shop") drawShop(ctx, run);
  else if (run.screen === "win" || run.screen === "lose") drawEnd(ctx, run);
  // Mute button, always available
  const mute = hitRegions(run).find((r) => r.id === "mute");
  rr(ctx, mute.x, mute.y, mute.w, mute.h, 10);
  ctx.fillStyle = "rgba(11,53,80,0.85)"; ctx.fill();
  text(ctx, ui.muted ? "✕♪" : "♪", mute.x + mute.w / 2, mute.y + mute.h / 2, 22, "#ffffff");
  if (ui.paused) {
    ctx.fillStyle = "rgba(11,53,80,0.78)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, "PAUSED", VIEW_W / 2, 300, 54, "#ffffff");
    text(ctx, "Esc to resume  •  Cards: click or 1-9, then click a target", VIEW_W / 2, 365, 21, PALETTE.parchment);
    text(ctx, "Space/Enter ends the turn. Brine ticks, Weak softens, Exposed amplifies.", VIEW_W / 2, 405, 19, PALETTE.foam, "center", "normal");
  }
}
