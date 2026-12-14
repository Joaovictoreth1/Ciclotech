import { byId } from "./dom.js";

export function initCycle() {
  const preview = byId("cycle-preview", HTMLElement);
  const diagram = byId("cycle-diagram", HTMLImageElement);
  const tools = byId("cycle-tools", HTMLElement);
  const toggle = byId("cycle-toggle", HTMLButtonElement);
  const step = byId("cycle-next", HTMLButtonElement);
  const status = byId("cycle-status", HTMLElement);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const supported = CSS.supports("transform-style", "preserve-3d");
  /** @type {ReturnType<typeof import("./cycle-scene.js").buildCycle> | undefined} */
  let model;
  let revision = 0;
  let loading = false;

  /** @param {string} text */
  function announce(text) {
    status.textContent = text;
  }

  /** @param {string} message */
  function restore(message) {
    revision++;
    loading = false;
    if (document.activeElement === step) toggle.focus();
    model?.stage.remove();
    model = undefined;
    diagram.hidden = false;
    step.hidden = true;
    toggle.setAttribute("aria-pressed", "false");
    announce(message);
  }

  function syncMotion() {
    if (motion.matches || !supported) {
      if (tools.contains(document.activeElement)) preview.focus();
      restore("Ilustração estática.");
      tools.hidden = true;
    } else {
      tools.hidden = false;
    }
  }

  toggle.addEventListener("click", async () => {
    if (model || loading) {
      restore("Ilustração estática.");
      return;
    }
    const request = ++revision;
    loading = true;
    announce("Carregando modelo local.");
    try {
      const { buildCycle } = await import("./cycle-scene.js");
      if (request !== revision) return;
      model = buildCycle(announce);
      preview.append(model.stage);
      model.step(0);
      diagram.hidden = true;
      step.hidden = false;
      toggle.setAttribute("aria-pressed", "true");
    } catch {
      if (request === revision) {
        restore("Modelo indisponível. Ilustração estática.");
      }
    } finally {
      if (request === revision) loading = false;
    }
  });

  step.addEventListener("click", () => model?.step(1));
  motion.addEventListener("change", syncMotion);
  syncMotion();
}
