"use client";

import { useLayoutEffect, type RefObject } from "react";

type Align = "stretch" | "end";

const GAP = 6;
const MARGIN = 8;

function place(trigger: HTMLElement | null, panel: HTMLElement | null, align: Align) {
  if (!trigger || !panel) return;
  const anchor = trigger.getBoundingClientRect();
  const height = panel.offsetHeight;
  if (align === "stretch") {
    panel.style.left = `${anchor.left}px`;
    panel.style.width = `${anchor.width}px`;
  } else {
    panel.style.right = `${document.documentElement.clientWidth - anchor.right}px`;
  }
  const fitsBelow = anchor.bottom + GAP + height + MARGIN <= window.innerHeight;
  const fitsAbove = anchor.top >= height + GAP + MARGIN;
  panel.style.top = `${fitsBelow || !fitsAbove ? anchor.bottom + GAP : anchor.top - GAP - height}px`;
}

/** Ubica un desplegable `fixed` junto a su botón, para que no lo recorte la tabla que lo contiene. */
export function useAnchored(open: boolean, trigger: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>, align: Align) {
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => place(trigger.current, panel.current, align);
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, trigger, panel, align]);
}
