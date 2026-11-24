import { create } from "zustand";
import type { UserProfile } from "@samido/shared";

const SESSION_HINT_KEY = "samido_session_hint";

function writeSessionHint(active: boolean): void {
  try {
    if (active) {
      window.localStorage.setItem(SESSION_HINT_KEY, "1");
    } else {
      window.localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Abaikan jika storage tidak tersedia
  }
}

export function hasSessionHint(): boolean {
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export interface AuthState {
  accessToken: string | null;
  user: UserProfile | null;
  isBootstrapped: boolean;
  setSession: (accessToken: string, user: UserProfile) => void;
  updateUser: (user: UserProfile) => void;
  clearSession: () => void;
  setBootstrapped: (bootstrapped: boolean) => void;
}

/**
 * Token & profil auth disimpan HANYA di memori (TANPA menyimpan JWT di localStorage/sessionStorage)
 * demi mencegah pencurian token lewat XSS (PRD §8 & DEVELOPMENT_PLAN F4.6).
 */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isBootstrapped: false,
  setSession: (accessToken, user) => {
    writeSessionHint(true);
    set({
      accessToken,
      user,
      isBootstrapped: true,
    });
  },
  updateUser: (user) => set({ user }),
  clearSession: () => {
    writeSessionHint(false);
    set({
      accessToken: null,
      user: null,
      isBootstrapped: true,
    });
  },
  setBootstrapped: (isBootstrapped) => set({ isBootstrapped }),
}));
