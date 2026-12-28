"use client";

import { useEffect } from "react";
import { hashTarget } from "@/lib/hash-details";

/** Unfolds the month the URL hash points to, on arrival and on hash change. */
export function OpenHashDetails() {
  useEffect(() => {
    const open = () => {
      const id = hashTarget(window.location.hash);
      const details = id ? document.getElementById(id) : null;
      if (!(details instanceof HTMLDetailsElement)) return;
      details.open = true;
      details.scrollIntoView();
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
