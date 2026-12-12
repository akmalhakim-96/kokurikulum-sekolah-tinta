/**
 * Panggilan Portal Ibu Bapa ke Apps Script (Google Sheet + Drive) dan ke server.ts (AI).
 * Rujuk apps-script/README.md bahagian 5 untuk API.
 */
import { getBackendUrl } from '../sheetsBackend';
import type { AchievementRow, DocumentAnalysis, ParentLinkRow } from './types';
import { currentIdToken } from './googleAuth';

export type Role = 'admin' | 'guru' | 'ibubapa' | 'open' | 'none';

async function callApi<T = any>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const url = getBackendUrl();
  if (!url) throw new Error('Sistem belum disambungkan ke Google Sheet. Sila hubungi pihak sekolah.');
  const idToken = currentIdToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, idToken, ...body }),
  });
  if (!res.ok) throw new Error(`Ralat pelayan (${res.status}).`);
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Ralat tidak diketahui.');
  return json as T;
}

// ---------- Ibu bapa ----------

export interface ParentLinkStatus {
  studentId: string;
  studentName: string;
  kelas: string;
  relation: string;
  status: string; // MENUNGGU PENGESAHAN | AKTIF | DITOLAK
  registeredAt?: string;
}

export interface ParentData {
  role: Role;
  email: string;
  children: { id: string; name: string; kelas: string; tahap?: string }[];
  links: ParentLinkStatus[];
  achievements: AchievementRow[];
}

export async function getParentData(): Promise<ParentData> {
  const r = await callApi<ParentData>('getParentData');
  return { ...r, children: r.children || [], links: r.links || [], achievements: r.achievements || [] };
}

export async function searchStudents(q: string): Promise<{ id: string; name: string; kelas: string }[]> {
  const r = await callApi<{ results: { id: string; name: string; kelas: string }[] }>('searchStudents', { q });
  return r.results || [];
}

export async function registerParent(p: { studentId: string; parentName: string; relation: string; phone: string }) {
  await callApi('registerParent', p);
}

export interface UploadDoc {
  base64: string;
  fileName: string;
  mimeType: string;
}

export async function submitParentAchievement(row: AchievementRow, certificate: UploadDoc, letter: UploadDoc) {
  return callApi<{ id: string; certificateUrl: string; letterUrl: string }>('submitParentAchievement', {
    row,
    certificate,
    letter,
  });
}

/** Minta server.ts membaca sijil + surat dengan Gemini. Kunci API hanya di pelayan. */
export async function analyseDocuments(p: {
  studentName: string;
  activityName: string;
  certificate: UploadDoc;
  letter: UploadDoc;
}): Promise<DocumentAnalysis> {
  const token = currentIdToken();
  const res = await fetch('/api/semak-dokumen', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
    body: JSON.stringify({
      studentName: p.studentName,
      activityName: p.activityName,
      documents: [
        { kind: 'sijil', mimeType: p.certificate.mimeType, base64: p.certificate.base64 },
        { kind: 'surat', mimeType: p.letter.mimeType, base64: p.letter.base64 },
      ],
    }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Analisis AI tidak tersedia (${res.status}).`);
  }
  return (await res.json()) as DocumentAnalysis;
}

// ---------- Penyelaras ----------

export async function whoami(): Promise<{ role: Role; email: string }> {
  return callApi('whoami');
}

export interface ReviewData {
  links: ParentLinkRow[];
  submissions: AchievementRow[];
}

export async function getReviewData(): Promise<ReviewData> {
  const r = await callApi<{ data: Record<string, any[]> }>('getAll');
  return {
    links: (r.data['IBU BAPA'] || []) as ParentLinkRow[],
    submissions: ((r.data['PENCAPAIAN'] || []) as AchievementRow[]).filter(
      (a) => String(a['SUMBER'] || '').toUpperCase() === 'IBU BAPA',
    ),
  };
}

export async function setLinkStatus(link: ParentLinkRow, status: 'AKTIF' | 'DITOLAK') {
  await callApi('upsertRows', {
    tab: 'IBU BAPA',
    rows: [{ 'EMEL IBU BAPA': link['EMEL IBU BAPA'], 'ID MURID': link['ID MURID'], 'STATUS AKAUN': status }],
  });
}

export async function updateAchievementRow(row: AchievementRow) {
  await callApi('upsertRows', { tab: 'PENCAPAIAN', keys: ['ID BUKTI'], rows: [row] });
}

export async function reviewAchievement(p: {
  id: string;
  status: 'LULUS' | 'DITOLAK';
  score?: number;
  category?: string;
  note?: string;
}) {
  await callApi('reviewAchievement', p);
}
