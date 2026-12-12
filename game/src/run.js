// Run state machine: map -> combat -> reward / rest / shop -> boss.
// Also hosts the greedy autopilot used by screenshot scenes and the
// Node balance tests (it plays by the same rules as a human).
import { RUN_TUNING } from "./config.js";
import { makeRng } from "./random.js";
import { STARTER_DECK, REWARD_POOL, makeCard, cardDef } from "./cards.js";
import { encounterFor } from "./enemies.js";
import { generateRoomMap, reachableNodes, nodeById } from "./map.js";
import { startCombat, playCard, endPlayerTurn, canPlay } from "./combat.js";
import { unownedRelics, gainRelic } from "./relics.js";

export function newRun(seedText) {
  const seed = seedText || `tide-${Math.floor(Math.random() * 1e9)}`;
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: "title", // title | map | combat | reward | rest | shop | win | lose
    hp: RUN_TUNING.playerMaxHp, maxHp: RUN_TUNING.playerMaxHp,
    gold: RUN_TUNING.startGold,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: ["keepers_lamp"],
    map: generateRoomMap(rng),
    currentNodeId: null, floor: 0,
    combat: null, reward: null, shop: null,
    stats: { battlesWon: 0, cardsPlayed: 0, goldEarned: 0, turns: 0 },
    message: "",
  };
}

export function startRun(run) {
  run.screen = "map";
  run.message = "Choose your first room. The Auditor waits at the top.";
}

export function enterNode(run, nodeId) {
  const node = nodeById(run.map, nodeId);
  if (!node || !reachableNodes(run).some((n) => n.id === nodeId)) return false;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor = node.floor;
  if (node.kind === "battle" || node.kind === "elite") {
    startCombat(run, encounterFor(run.rng, node.floor, node.kind), node.kind);
    run.screen = "combat";
  } else if (node.kind === "boss") {
    startCombat(run, ["boss"], "boss");
    run.screen = "combat";
  } else if (node.kind === "rest") {
    run.screen = "rest";
    run.message = "A dry ledge above the tide. Rest, or hone a card.";
  } else if (node.kind === "shop") {
    run.shop = makeShop(run);
    run.screen = "shop";
    run.message = "The Gull-Merchant accepts gold, no questions asked.";
  }
  return true;
}

// Called by the UI/autopilot once combat.over && combat.won.
export function claimCombatVictory(run) {
  const kind = run.combat.kind;
  run.stats.battlesWon += 1;
  run.stats.turns += run.combat.turn;
  if (run.relics.includes("salt_heart")) run.hp = Math.min(run.maxHp, run.hp + 4);
  if (kind === "boss") {
    run.screen = "win";
    return;
  }
  let gold = kind === "elite" ? run.rng.int(35, 55) : run.rng.int(16, 30);
  if (run.relics.includes("golden_toll")) gold = Math.round(gold * 1.5);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const relicChoices = kind === "elite" ? run.rng.sample(unownedRelics(run), 1) : [];
  run.reward = {
    gold,
    cards: run.rng.sample(REWARD_POOL, 3).map((id) => makeCard(id)),
    relic: relicChoices[0] || null,
    relicTaken: false,
  };
  run.screen = "reward";
}

export function takeRewardCard(run, index) {
  if (index >= 0 && run.reward && run.reward.cards[index]) {
    run.deck.push(run.reward.cards[index]);
  }
  if (run.reward && run.reward.relic && !run.reward.relicTaken) {
    gainRelic(run, run.reward.relic);
  }
  run.reward = null;
  run.screen = "map";
  run.message = "The tide pulls you onward. Choose the next room.";
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.3);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  if (run.relics.includes("reef_charm")) upgradeRandomCard(run);
  run.screen = "map";
  run.message = `You rest and heal ${amount} HP.`;
}

export function upgradeRandomCard(run) {
  const candidates = run.deck.filter((c) => !c.upgraded);
  if (!candidates.length) return null;
  const card = run.rng.pick(candidates);
  card.upgraded = true;
  return card;
}

export function restUpgrade(run, deckIndex) {
  const card = run.deck[deckIndex];
  if (card && !card.upgraded) card.upgraded = true;
  run.screen = "map";
  run.message = "Your lantern burns brighter. Choose the next room.";
}

export function makeShop(run) {
  return {
    cards: run.rng.sample(REWARD_POOL, 3).map((id) => ({
      card: makeCard(id), price: run.rng.int(45, 85), sold: false,
    })),
    relic: (() => {
      const pool = unownedRelics(run);
      return pool.length ? { id: run.rng.pick(pool), price: 140, sold: false } : null;
    })(),
    healPrice: 40, healSold: false,
    removePrice: 60, removeSold: false,
  };
}

export function shopBuyCard(run, index) {
  const item = run.shop.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(item.card);
  return true;
}

