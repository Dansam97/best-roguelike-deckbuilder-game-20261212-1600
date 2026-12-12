// Relics: passive keepsakes from elites, shops and the starting lamp.
// Hooks are read in combat.js / run.js by id.
export const RELIC_DEFS = {
  keepers_lamp: { name: "Keeper's Lamp", icon: "✦", text: "Start each battle with 6 Block." },
  brass_key: { name: "Brass Key", icon: "⚙", text: "+10 Max HP. Heal 10 now." },
  tide_chart: { name: "Tide Chart", icon: "✎", text: "Draw 1 extra card on turn 1." },
  salt_heart: { name: "Salt Heart", icon: "♥", text: "Heal 4 HP after each battle." },
  gull_feather: { name: "Gull Feather", icon: "❧", text: "Gain 1 Energy on turn 1." },
  auditors_seal: { name: "Auditor's Seal", icon: "⬢", text: "Start each battle with 1 Might." },
  brine_flask: { name: "Brine Flask", icon: "⚗", text: "Your Brine deals +1 damage." },
  golden_toll: { name: "Golden Toll", icon: "◈", text: "Gain 50% more gold from battles." },
  reef_charm: { name: "Reef Charm", icon: "◎", text: "Rest sites also upgrade a card." },
};

export function unownedRelics(run) {
  return Object.keys(RELIC_DEFS).filter((id) => !run.relics.includes(id));
}

export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === "brass_key") {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  }
}
