// Tidebound Ledger — shared constants: canvas size, palette, run tuning.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GAME_TITLE = "Tidebound Ledger";
export const GAME_TAGLINE = "A lighthouse keeper's roguelike deckbuilder";

export const PALETTE = {
  deepSea: "#0b3550",
  sea: "#11607e",
  foam: "#bfeef2",
  sand: "#f4dfae",
  parchment: "#fff6dd",
  ink: "#17303f",
  gold: "#f2b544",
  coral: "#ef6a5a",
  teal: "#2bb3a3",
  violet: "#7c6bd9",
  brine: "#57c785",
  cardAttack: "#f6c9a0",
  cardSkill: "#b7e3d8",
  cardPower: "#d9c8f5",
};

export const RUN_TUNING = {
  playerMaxHp: 88,
  energyPerTurn: 3,
  handSize: 5,
  floors: 8, // regular floors, then the boss floor
  startGold: 60,
};

export const NODE_KINDS = {
  battle: { icon: "⚔", label: "Battle", color: "#ef6a5a" },
  elite: { icon: "★", label: "Elite", color: "#f2b544" },
  rest: { icon: "♥", label: "Rest", color: "#57c785" },
  shop: { icon: "◈", label: "Shop", color: "#2bb3a3" },
  boss: { icon: "♛", label: "Boss", color: "#7c6bd9" },
};
