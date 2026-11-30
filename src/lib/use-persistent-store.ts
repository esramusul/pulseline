"use client";

import { useCallback, useSyncExternalStore } from "react";

type Updater<T> = T | ((prev: T) => T);

export interface PersistentStore<T> {
  get: () => T;
  getServer: () => T;
  set: (updater: Updater<T>) => void;
  subscribe: (listener: () => void) => () => void;
}

/**
 * A tiny external store backed by browser storage. Reading through
 * `useSyncExternalStore` keeps the static (prerendered) HTML on `serverValue`
 * and switches to the stored value after hydration, without setState-in-effect.
 */
export function createPersistentStore<T>(options: {
  load: () => T;
  save: (value: T) => void;
  serverValue: T;
}): PersistentStore<T> {
  let value: T;
  let loaded = false;
  const listeners = new Set<() => void>();

  const get = () => {
    if (!loaded) {
      value = options.load();
      loaded = true;
    }
    return value;
  };

  return {
    get,
    getServer: () => options.serverValue,
    set(updater) {
      const next =
        typeof updater === "function" ? (updater as (prev: T) => T)(get()) : updater;
      value = next;
      loaded = true;
      options.save(next);
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function usePersistentStore<T>(
  store: PersistentStore<T>
): [T, (updater: Updater<T>) => void] {
  const value = useSyncExternalStore(store.subscribe, store.get, store.getServer);
  const set = useCallback((updater: Updater<T>) => store.set(updater), [store]);
  return [value, set];
}

function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** Live `navigator.onLine` value (assumed online during prerender). */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );
}
