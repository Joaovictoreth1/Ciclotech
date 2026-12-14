import { byId } from "./dom.js";
import {
  normalizePreparation,
  preparationStatus,
  preparationText,
  readPreparation,
  savePreparation,
  storageKey,
} from "./preparation-model.js";

const form = byId("preparation-form", HTMLFormElement);
const status = byId("preparation-status", HTMLElement);
const reset = byId("preparation-reset", HTMLButtonElement);
const download = byId("preparation-download", HTMLButtonElement);
const checks = [...form.querySelectorAll('input[type="checkbox"]')].filter(
  (input) => input instanceof HTMLInputElement,
);

/** @returns {Storage | null} */
function localStorageOrNull() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const storage = localStorageOrNull();
let selected = storage ? readPreparation(storage) : [];

/** @param {string} [message] */
function render(message = "") {
  for (const check of checks) check.checked = selected.includes(check.value);
  reset.setAttribute("aria-disabled", String(selected.length === 0));
  status.textContent = [preparationStatus(selected), message]
    .filter(Boolean)
    .join(" ");
}

function save() {
  const saved = storage && savePreparation(storage, selected);
  render(saved ? "" : "Alterações disponíveis só nesta página.");
}

form.addEventListener("change", () => {
  selected = normalizePreparation(
    checks.filter((check) => check.checked).map((check) => check.value),
  );
  save();
});

form.addEventListener("submit", (event) => event.preventDefault());
download.addEventListener("click", () => {
  const steps = checks.map((check) => ({
    id: check.value,
    label: check.labels?.[0]?.textContent.trim().replace(/\s+/g, " ") ?? "",
  }));
  const file = new Blob([preparationText(steps, selected)], {
    type: "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ciclotech-lista-de-preparacao.txt";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});

reset.addEventListener("click", () => {
  if (!selected.length) return;
  selected = [];
  save();
});

window.addEventListener("storage", (event) => {
  if (event.storageArea !== storage || !storage) return;
  if (event.key !== null && event.key !== storageKey) return;
  selected = readPreparation(storage);
  render();
});

render(storage ? "" : "Alterações disponíveis só nesta página.");
form.hidden = false;
