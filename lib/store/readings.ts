export type StoredReading = {
  overall: string;
  pastPresentFuture: string;
  energy: string;
  advice: string;
  createdAt: number;
};

declare global {
  // eslint-disable-next-line no-var
  var __READINGS__: Map<string, StoredReading> | undefined;
}

const store: Map<string, StoredReading> = global.__READINGS__ || new Map();
if (!global.__READINGS__) {
  global.__READINGS__ = store;
}

export function getReading(rid: string): StoredReading | undefined {
  return store.get(rid);
}

export function setReading(rid: string, reading: Omit<StoredReading, "createdAt">): void {
  store.set(rid, { ...reading, createdAt: Date.now() });
}


