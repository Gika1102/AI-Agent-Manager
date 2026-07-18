import { useSyncExternalStore } from "react";

const KEY = "nexus-session";
const EVENT = "nexus-session-change";

export interface Session {
  email: string;
  loggedInAt: string;
}

function read(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

let cached: Session | null = read();

function notify() {
  cached = read();
  window.dispatchEvent(new Event(EVENT));
}

export function login(email: string) {
  localStorage.setItem(
    KEY,
    JSON.stringify({ email, loggedInAt: new Date().toISOString() }),
  );
  notify();
}

export function logout() {
  localStorage.removeItem(KEY);
  notify();
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, () => cached);
}
