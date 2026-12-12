// Branching room map: 8 floors of 3-4 rooms, then one boss room.
// Edges only go one floor up, so every path is a real route choice
// (elite for a relic vs rest to heal vs shop to spend gold).
import { RUN_TUNING } from "./config.js";

export function generateRoomMap(rng) {
  const floors = [];
  for (let f = 0; f < RUN_TUNING.floors; f++) {
    const width = f === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let i = 0; i < width; i++) {
      row.push({ id: `f${f}n${i}`, floor: f, index: i, kind: pickKind(rng, f), next: [], visited: false });
    }
    floors.push(row);
  }
  // Guarantee the interesting rooms exist: a shop mid-run, an elite
  // in the back half, and a rest right before the boss.
  floors[3][0].kind = "shop";
  floors[5][floors[5].length - 1].kind = "elite";
  floors[RUN_TUNING.floors - 1].forEach((n) => { n.kind = "rest"; });
  floors[2][floors[2].length - 1].kind = "elite";

  for (let f = 0; f < floors.length - 1; f++) {
    const row = floors[f];
    const above = floors[f + 1];
    row.forEach((node, i) => {
      const t = Math.round((i / Math.max(1, row.length - 1)) * (above.length - 1));
      node.next.push(above[t].id);
      if (rng.chance(0.55)) {
        const alt = above[Math.max(0, Math.min(above.length - 1, t + (rng.chance(0.5) ? 1 : -1)))];
        if (!node.next.includes(alt.id)) node.next.push(alt.id);
      }
    });
    // No orphan rooms: every room above needs an incoming edge.
    above.forEach((node, j) => {
      if (!row.some((n) => n.next.includes(node.id))) {
        const src = row[Math.min(row.length - 1, j)];
        src.next.push(node.id);
      }
    });
  }
  const boss = { id: "boss", floor: RUN_TUNING.floors, index: 0, kind: "boss", next: [], visited: false };
  floors[floors.length - 1].forEach((n) => n.next.push("boss"));
  return { floors, boss };
}

function pickKind(rng, floor) {
  if (floor === 0) return "battle";
  const roll = rng.next();
  if (floor >= 2 && roll < 0.16) return "elite";
  if (roll < 0.30) return "rest";
  if (roll < 0.42) return "shop";
  return "battle";
}

export function allNodes(map) {
  return [...map.floors.flat(), map.boss];
}

export function nodeById(map, id) {
  return allNodes(map).find((n) => n.id === id) || null;
}

// Rooms the player may enter next: floor 0 at run start, otherwise the
// outgoing edges of the room just cleared.
export function reachableNodes(run) {
  if (!run.currentNodeId) return run.map.floors[0];
  const current = nodeById(run.map, run.currentNodeId);
  if (!current) return [];
  return current.next.map((id) => nodeById(run.map, id)).filter(Boolean);
}
