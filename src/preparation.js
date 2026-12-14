import { byId } from "./dom.js";
import {
  normalizePreparation,
  preparationStatus,
  readPreparation,
  savePreparation,
  storageKey,
} from "./preparation-model.js";

const form = byId("preparation-form", HTMLFormElement);
const status = byId("preparation-status", HTMLElement);
const reset = byId("preparation-reset", HTMLButtonElement);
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
