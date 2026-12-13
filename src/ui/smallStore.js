/* A small store: a value outside React that any code can change, and that components read with
   its use() hook, drawn again when it changes. The toast and the message window use one, so code
   that is not a component (an import, an export) can show them. */
// @ts-check
import { useSyncExternalStore } from 'react';

/** A store holding `first` at the start. @template T @param {T} first */
export function smallStore(first) {
  let value = first;
  /** @type {Set<() => void>} */
  const listeners = new Set();
  return {
    get: () => value,
    /** @param {T} next */
    set(next) {
      value = next;
      listeners.forEach(listener => listener());
    },
    /** The value, in a component, which is drawn again when it changes. */
    use() {
      return useSyncExternalStore(
        listener => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        () => value
      );
    }
  };
}
