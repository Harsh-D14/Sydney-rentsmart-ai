"use client";

import { useEffect, useRef, useState } from "react";
import { Contrast } from "lucide-react";
import { setDisplayChoice, useDisplayChoice, type DisplayChoice } from "@/lib/display-mode";

const CHOICES: { value: DisplayChoice; label: string; swatch: string }[] = [
  { value: "auto", label: "Match my device", swatch: "linear-gradient(90deg,#e9eef2 50%,#14202b 50%)" },
  { value: "light", label: "Light", swatch: "#e9eef2" },
  { value: "dark", label: "Dark", swatch: "#14202b" },
  { value: "contrast", label: "High contrast", swatch: "linear-gradient(90deg,#000 50%,#fff 50%)" },
];

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60";

export default function DisplaySwitch() {
  const choice = useDisplayChoice();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onMenuKeyDown(e: React.KeyboardEvent) {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => {
      e.preventDefault();
      items[(i + items.length) % items.length]?.focus();
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Display: light, dark or high contrast"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10 ${FOCUS_RING}`}
      >
        <Contrast className="h-4 w-4 [&_path]:fill-current" aria-hidden="true" />
        <span className="hidden sm:inline">Display</span>
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Display"
          onKeyDown={onMenuKeyDown}
          className="absolute top-full right-0 mt-1.5 w-54 rounded-2xl border border-slate-200 bg-card p-1.5"
        >
          {CHOICES.map((c) => (
            <button
              key={c.value}
              type="button"
              role="menuitemradio"
              aria-checked={choice === c.value}
              tabIndex={-1}
              onClick={() => {
                setDisplayChoice(c.value);
                close();
              }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[15px] ${FOCUS_RING} ${
                choice === c.value
                  ? "bg-solid font-bold text-on-solid"
                  : "text-primary hover:bg-primary/10"
              }`}
            >
              <span
                className="h-4.5 w-4.5 shrink-0 rounded-full border-2 border-[#8899a8]"
                style={{ background: c.swatch }}
                aria-hidden="true"
              />
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
