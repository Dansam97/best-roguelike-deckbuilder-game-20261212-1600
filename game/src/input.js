// Mouse + keyboard input. Click a card, then click its target;
// number keys 1-9 select cards, Space/Enter ends the turn,
// Esc cancels selection or pauses, M mutes.
import { hitRegions } from "./render.js";
import { cardDef } from "./cards.js";
import { playCard, endPlayerTurn, canPlay } from "./combat.js";
import {
  startRun, enterNode, claimCombatVictory, takeRewardCard, restHeal,
  restUpgrade, shopBuyCard, shopBuyRelic, shopBuyHeal, shopRemoveCard, leaveShop,
} from "./run.js";
import * as sfx from "./audio.js";

export function makeUiState() {
  return { selected: null, hoverCard: null, paused: false, muted: false, now: Date.now() };
}

function afterCombatAction(run) {
  if (run.screen === "combat" && run.combat.over && run.combat.won) {
    sfx.playVictorySound();
    setTimeout(() => {
      if (run.screen === "combat") claimCombatVictory(run);
    }, 650);
  }
}

export function tryPlaySelected(run, ui, targetIndex) {
  if (ui.selected === null) return false;
  const ok = playCard(run, ui.selected, targetIndex);
  if (ok) {
    sfx.playCardSound();
    sfx.playHitSound();
    ui.selected = null;
    afterCombatAction(run);
  }
  return ok;
}

export function selectCard(run, ui, index) {
  if (run.screen !== "combat" || !canPlay(run, index)) return;
  const def = cardDef(run.combat.hand[index]);
  if (def.target === "enemy" && run.combat.enemies.filter((e) => e.hp > 0).length > 1) {
    ui.selected = ui.selected === index ? null : index;
  } else {
    ui.selected = index;
    const firstAlive = run.combat.enemies.findIndex((e) => e.hp > 0);
    tryPlaySelected(run, ui, Math.max(0, firstAlive));
  }
}

export function endTurn(run, ui) {
  if (run.screen !== "combat" || run.combat.over) return;
  ui.selected = null;
  const hpBefore = run.hp;
  endPlayerTurn(run);
  sfx.playTurnSound();
  if (run.hp < hpBefore) sfx.playHitSound();
  if (run.screen === "lose") sfx.playDefeatSound();
  afterCombatAction(run);
}

export function handleClick(run, ui, x, y, restartRun) {
  const region = hitRegions(run)
    .slice()
    .reverse()
    .find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  if (!region) return;
  if (region.id === "mute") {
    ui.muted = !ui.muted;
    sfx.setMuted(ui.muted);
    return;
  }
  if (ui.paused) return;
  switch (region.id) {
    case "start": startRun(run); sfx.playCoinSound(); break;
    case "restart": restartRun(); break;
    case "node": enterNode(run, region.data); sfx.playTurnSound(); break;
    case "card": selectCard(run, ui, region.data); break;
    case "enemy":
      if (ui.selected !== null) tryPlaySelected(run, ui, region.data);
      break;
    case "endTurn": endTurn(run, ui); break;
    case "rewardCard": takeRewardCard(run, region.data); sfx.playCoinSound(); break;
    case "skipReward": takeRewardCard(run, -1); break;
    case "restHeal": restHeal(run); sfx.playCoinSound(); break;
    case "restUpgrade": restUpgrade(run, region.data); sfx.playCoinSound(); break;
    case "shopCard": if (shopBuyCard(run, region.data)) sfx.playCoinSound(); break;
    case "shopRelic": if (shopBuyRelic(run)) sfx.playCoinSound(); break;
    case "shopHeal": if (shopBuyHeal(run)) sfx.playCoinSound(); break;
    case "shopRemove": {
      const idx = run.deck.findIndex((c) => c.id === "lantern_swing" || c.id === "tide_guard");
      if (idx >= 0 && shopRemoveCard(run, idx)) sfx.playCoinSound();
      break;
    }
    case "leaveShop": leaveShop(run); break;
    default: break;
  }
}

export function handleHover(run, ui, x, y) {
  ui.hoverCard = null;
  if (run.screen !== "combat") return;
  const region = hitRegions(run).find(
    (r) => r.id === "card" && x >= r.x && x <= r.x + r.w && y >= r.y - 20 && y <= r.y + r.h,
  );
  if (region) ui.hoverCard = region.data;
}

export function handleKey(run, ui, key, restartRun) {
  if (key === "m" || key === "M") {
    ui.muted = !ui.muted;
    sfx.setMuted(ui.muted);
    return;
  }
  if (key === "Escape") {
    if (ui.selected !== null) ui.selected = null;
    else ui.paused = !ui.paused;
    return;
  }
  if (ui.paused) return;
  if (key === " " || key === "Enter") {
    if (run.screen === "title") startRun(run);
    else if (run.screen === "win" || run.screen === "lose") restartRun();
    else endTurn(run, ui);
    return;
  }
  const num = Number.parseInt(key, 10);
  if (num >= 1 && num <= 9) selectCard(run, ui, num - 1);
}
