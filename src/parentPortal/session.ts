/**
 * Sesi log masuk tanpa Google Cloud (token dicipta oleh apps-script/LogMasuk.gs).
 *   parent : ibu bapa, disahkan dengan No. KP / MyKid anak. Memegang senarai anak.
 *   coord  : penyelaras kokurikulum, disahkan dengan kata laluan.
 *   guru   : app guru, disahkan dengan kod guru sekolah (jika ditetapkan).
 * Token disimpan dalam localStorage pelayar ini sahaja.
 */
import { useEffect, useState } from 'react';

export type SessionKind = 'parent' | 'coord' | 'guru';

export interface SessionStudent {
  id: string;
  name: string;
  kelas: string;
  tahap?: string;
}

export interface Session {
  kind: SessionKind;
  token: string;
  exp: number; // ms epoch
  students: SessionStudent[]; // parent sahaja
}

const KEY: Record<SessionKind, string> = {
  parent: 'tinta_sesi_ibubapa',
  coord: 'tinta_sesi_penyelaras',
  guru: 'tinta_sesi_guru',
};

function load(kind: SessionKind): Session | null {
  try {
    const raw = localStorage.getItem(KEY[kind]);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s?.token || !s.exp || s.exp < Date.now() + 60_000) return null;
    return { ...s, kind, students: s.students || [] };
  } catch {
    return null;
  }
}

const current: Record<SessionKind, Session | null> = { parent: load('parent'), coord: load('coord'), guru: load('guru') };
const subscribers: Record<SessionKind, Set<(s: Session | null) => void>> = {
  parent: new Set(),
  coord: new Set(),
  guru: new Set(),
};

export function setSession(kind: SessionKind, s: Session | null) {
  current[kind] = s;
  try {
    if (s) localStorage.setItem(KEY[kind], JSON.stringify(s));
    else localStorage.removeItem(KEY[kind]);
  } catch {
    // abaikan (mod peribadi)
  }
  subscribers[kind].forEach((fn) => fn(s));
}

/** Token semasa, atau null jika tiada / tamat. */
export function currentToken(kind: SessionKind): string | null {
  const s = current[kind];
  if (s && s.exp < Date.now() + 60_000) {
    setSession(kind, null);
    return null;
  }
  return s?.token || null;
}

export function signOut(kind: SessionKind) {
  setSession(kind, null);
}

export function useSession(kind: SessionKind): Session | null {
  const [s, setS] = useState<Session | null>(current[kind]);
  useEffect(() => {
    subscribers[kind].add(setS);
    return () => {
      subscribers[kind].delete(setS);
    };
  }, [kind]);
  return s;
}
