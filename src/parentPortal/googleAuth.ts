/**
 * Log Masuk Google (Google Identity Services) untuk Portal Ibu Bapa dan Semakan Penyelaras.
 * Token ID (JWT) dihantar ke Apps Script (disahkan melalui tokeninfo) dan ke server.ts.
 *
 * Client ID: VITE_GOOGLE_CLIENT_ID (mesti sama dengan TETAPAN "GOOGLE CLIENT ID" dalam Sheet).
 */
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'tinta_google_id_token';

export interface GoogleUser {
  idToken: string;
  email: string;
  name: string;
  picture?: string;
  exp: number; // saat epoch
}

declare global {
  interface Window {
    google?: any;
  }
}

export function getGoogleClientId(): string {
  return ((import.meta as any).env?.VITE_GOOGLE_CLIENT_ID as string | undefined) || '';
}

function decodeJwt(token: string): Record<string, any> | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(part)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function userFromToken(token: string): GoogleUser | null {
  const p = decodeJwt(token);
  if (!p?.email || !p.exp) return null;
  if (p.exp * 1000 < Date.now() + 60_000) return null; // tamat / hampir tamat
  return { idToken: token, email: String(p.email).toLowerCase(), name: p.name || p.email, picture: p.picture, exp: p.exp };
}

let scriptPromise: Promise<void> | null = null;
function loadGis(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Gagal memuatkan Log Masuk Google.'));
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

const subscribers = new Set<(u: GoogleUser | null) => void>();
let current: GoogleUser | null = (() => {
  try {
    const t = sessionStorage.getItem(STORAGE_KEY);
    return t ? userFromToken(t) : null;
  } catch {
    return null;
  }
})();

function setUser(u: GoogleUser | null) {
  current = u;
  try {
    if (u) sessionStorage.setItem(STORAGE_KEY, u.idToken);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // abaikan
  }
  subscribers.forEach((fn) => fn(u));
}

/** Token semasa, atau null jika tamat (pengguna perlu log masuk semula). */
export function currentIdToken(): string | null {
  if (current && current.exp * 1000 < Date.now() + 60_000) setUser(null);
  return current?.idToken || null;
}

export function signOutGoogle() {
  window.google?.accounts?.id?.disableAutoSelect?.();
  setUser(null);
}

let initialised = false;
async function ensureInit() {
  await loadGis();
  if (initialised) return;
  window.google.accounts.id.initialize({
    client_id: getGoogleClientId(),
    callback: (resp: { credential: string }) => setUser(userFromToken(resp.credential)),
    auto_select: true,
    ux_mode: 'popup',
  });
  initialised = true;
}

/** Lukis butang Log Masuk Google dalam elemen yang diberi. */
export async function renderGoogleButton(el: HTMLElement) {
  await ensureInit();
  window.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'ms' });
  window.google.accounts.id.prompt();
}

export function useGoogleUser(): GoogleUser | null {
  const [u, setU] = useState<GoogleUser | null>(current);
  useEffect(() => {
    subscribers.add(setU);
    return () => {
      subscribers.delete(setU);
    };
  }, []);
  return u;
}