export function shopBuyRelic(run) {
  const item = run.shop.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  gainRelic(run, item.id);
  return true;
}

export function shopBuyHeal(run) {
  if (run.shop.healSold || run.gold < run.shop.healPrice) return false;
  run.gold -= run.shop.healPrice;
  run.shop.healSold = true;
  run.hp = Math.min(run.maxHp, run.hp + 25);
  return true;
}

export function shopRemoveCard(run, deckIndex) {
  if (run.shop.removeSold || run.gold < run.shop.removePrice) return false;
  if (!run.deck[deckIndex] || run.deck.length <= 5) return false;
  run.gold -= run.shop.removePrice;
  run.shop.removeSold = true;
  run.deck.splice(deckIndex, 1);
  return true;
}

export function leaveShop(run) {
  run.shop = null;
  run.screen = "map";
  run.message = "The merchant rows away. Choose the next room.";
}

// --- Greedy autopilot: block when intent threatens, brine early,
// finish low enemies, prefer rest when hurt and elites when healthy.
export function autopilotCombatTurn(run) {
  const c = run.combat;
  let guard = 0;
  while (!c.over && guard++ < 30) {
    const incoming = c.enemies
      .filter((e) => e.hp > 0 && e.intent && e.intent.kind === "attack")
      .reduce((sum, e) => sum + (e.intent.dmg + e.might) * (e.intent.hits || 1), 0);
    let best = -1;
    let bestScore = -Infinity;
    c.hand.forEach((card, i) => {
      if (!canPlay(run, i)) return;
      const def = cardDef(card);
      let score = def.cost; // prefer spending energy
      if (def.type === "power") score += 6;
      if (def.type === "skill" && incoming > c.playerBlock) score += 5;
      if (def.type === "attack") score += 4;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best < 0) break;
    const def = cardDef(c.hand[best]);
    let target = 0;
    if (def.target === "enemy") {
      const alive = c.enemies.map((e, i) => [e, i]).filter(([e]) => e.hp > 0);
      alive.sort((a, b) => a[0].hp - b[0].hp);
      target = alive[0][1];
    }
    if (!playCard(run, best, target)) break;
  }
  if (!c.over) endPlayerTurn(run);
}

export function autopilotChooseNode(run) {
  const options = reachableNodes(run);
  if (!options.length) return null;
  const hurt = run.hp < run.maxHp * 0.45;
  const rank = (n) => {
    if (n.kind === "boss") return 5;
    if (n.kind === "rest") return hurt ? 0 : 3;
    if (n.kind === "elite") return hurt ? 4 : 1;
    if (n.kind === "shop") return run.gold >= 90 ? 1 : 3;
    return 2;
  };
  return options.slice().sort((a, b) => rank(a) - rank(b))[0];
}

// Play a whole run headlessly. Returns "win" | "lose".
export function autopilotRun(seed, passive = false) {
  const run = newRun(seed);
  startRun(run);
  let guard = 0;
  while (guard++ < 600) {
    if (run.screen === "win" || run.screen === "lose") return run.screen;
    if (run.screen === "map") {
      const node = autopilotChooseNode(run);
      if (!node) return "lose";
      enterNode(run, node.id);
    } else if (run.screen === "combat") {
      if (passive) endPlayerTurn(run);
      else autopilotCombatTurn(run);
      if (run.combat.over && run.combat.won) claimCombatVictory(run);
      else if (run.hp <= 0) run.screen = "lose";
    } else if (run.screen === "reward") {
      // Prefer powers and 2-cost cards: they carry late-run fights.
      let best = 0;
      run.reward.cards.forEach((card, i) => {
        const def = cardDef(card);
        const score = def.cost * 2 + (def.type === "power" ? 3 : 0);
        const bestDef = cardDef(run.reward.cards[best]);
        if (score > bestDef.cost * 2 + (bestDef.type === "power" ? 3 : 0)) best = i;
      });
      takeRewardCard(run, best);
    } else if (run.screen === "rest") {
      if (run.hp < run.maxHp * 0.75) restHeal(run);
      else {
        const idx = run.deck.findIndex((c) => !c.upgraded);
        if (idx >= 0) restUpgrade(run, idx); else restHeal(run);
      }
    } else if (run.screen === "shop") {
      if (run.hp < run.maxHp * 0.5) shopBuyHeal(run);
      const affordable = run.shop.cards
        .map((item, i) => [item, i])
        .filter(([item]) => !item.sold && run.gold >= item.price)
        .sort((a, b) => cardDef(b[0].card).cost - cardDef(a[0].card).cost);
      if (affordable.length) shopBuyCard(run, affordable[0][1]);
      leaveShop(run);
    } else {
      return run.screen;
    }
  }
  return "lose";
}
