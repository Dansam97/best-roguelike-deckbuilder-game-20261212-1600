// Boot: read ?seed= / ?shot=, wire canvas input, run the draw loop.
import { VIEW_W, VIEW_H } from "./config.js";
import { newRun } from "./run.js";
import { drawGame } from "./render.js";
import { makeUiState, handleClick, handleHover, handleKey } from "./input.js";
import { setupShotScene } from "./shots.js";

const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW_W;
canvas.height = VIEW_H;

let run = params.get("shot")
  ? setupShotScene(params.get("shot"), params.get("seed") || undefined)
  : newRun(params.get("seed") || undefined);
const ui = makeUiState();

function restartRun() {
  run = newRun(undefined);
  ui.selected = null;
  ui.paused = false;
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener("click", (event) => {
  const { x, y } = toGameCoords(event);
  handleClick(run, ui, x, y, restartRun);
});
canvas.addEventListener("mousemove", (event) => {
  const { x, y } = toGameCoords(event);
  handleHover(run, ui, x, y);
});
window.addEventListener("keydown", (event) => {
  if (event.key === " ") event.preventDefault();
  handleKey(run, ui, event.key, restartRun);
});

function frame() {
  ui.now = Date.now();
  if (run.combat) {
    run.combat.floaters = run.combat.floaters.filter((f) => ui.now - f.born < 1400);
  }
  drawGame(ctx, run, ui);
  window.requestAnimationFrame(frame);
}
frame();
