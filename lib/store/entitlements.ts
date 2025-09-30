/* Simple in-memory entitlement store. Replace with DB/Redis in production. */

type Entitlement = {
  readingId: string;
  createdAt: number;
  transactionId?: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __ENTITLEMENTS__: Map<string, Entitlement> | undefined;
}

const store: Map<string, Entitlement> = global.__ENTITLEMENTS__ || new Map();
if (!global.__ENTITLEMENTS__) {
  global.__ENTITLEMENTS__ = store;
}

export function upsertEntitlement(readingId: string, transactionId?: string): void {
  const existing = store.get(readingId);
  store.set(readingId, {
    readingId,
    createdAt: existing?.createdAt ?? Date.now(),
    transactionId: transactionId || existing?.transactionId,
  });
}

export function hasEntitlement(readingId: string): boolean {
  return store.has(readingId);
}

export function removeEntitlement(readingId: string): void {
  store.delete(readingId);
}

export function getAllEntitlements(): Entitlement[] {
  return Array.from(store.values());
}


