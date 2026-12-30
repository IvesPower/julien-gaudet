"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** False on the server and until the page reacts to clicks. */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
