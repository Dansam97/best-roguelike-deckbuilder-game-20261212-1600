// Enemy roster: drowned clerks and reef creatures, each with an honest
// intent pattern the player can plan around. Intent kinds:
// attack (dmg x hits), defend (block), buff (might), debuff (weak),
// brine (rot on the player), summon-free by design.
export const ENEMY_TYPES = {
  ledger_crab: {
    name: "Ledger Crab", hp: 30, shape: "crab", color: "#ef6a5a",
    pattern: [
      { kind: "attack", dmg: 7, hits: 1 },
      { kind: "defend", block: 8 },
      { kind: "attack", dmg: 5, hits: 2 },
    ],
  },
  ink_eel: {
    name: "Ink Eel", hp: 26, shape: "eel", color: "#7c6bd9",
    pattern: [
      { kind: "debuff", weak: 1 },
      { kind: "attack", dmg: 9, hits: 1 },
      { kind: "attack", dmg: 4, hits: 3 },
    ],
  },
  toll_gull: {
    name: "Toll Gull", hp: 24, shape: "gull", color: "#f2b544",
    pattern: [
      { kind: "attack", dmg: 6, hits: 1 },
      { kind: "attack", dmg: 6, hits: 1 },
      { kind: "buff", might: 2 },
    ],
  },
  brine_wraith: {
    name: "Brine Wraith", hp: 34, shape: "wraith", color: "#57c785",
    pattern: [
      { kind: "brine", brine: 3 },
      { kind: "attack", dmg: 8, hits: 1 },
      { kind: "defend", block: 10 },
    ],
  },
  anchor_ox: {
    name: "Anchor Ox", hp: 52, shape: "ox", color: "#2bb3a3",
    pattern: [
      { kind: "defend", block: 12 },
      { kind: "attack", dmg: 15, hits: 1 },
      { kind: "attack", dmg: 8, hits: 1 },
    ],
  },
  stamp_imp: {
    name: "Stamp Imp", hp: 22, shape: "imp", color: "#e08bb8",
    pattern: [
      { kind: "attack", dmg: 4, hits: 2 },
      { kind: "debuff", weak: 1 },
      { kind: "attack", dmg: 10, hits: 1 },
    ],
  },
  reef_warden: {
    name: "Reef Warden", hp: 46, shape: "warden", color: "#11607e",
    pattern: [
      { kind: "attack", dmg: 11, hits: 1 },
      { kind: "buff", might: 2 },
      { kind: "attack", dmg: 6, hits: 2 },
    ],
  },
  fog_siren: {
    name: "Fog Siren", hp: 38, shape: "siren", color: "#9ad1e8",
    pattern: [
      { kind: "debuff", weak: 2 },
      { kind: "attack", dmg: 12, hits: 1 },
      { kind: "brine", brine: 4 },
    ],
  },
  vault_turtle: {
    name: "Vault Turtle", hp: 58, shape: "turtle", color: "#8a9a5b",
    pattern: [
      { kind: "defend", block: 14 },
      { kind: "attack", dmg: 13, hits: 1 },
      { kind: "defend", block: 8 },
      { kind: "attack", dmg: 7, hits: 2 },
    ],
  },
};

export const BOSS_TYPE = {
  name: "The Drowned Auditor", hp: 150, shape: "auditor", color: "#3d348b",
  pattern: [
    { kind: "attack", dmg: 12, hits: 2 },
    { kind: "debuff", weak: 2 },
    { kind: "attack", dmg: 20, hits: 1 },
    { kind: "defend", block: 18 },
    { kind: "buff", might: 3 },
    { kind: "attack", dmg: 8, hits: 3 },
  ],
};

// Encounter tables by depth: early floors teach intents, later floors
// mix multi-hit, debuff and tanky foes so block/brine plans matter.
export function encounterFor(rng, floor, kind) {
  const early = [["ledger_crab"], ["toll_gull", "stamp_imp"], ["ink_eel"], ["ledger_crab", "toll_gull"]];
  const mid = [
    ["brine_wraith", "stamp_imp"], ["anchor_ox"], ["ink_eel", "toll_gull"],
    ["reef_warden"], ["fog_siren", "ledger_crab"], ["vault_turtle"],
  ];
  const late = [
    ["reef_warden", "ink_eel"], ["anchor_ox", "brine_wraith"],
    ["fog_siren", "reef_warden"], ["vault_turtle", "stamp_imp", "toll_gull"],
    ["anchor_ox", "fog_siren"],
  ];
  const elites = [["reef_warden", "brine_wraith"], ["vault_turtle", "ink_eel"], ["anchor_ox", "stamp_imp"]];
  if (kind === "elite") return rng.pick(elites);
  if (floor <= 2) return rng.pick(early);
  if (floor <= 5) return rng.pick(mid);
  return rng.pick(late);
}

export function intentLabel(intent, might = 0) {
  if (!intent) return "";
  switch (intent.kind) {
    case "attack": return `⚔ ${intent.dmg + might}${intent.hits > 1 ? `×${intent.hits}` : ""}`;
    case "defend": return `⬟ ${intent.block}`;
    case "buff": return `▲ Might +${intent.might}`;
    case "debuff": return `▼ Weak ${intent.weak}`;
    case "brine": return `☣ Brine ${intent.brine}`;
    default: return "?";
  }
}
