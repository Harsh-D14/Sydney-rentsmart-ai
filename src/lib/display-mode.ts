import { useSyncExternalStore } from "react";
import { DARK_QUERY, HIGH_CONTRAST_QUERY, STORAGE_KEY } from "./display-mode-init";

// ---------------------------------------------------------------------------
// Display modes: light, dark and high contrast
//
// What the page looks like is decided by <html data-mode="...">, and the
// colours for each mode are in globals.css. display-mode-init.ts sets the attribute
// before the first paint, so nobody sees a flash of the wrong mode.
// ---------------------------------------------------------------------------

export type DisplayMode = "light" | "dark" | "contrast";
/** What the person picked. "auto" follows the device. */
export type DisplayChoice = "auto" | DisplayMode;

const CHANGE_EVENT = "rentsmart-display";
const DEVICE_QUERIES = [HIGH_CONTRAST_QUERY, DARK_QUERY];

function isMode(value: unknown): value is DisplayMode {
  return value === "light" || value === "dark" || value === "contrast";
}

// The fallback keeps the choice for this visit when storage is blocked
let unsaved: DisplayChoice | null = null;

function readChoice(): DisplayChoice {
  if (unsaved) return unsaved;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isMode(saved) ? saved : "auto";
  } catch {
    return "auto";
  }
}

function deviceMode(): DisplayMode {
  if (matchMedia(HIGH_CONTRAST_QUERY).matches) return "contrast";
  return matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function apply() {
  const choice = readChoice();
  document.documentElement.dataset.mode = choice === "auto" ? deviceMode() : choice;
}

export function setDisplayChoice(choice: DisplayChoice) {
  try {
    localStorage.setItem(STORAGE_KEY, choice);
    unsaved = null;
  } catch {
    unsaved = choice;
  }
  apply();
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  const update = () => {
    apply();
    onChange();
  };
  const queries = DEVICE_QUERIES.map((q) => matchMedia(q));
  queries.forEach((q) => q.addEventListener("change", update)); // device switched
  window.addEventListener("storage", update); // changed in another tab
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    queries.forEach((q) => q.removeEventListener("change", update));
    window.removeEventListener("storage", update);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

const readMode = (): DisplayMode => {
  const mode = document.documentElement.dataset.mode;
  return isMode(mode) ? mode : "light";
};

/** The mode on screen now. "light" on the server and for the first render. */
export function useDisplayMode(): DisplayMode {
  return useSyncExternalStore(subscribe, readMode, () => "light");
}

export function useDisplayChoice(): DisplayChoice {
  return useSyncExternalStore(subscribe, readChoice, () => "auto");
}
