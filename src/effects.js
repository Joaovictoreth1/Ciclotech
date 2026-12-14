import { byId } from "./dom.js";

export function initEffects() {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(pointer: fine)");
  const dot = byId("cursor-dot", HTMLElement);
  const ring = byId("cursor-ring", HTMLElement);
  const scene = byId("diagram-scene", HTMLElement);
  const card = byId("diagram-card", HTMLElement);
  let pointerFrame = 0;

  document.addEventListener(
    "pointermove",
    (event) => {
      if (
        !finePointer.matches ||
        motion.matches ||
        event.pointerType !== "mouse"
      ) {
        return;
      }
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        document.body.classList.add("custom-cursor-active");
        document.body.classList.toggle(
          "magnetic-hover",
          event.target instanceof Element &&
            !!event.target.closest(".interactive, a, button, input, label"),
        );
        for (const cursor of [dot, ring]) {
          cursor.style.left = event.clientX + "px";
          cursor.style.top = event.clientY + "px";
        }
      });
    },
    { passive: true },
  );
  const resetPointer = () => {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    document.body.classList.remove("custom-cursor-active", "magnetic-hover");
    card.style.removeProperty("transform");
  };
  document.documentElement.addEventListener("pointerleave", resetPointer);
  window.addEventListener("blur", resetPointer);
  finePointer.addEventListener("change", resetPointer);
  motion.addEventListener("change", resetPointer);
  scene.addEventListener(
    "pointermove",
    (event) => {
      if (!finePointer.matches || motion.matches) return;
      const bounds = scene.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 10;
      const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * -10;
      card.style.transform = `rotateX(${y}deg) rotateY(${x}deg)`;
    },
    { passive: true },
  );
  scene.addEventListener("pointerleave", () =>
    card.style.removeProperty("transform"),
  );
}
