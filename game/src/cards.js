// Card definitions. Three archetypes that combine into plans:
// Riptide = multi-hit + discard/draw, Brine = stacking rot (damage over
// time), Bulwark = block that turns into damage. `fx` is read by
// applyCardEffect in combat.js; `up` overrides fields when upgraded.
export const CARD_DEFS = {
  // --- starter basics ---
  lantern_swing: { name: "Lantern Swing", cost: 1, type: "attack", target: "enemy", art: "✦", fx: { dmg: 7 }, up: { dmg: 10 } },
  tide_guard: { name: "Tide Guard", cost: 1, type: "skill", target: "self", art: "⬟", fx: { block: 7 }, up: { block: 10 } },
  brine_dart: { name: "Brine Dart", cost: 1, type: "attack", target: "enemy", art: "➶", fx: { dmg: 4, brine: 3 }, up: { dmg: 6, brine: 4 } },
  // --- Riptide: hits, discard, draw, energy ---
  double_ebb: { name: "Double Ebb", cost: 1, type: "attack", target: "enemy", art: "≈", fx: { dmg: 4, hits: 2 }, up: { dmg: 6, hits: 2 } },
  undertow: { name: "Undertow", cost: 2, type: "attack", target: "enemy", art: "↯", fx: { dmg: 14 }, up: { dmg: 19 } },
  riptide_rush: { name: "Riptide Rush", cost: 1, type: "attack", target: "enemy", art: "≋", fx: { dmg: 5, draw: 1 }, up: { dmg: 8, draw: 1 } },
  sift_the_wreck: { name: "Sift the Wreck", cost: 0, type: "skill", target: "self", art: "⌘", fx: { discardDraw: 2 }, up: { discardDraw: 3 } },
  second_wind: { name: "Second Wind", cost: 0, type: "skill", target: "self", art: "☄", fx: { energy: 1 }, up: { energy: 2 } },
  storm_lantern: { name: "Storm Lantern", cost: 2, type: "power", target: "self", art: "☀", fx: { might: 2 }, up: { might: 3 } },
  gale_strikes: { name: "Gale Strikes", cost: 2, type: "attack", target: "enemy", art: "✧", fx: { dmg: 3, hits: 4 }, up: { dmg: 4, hits: 4 } },
  chart_a_course: { name: "Chart a Course", cost: 1, type: "skill", target: "self", art: "✎", fx: { draw: 2 }, up: { draw: 3 } },
  whirlpool: { name: "Whirlpool", cost: 2, type: "attack", target: "all", art: "◎", fx: { dmg: 8 }, up: { dmg: 12 } },
  // --- Brine: rot stacks, weakness, exposure ---
  brine_vial: { name: "Brine Vial", cost: 1, type: "skill", target: "enemy", art: "⚗", fx: { brine: 6 }, up: { brine: 9 } },
  salt_wound: { name: "Salt the Wound", cost: 1, type: "attack", target: "enemy", art: "✚", fx: { dmg: 5, brinePerBrine: 1 }, up: { dmg: 7, brinePerBrine: 1 } },
  corrosive_mist: { name: "Corrosive Mist", cost: 2, type: "skill", target: "all", art: "☁", fx: { brine: 4, weak: 1 }, up: { brine: 6, weak: 1 } },
  expose_reef: { name: "Expose the Reef", cost: 1, type: "skill", target: "enemy", art: "◇", fx: { exposed: 2 }, up: { exposed: 3 } },
  dim_their_lamp: { name: "Dim Their Lamp", cost: 1, type: "skill", target: "enemy", art: "☾", fx: { weak: 2 }, up: { weak: 3 } },
  brine_bloom: { name: "Brine Bloom", cost: 2, type: "power", target: "self", art: "❀", fx: { brineAura: 2 }, up: { brineAura: 3 } },
  rusted_hook: { name: "Rusted Hook", cost: 1, type: "attack", target: "enemy", art: "⚓", fx: { dmg: 6, weak: 1 }, up: { dmg: 9, weak: 1 } },
  tide_of_rot: { name: "Tide of Rot", cost: 3, type: "attack", target: "all", art: "♒", fx: { dmg: 6, brine: 5 }, up: { dmg: 9, brine: 7 } },
  // --- Bulwark: block, then spend it ---
  reef_wall: { name: "Reef Wall", cost: 2, type: "skill", target: "self", art: "▦", fx: { block: 14 }, up: { block: 19 } },
  breakwater: { name: "Breakwater", cost: 1, type: "skill", target: "self", art: "≋", fx: { block: 6, draw: 1 }, up: { block: 9, draw: 1 } },
  shield_bash: { name: "Shield Bash", cost: 1, type: "attack", target: "enemy", art: "⬟", fx: { dmgFromBlock: 1 }, up: { dmgFromBlock: 1, dmg: 4 } },
  barnacle_plate: { name: "Barnacle Plate", cost: 2, type: "power", target: "self", art: "⬢", fx: { plating: 3 }, up: { plating: 5 } },
  hold_the_light: { name: "Hold the Light", cost: 1, type: "skill", target: "self", art: "✦", fx: { block: 5, heal: 3 }, up: { block: 7, heal: 5 } },
  counter_current: { name: "Counter-Current", cost: 2, type: "attack", target: "enemy", art: "↺", fx: { dmg: 9, block: 6 }, up: { dmg: 13, block: 8 } },
  // --- rare finishers / utility ---
  lighthouse_beam: { name: "Lighthouse Beam", cost: 3, type: "attack", target: "enemy", art: "☀", fx: { dmg: 24 }, up: { dmg: 32 } },
  keepers_tea: { name: "Keeper's Tea", cost: 1, type: "skill", target: "self", art: "♨", fx: { heal: 8 }, up: { heal: 12 } },
  foghorn: { name: "Foghorn Blast", cost: 2, type: "attack", target: "all", art: "♪", fx: { dmg: 7, weak: 1 }, up: { dmg: 10, weak: 2 } },
  salvage_rights: { name: "Salvage Rights", cost: 0, type: "skill", target: "self", art: "◈", fx: { gold: 18 }, up: { gold: 28 } },
  moonlit_tide: { name: "Moonlit Tide", cost: 1, type: "skill", target: "self", art: "☾", fx: { energy: 1, draw: 1 }, up: { energy: 1, draw: 2 } },
  anchor_drop: { name: "Anchor Drop", cost: 2, type: "attack", target: "enemy", art: "⚓", fx: { dmg: 12, exposed: 1 }, up: { dmg: 17, exposed: 1 } },
};

