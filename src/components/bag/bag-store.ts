"use client";

import { useSyncExternalStore } from "react";
import { EMPTY_BAG, parseBag, type Bag } from "@/lib/bag";

// Keeps the bag in the browser's storage, so it survives closing the browser,
// and keeps every open tab in step with the others.

const STORAGE_KEY = "harbour-cafe:bag:v1";
const listeners = new Set<() => void>();
let current: Bag = EMPTY_BAG;
let loaded = false;

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    current = saved ? parseBag(JSON.parse(saved)) : EMPTY_BAG;
  } catch {
    // Storage can be blocked (some private modes) or hold damaged data: start with an empty bag.
    current = EMPTY_BAG;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      loaded = false; // another tab changed the bag: read it again
      onChange();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Bag {
  load();
  return current;
}

// The server has no bag, so the first render is always empty; the saved bag appears right after.
function getServerSnapshot(): Bag {
  return EMPTY_BAG;
}

export function useBag(): Bag {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function updateBag(change: (bag: Bag) => Bag) {
  load();
  const next = change(current);
  if (next === current) return;
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // If storage is full or blocked, the bag still works until the page is closed.
  }
  listeners.forEach((listener) => listener());
}
