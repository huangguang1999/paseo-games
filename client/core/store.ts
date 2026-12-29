import { useSyncExternalStore } from "react";

/** A value that says when it changes. */
export interface Readable<Value> {
  read(): Value;
  subscribe(listener: () => void): () => void;
}

export function createStore<Value>(value: Value): Readable<Value> & { write(next: Value): void } {
  const listeners = new Set<() => void>();
  return {
    read: () => value,
    write(next) {
      value = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

export const useStore = <Value>({ read, subscribe }: Readable<Value>): Value => useSyncExternalStore(subscribe, read, read);
