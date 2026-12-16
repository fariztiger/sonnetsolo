import type { AppData, Project, TimeEntry } from "../types";
import { DAY, addDays, overlap } from "./utils";

export const STALE_DAYS = 14;

export function activeProjects(d: AppData): Project[] {
  return d.projects.filter((p) => !p.archived);
}

export function runningEntry(d: AppData): TimeEntry | undefined {
  return d.timeEntries.find((e) => e.endedAt === null);
}

export function openTaskCount(d: AppData, projectId?: string): number {
  const live = new Set(activeProjects(d).map((p) => p.id));
  return d.tasks.filter(
    (t) => t.status !== "done" && (projectId ? t.projectId === projectId : live.has(t.projectId)),
  ).length;
}

/** Most recent sign of life for a project (project field or any time entry). */
export function lastActivity(d: AppData, p: Project, now: number): number {
  let last = p.lastActivityAt;
  for (const e of d.timeEntries) {
    if (e.projectId === p.id) last = Math.max(last, e.endedAt ?? now);
  }
  return last;
}

/** Non-archived, non-paused projects with no activity for 14+ days (oldest first). */
export function needsAttention(d: AppData, now: number) {
  return activeProjects(d)
    .filter((p) => p.status !== "paused")
    .map((p) => {
      const last = lastActivity(d, p, now);
      return { project: p, last, idleDays: Math.floor((now - last) / DAY) };
    })
    .filter((x) => x.idleDays >= STALE_DAYS)
    .sort((a, b) => a.last - b.last);
}

export interface WeekSummary {
  total: number;
  byProject: { projectId: string; ms: number }[];
  byDay: number[]; // 7 entries, Mon..Sun
}

export function weekSummary(d: AppData, weekStart: number, now: number): WeekSummary {
  const weekEnd = addDays(weekStart, 7);
  const map = new Map<string, number>();
  const byDay = Array<number>(7).fill(0);
  const dayStarts = Array.from({ length: 8 }, (_, i) => addDays(weekStart, i));
  for (const e of d.timeEntries) {
    const ms = overlap(e, weekStart, weekEnd, now);
    if (ms <= 0) continue;
    map.set(e.projectId, (map.get(e.projectId) ?? 0) + ms);
    for (let i = 0; i < 7; i++) byDay[i] += overlap(e, dayStarts[i], dayStarts[i + 1], now);
  }
  const byProject = [...map.entries()]
    .map(([projectId, ms]) => ({ projectId, ms }))
    .sort((a, b) => b.ms - a.ms);
  return { total: byProject.reduce((s, x) => s + x.ms, 0), byProject, byDay };
}

export function checklistProgress(d: AppData, projectId: string) {
  const c = d.checklists.find((x) => x.projectId === projectId);
  if (!c) return null;
  const done = c.items.filter((i) => i.done).length;
  return { done, total: c.items.length };
}
