import { createJSONStorage, type StateStorage } from "zustand/middleware";

const memoryFallback = new Map<string, string>();

const safeStorageBackend: StateStorage = {
  getItem: (name: string): string | null => {
    if (typeof window !== "undefined") {
      try {
        return window.localStorage.getItem(name);
      } catch {
        // Fallback ke memori jika browser memblokir localStorage (Private Mode / iframe)
      }
    }
    return memoryFallback.get(name) ?? null;
  },
  setItem: (name: string, value: string): void => {
    memoryFallback.set(name, value);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // Abaikan QuotaExceededError / SecurityError agar aplikasi tidak crash
      }
    }
  },
  removeItem: (name: string): void => {
    memoryFallback.delete(name);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Abaikan error storage
      }
    }
  },
};

export const safeLocalStorage = createJSONStorage(() => safeStorageBackend);
