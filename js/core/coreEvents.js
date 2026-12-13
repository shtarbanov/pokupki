/* Core events: the core announces what changed here, and the interface listens.
   onCoreEvent(name, fn) subscribes; emitCoreEvent(name, data) notifies. Names used:
   "products" (the products changed; data: the store's metadata, { fromCache } for the shared
   database, else undefined), "lists" (the lists or the Frequent list's name changed),
   "categories" (a list's categories changed; data: its id), "connectionLost" (the shared database
   stopped answering; data: its error). */
// @ts-check

/** @type {Record<string, ((data: any) => void)[]>} */
const EVENT_LISTENERS = {};

/** @param {string} name @param {(data: any) => void} fn */
export const onCoreEvent = (name, fn) => {
  (EVENT_LISTENERS[name] || (EVENT_LISTENERS[name] = [])).push(fn);
};

/** @param {string} name @param {any} [data] */
export const emitCoreEvent = (name, data) => {
  for (const fn of EVENT_LISTENERS[name] || []) fn(data);
};
