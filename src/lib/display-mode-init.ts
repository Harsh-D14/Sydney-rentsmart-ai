// Kept apart from display-mode.ts because the root layout (a server component)
// needs the script, and that file uses browser-only React hooks.

export const STORAGE_KEY = "rentsmart_display";
export const HIGH_CONTRAST_QUERY = "(prefers-contrast: more)";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Runs in <head>, before anything is drawn. Same rules as apply() in display-mode.ts. */
export const INIT_SCRIPT = `(function(){var c;try{c=localStorage.getItem("${STORAGE_KEY}")}catch(e){}
if(c!=="light"&&c!=="dark"&&c!=="contrast")c=matchMedia("${HIGH_CONTRAST_QUERY}").matches?"contrast":matchMedia("${DARK_QUERY}").matches?"dark":"light";
document.documentElement.setAttribute("data-mode",c)})()`;
