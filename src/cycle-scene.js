import "./cycle-scene.css";
import { cycle, stepCycle } from "./cycle-model.js";

/** @param {(text: string) => void} announce */
export function buildCycle(announce) {
  const stage = document.createElement("div");
  stage.className = "cycle-stage";
  stage.setAttribute("aria-hidden", "true");
  const board = document.createElement("div");
  board.className = "cycle-board";
  stage.append(board);

  const modules = cycle.map(({ shape }) => {
    const module = document.createElement("div");
    module.className = "cycle-module " + shape;
    for (const side of ["top", "front", "right", "back", "left"]) {
      const face = document.createElement("span");
      face.className = "cycle-face " + side;
      module.append(face);
    }
    board.append(module);
    return module;
  });
  let index = 0;

  /** @param {number} direction */
  function step(direction) {
    index = stepCycle(index, direction);
    modules.forEach((module, position) =>
      module.classList.toggle("cycle-active", position === index),
    );
    const { name, detail } = cycle[index];
    announce(`${index + 1}/${cycle.length} · ${name}. ${detail}`);
  }

  return { stage, step };
}
