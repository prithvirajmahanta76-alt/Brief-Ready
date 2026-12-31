import type { AnalysisResult } from '../engine/types';

export interface SavedBriefSummary {
  id: string;
  title: string;
  requestPreview: string;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  evidenceLockPassed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavedBriefRecord {
  id: string;
  title: string;
  analysis: AnalysisResult;
  createdAt: string;
  updatedAt: string;
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch('/api/health');
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchSavedBriefs(): Promise<SavedBriefSummary[]> {
  const res = await fetch('/api/briefs');
  if (!res.ok) throw new Error('Failed to load saved briefs');
  const data = (await res.json()) as { briefs: SavedBriefSummary[] };
  return data.briefs;
}

export async function fetchBriefById(id: string): Promise<SavedBriefRecord> {
  const res = await fetch(`/api/briefs/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error('Failed to load brief');
  return (await res.json()) as SavedBriefRecord;
}

export async function saveNewBrief(
  title: string,
  analysis: AnalysisResult
): Promise<SavedBriefRecord> {
  const res = await fetch('/api/briefs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, analysis }),
  });
  if (!res.ok) throw new Error('Failed to save brief');
  return (await res.json()) as SavedBriefRecord;
}

export async function updateExistingBrief(
  id: string,
  title: string,
  analysis: AnalysisResult
): Promise<SavedBriefRecord> {
  const res = await fetch(`/api/briefs/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, analysis }),
  });
  if (!res.ok) throw new Error('Failed to update brief');
  return (await res.json()) as SavedBriefRecord;
}

export async function removeSavedBrief(id: string): Promise<void> {
  const res = await fetch(`/api/briefs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete brief');
}
