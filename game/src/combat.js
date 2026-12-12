// Turn-based card combat. Pure logic (no DOM): the browser UI and the
// Node autopilot tests drive exactly the same functions.
// Enemy intents are chosen at the start of the player turn and are
// executed verbatim at end of turn — the telegraph never lies.
import { RUN_TUNING } from "./config.js";
import { cardDef, cardFx } from "./cards.js";
import { ENEMY_TYPES, BOSS_TYPE } from "./enemies.js";

export function startCombat(run, enemyIds, kind) {
  const scale = 1 + Math.max(0, (run.floor - 3)) * 0.06;
  const enemies = enemyIds.map((id, i) => {
    const def = id === "boss" ? BOSS_TYPE : ENEMY_TYPES[id];
    const hp = Math.round(def.hp * (id === "boss" ? 0.9 : scale * 0.92) * (kind === "elite" ? 1.15 : 1));
    return {
      uid: `${id}-${i}`, typeId: id, name: def.name, shape: def.shape, color: def.color,
      hp, maxHp: hp, block: 0, brine: 0, weak: 0, exposed: 0, might: 0,
      pattern: def.pattern, intentIndex: run.rng.int(0, def.pattern.length - 1), intent: null,
    };
  });
  run.combat = {
    kind, enemies, turn: 0,
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: RUN_TUNING.energyPerTurn,
    playerBlock: run.relics.includes("keepers_lamp") ? 6 : 0,
    playerBrine: 0, playerWeak: 0, playerMight: run.relics.includes("auditors_seal") ? 1 : 0,
    plating: 0, brineAura: 0, log: [], floaters: [], over: false, won: false,
  };
  enemies.forEach((e) => chooseIntent(run, e));
  beginPlayerTurn(run, true);
  return run.combat;
}

export function chooseIntent(run, enemy) {
  enemy.intent = enemy.pattern[enemy.intentIndex % enemy.pattern.length];
  enemy.intentIndex += 1;
}

export function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) break;
      c.drawPile = run.rng.shuffle(c.discardPile);
      c.discardPile = [];
      log(run, "Discard shuffled into deck.");
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function drawHand(run) {
  drawCards(run, RUN_TUNING.handSize);
}

export function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn += 1;
  c.energy = c.maxEnergy + (first && run.relics.includes("gull_feather") ? 1 : 0);
  if (!first) c.playerBlock = c.plating; // block expires, plating refills
  else if (c.plating) c.playerBlock += c.plating;
  if (c.brineAura) c.enemies.forEach((e) => { if (e.hp > 0) e.brine += c.brineAura; });
  drawHand(run);
  if (first && run.relics.includes("tide_chart")) drawCards(run, 1);
}

function log(run, text) {
  run.combat.log.push(text);
  if (run.combat.log.length > 6) run.combat.log.shift();
}

export function floater(run, side, index, text, color) {
  run.combat.floaters.push({ side, index, text, color, born: Date.now() });
}

export function damageEnemy(run, enemy, raw, ignoreBlock = false) {
  if (enemy.hp <= 0) return 0;
  let amount = raw;
  if (enemy.exposed > 0) amount = Math.floor(amount * 1.5);
  let dealt = amount;
  if (!ignoreBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, amount);
    enemy.block -= absorbed;
    dealt = amount - absorbed;
  }
  enemy.hp = Math.max(0, enemy.hp - dealt);
  const idx = run.combat.enemies.indexOf(enemy);
  floater(run, "enemy", idx, enemy.hp === 0 ? "SUNK!" : `-${dealt}`, "#ef6a5a");
  if (enemy.hp === 0) log(run, `${enemy.name} sinks beneath the tide.`);
  checkCombatEnd(run);
  return dealt;
}

export function damagePlayer(run, raw) {
  const c = run.combat;
  let dealt = raw;
  if (c.playerBlock > 0) {
    const absorbed = Math.min(c.playerBlock, raw);
    c.playerBlock -= absorbed;
    dealt = raw - absorbed;
  }
  run.hp = Math.max(0, run.hp - dealt);
  floater(run, "player", 0, dealt > 0 ? `-${dealt}` : "Blocked", dealt > 0 ? "#ef6a5a" : "#2bb3a3");
  if (run.hp <= 0) {
    c.over = true;
    c.won = false;
    run.screen = "lose";
  }
  return dealt;
}

export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c.over && c.enemies.every((e) => e.hp <= 0)) {
    c.over = true;
    c.won = true;
  }
  return c.over;
}

export function canPlay(run, handIndex) {
  const c = run.combat;
  const card = c.hand[handIndex];
  return !!card && !c.over && cardDef(card).cost <= c.energy;
}

// Play a card from hand. `targetIndex` picks the enemy for targeted
// cards; self/all cards ignore it. Returns true when the card resolved.
export function playCard(run, handIndex, targetIndex = 0) {
  const c = run.combat;
  if (!canPlay(run, handIndex)) return false;
  const card = c.hand[handIndex];
  const def = cardDef(card);
  const alive = c.enemies.filter((e) => e.hp > 0);
  if (def.target === "enemy" && (!c.enemies[targetIndex] || c.enemies[targetIndex].hp <= 0)) {
    if (!alive.length) return false;
    targetIndex = c.enemies.indexOf(alive[0]);
  }
  c.energy -= def.cost;
  c.hand.splice(handIndex, 1);
  applyCardEffect(run, card, targetIndex);
  if (def.type === "power") c.exhaustPile.push(card);
  else c.discardPile.push(card);
  run.stats.cardsPlayed += 1;
  checkCombatEnd(run);
  return true;
}