export const STARTER_DECK = [
  "lantern_swing", "lantern_swing", "lantern_swing", "lantern_swing",
  "tide_guard", "tide_guard", "tide_guard", "tide_guard",
  "brine_dart", "double_ebb",
];

const STARTER_ONLY = new Set(["lantern_swing", "tide_guard"]);
export const REWARD_POOL = Object.keys(CARD_DEFS).filter((id) => !STARTER_ONLY.has(id));

export function makeCard(id, upgraded = false) {
  return { id, upgraded };
}

export function cardDef(card) {
  return CARD_DEFS[card.id];
}

export function cardFx(card) {
  const def = CARD_DEFS[card.id];
  return card.upgraded && def.up ? { ...def.fx, ...def.up } : def.fx;
}

export function cardName(card) {
  return CARD_DEFS[card.id].name + (card.upgraded ? "+" : "");
}

// Short rules text shown on the card face, built from the effect fields
// so the printed numbers always match what the card actually does.
export function cardText(card) {
  const fx = cardFx(card);
  const parts = [];
  if (fx.dmg) parts.push(`Deal ${fx.dmg}${fx.hits > 1 ? `×${fx.hits}` : ""} damage${CARD_DEFS[card.id].target === "all" ? " to ALL" : ""}.`);
  if (fx.dmgFromBlock) parts.push("Deal damage equal to your Block.");
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.brine) parts.push(`Apply ${fx.brine} Brine${CARD_DEFS[card.id].target === "all" ? " to ALL" : ""}.`);
  if (fx.brinePerBrine) parts.push("Add Brine equal to its Brine.");
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak.`);
  if (fx.exposed) parts.push(`Apply ${fx.exposed} Exposed.`);
  if (fx.might) parts.push(`Gain ${fx.might} Might.`);
  if (fx.plating) parts.push(`Gain ${fx.plating} Block each turn.`);
  if (fx.brineAura) parts.push(`ALL foes gain ${fx.brineAura} Brine each turn.`);
  if (fx.draw) parts.push(`Draw ${fx.draw}.`);
  if (fx.discardDraw) parts.push(`Discard hand, draw ${fx.discardDraw + 2}.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.gold) parts.push(`Gain ${fx.gold} gold.`);
  return parts.join(" ");
}
