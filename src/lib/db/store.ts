import type { DataStore } from "@/lib/db/types";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { MemoryStore } from "@/lib/db/memory";
import { FirestoreStore } from "@/lib/db/firestore";

export type { DataStore } from "@/lib/db/types";

declare global {
  var __divyakalaStore: DataStore | undefined;
}

export function getStore(): DataStore {
  if (globalThis.__divyakalaStore) return globalThis.__divyakalaStore;
  const store = isFirebaseAdminConfigured() ? new FirestoreStore() : new MemoryStore();
  globalThis.__divyakalaStore = store;
  return store;
}
