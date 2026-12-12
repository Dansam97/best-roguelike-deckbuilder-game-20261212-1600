// Deterministic screenshot scenes (?shot=cover|map|reward|win).
// Each scene plays the real rules forward with the autopilot until it
// reaches the state being photographed — no mocked-up HUD numbers.
import {
  newRun, startRun, enterNode, claimCombatVictory, takeRewardCard,
  restHeal, leaveShop, autopilotCombatTurn, autopilotChooseNode,
} from "./run.js";
import { playCard, canPlay } from "./combat.js";
import { cardDef } from "./cards.js";

function stepAutopilot(run) {
  if (run.screen === "map") {
    const node = autopilotChooseNode(run);
    if (node) enterNode(run, node.id);
  } else if (run.screen === "combat") {
    autopilotCombatTurn(run);
    if (run.combat.over && run.combat.won) claimCombatVictory(run);
    else if (run.hp <= 0) run.screen = "lose";
  } else if (run.screen === "reward") {
    takeRewardCard(run, 0);
  } else if (run.screen === "rest") {
    restHeal(run);
  } else if (run.screen === "shop") {
    leaveShop(run);
  }
}

function advanceUntil(run, predicate, maxSteps = 400) {
  let steps = 0;
  while (!predicate(run) && steps++ < maxSteps) {
    if (run.screen === "win" || run.screen === "lose") break;
    stepAutopilot(run);
  }
  return run;
}

const SHOT_SEEDS = { cover: "tide-30", map: "shot-map", reward: "shot-reward", win: "seed-2" };

export function setupShotScene(name, seed) {
  const run = newRun(seed || SHOT_SEEDS[name] || `shot-${name}`);
  startRun(run);
  if (name === "cover") {
    // Mid-run fight: several rooms cleared, deck grown, 2-3 foes with
    // intents up, then play one 1-cost card so energy reads 2/3 and
    // the discard counter is non-zero.
    advanceUntil(run, (r) =>
      r.screen === "combat" && r.floor >= 3 &&
      r.combat.enemies.filter((e) => e.hp > 0).length >= 2);
    const c = run.combat;
    if (c) {
      const idx = c.hand.findIndex((card, i) => canPlay(run, i) && cardDef(card).cost === 1);
      if (idx >= 0) {
        const target = c.enemies.findIndex((e) => e.hp > 0);
        playCard(run, idx, Math.max(0, target));
      }
      c.floaters = [];
    }
  } else if (name === "map") {
    advanceUntil(run, (r) => r.screen === "map" && r.floor >= 3);
  } else if (name === "reward") {
    advanceUntil(run, (r) => r.screen === "reward" && r.floor >= 2);
  } else if (name === "win") {
    advanceUntil(run, (r) => r.screen === "win" || r.screen === "lose", 800);
  }
  return run;
}