export function applyCardEffect(run, card, targetIndex) {
  const c = run.combat;
  const def = cardDef(card);
  const fx = cardFx(card);
  const targets = def.target === "all"
    ? c.enemies.filter((e) => e.hp > 0)
    : def.target === "enemy" ? [c.enemies[targetIndex]] : [];
  const weakMult = c.playerWeak > 0 ? 0.75 : 1;
  for (const enemy of targets) {
    if (!enemy || enemy.hp <= 0) continue;
    if (fx.dmg) {
      const perHit = Math.max(0, Math.floor((fx.dmg + c.playerMight) * weakMult));
      for (let h = 0; h < (fx.hits || 1); h++) damageEnemy(run, enemy, perHit);
    }
    if (fx.dmgFromBlock) damageEnemy(run, enemy, c.playerBlock + (fx.dmg || 0));
    if (fx.brinePerBrine) enemy.brine += enemy.brine;
    if (fx.brine) enemy.brine += fx.brine;
    if (fx.weak) enemy.weak += fx.weak;
    if (fx.exposed) enemy.exposed += fx.exposed;
  }
  if (fx.block) c.playerBlock += fx.block;
  if (fx.might) c.playerMight += fx.might;
  if (fx.plating) { c.plating += fx.plating; c.playerBlock += fx.plating; }
  if (fx.brineAura) c.brineAura += fx.brineAura;
  if (fx.energy) c.energy += fx.energy;
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.gold) run.gold += fx.gold;
  if (fx.discardDraw) {
    c.discardPile.push(...c.hand);
    c.hand = [];
    drawCards(run, fx.discardDraw + 2);
  }
  if (fx.draw) drawCards(run, fx.draw);
  log(run, `Played ${def.name}.`);
}

// End the player turn: brine ticks, enemies act on their shown intent,
// statuses decay, then a fresh hand is drawn.
export function endPlayerTurn(run) {
  const c = run.combat;
  if (c.over) return;
  c.discardPile.push(...c.hand);
  c.hand = [];
  // Brine rot ticks on enemies before they act.
  for (const enemy of c.enemies) {
    if (enemy.hp > 0 && enemy.brine > 0) {
      const tick = enemy.brine + (run.relics.includes("brine_flask") ? 1 : 0);
      enemy.hp = Math.max(0, enemy.hp - tick);
      floater(run, "enemy", c.enemies.indexOf(enemy), `☣-${tick}`, "#57c785");
      enemy.brine = Math.max(0, enemy.brine - 1);
      if (enemy.hp === 0) log(run, `${enemy.name} dissolves in brine.`);
    }
  }
  if (checkCombatEnd(run)) return;
  resolveEnemyIntents(run);
  if (c.over) return;
  // Player brine ticks, then weak/exposed decay.
  if (c.playerBrine > 0) {
    run.hp = Math.max(0, run.hp - c.playerBrine);
    floater(run, "player", 0, `☣-${c.playerBrine}`, "#57c785");
    c.playerBrine = Math.max(0, c.playerBrine - 1);
    if (run.hp <= 0) { c.over = true; c.won = false; run.screen = "lose"; return; }
  }
  if (c.playerWeak > 0) c.playerWeak -= 1;
  c.enemies.forEach((e) => {
    if (e.weak > 0) e.weak -= 1;
    if (e.exposed > 0) e.exposed -= 1;
    if (e.hp > 0) chooseIntent(run, e);
  });
  beginPlayerTurn(run);
}

export function resolveEnemyIntents(run) {
  const c = run.combat;
  for (const enemy of c.enemies) {
    if (enemy.hp <= 0 || c.over) continue;
    const intent = enemy.intent;
    if (!intent) continue;
    if (intent.kind === "attack") {
      const perHit = Math.max(0, Math.floor((intent.dmg + enemy.might) * (enemy.weak > 0 ? 0.75 : 1)));
      for (let h = 0; h < (intent.hits || 1); h++) damagePlayer(run, perHit);
      log(run, `${enemy.name} hits for ${perHit}${intent.hits > 1 ? `×${intent.hits}` : ""}.`);
    } else if (intent.kind === "defend") {
      enemy.block += intent.block;
      log(run, `${enemy.name} braces (+${intent.block} Block).`);
    } else if (intent.kind === "buff") {
      enemy.might += intent.might;
      log(run, `${enemy.name} grows mightier.`);
    } else if (intent.kind === "debuff") {
      c.playerWeak += intent.weak;
      log(run, `${enemy.name} dims your lamp (Weak).`);
    } else if (intent.kind === "brine") {
      c.playerBrine += intent.brine;
      log(run, `${enemy.name} splashes brine on you.`);
    }
  }
}
