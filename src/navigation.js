import { byId } from "./dom.js";

export function initNavigation() {
  const header = byId("nav-header", HTMLElement);
  const links = Array.from(header.querySelectorAll(".section-nav a"));
  const sections = links.map((link) =>
    byId(link.getAttribute("href")?.slice(1) ?? "", HTMLElement),
  );
  let frame = 0;
  function sync() {
    frame = 0;
    const threshold = header.getBoundingClientRect().bottom + 24;
    let active = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) active = index;
    });
    const atBottom =
      window.scrollY > 0 &&
      Math.ceil(window.scrollY + window.innerHeight) >=
        document.documentElement.scrollHeight;
    if (atBottom) {
      const target = sections.findIndex(
        (section) => "#" + section.id === window.location.hash,
      );
      const top = sections[target]?.getBoundingClientRect().top ?? -1;
      active =
        target >= 0 && top >= 0 && top < window.innerHeight
          ? target
          : sections.length - 1;
    }
    links.forEach((link, index) => {
      if (index === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(sync);
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  sync();

  const loadMap = byId("load-map", HTMLButtonElement);
  loadMap.hidden = false;
  loadMap.addEventListener("click", () => {
    const viewport = loadMap.closest("[data-map-src]");
    const src = viewport?.getAttribute("data-map-src");
    if (!viewport || !src) return;
    const frame = document.createElement("iframe");
    frame.title = "Mapa de São Paulo";
    frame.src = src;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;
    viewport.replaceChildren(frame);
    frame.focus();
  });
}
