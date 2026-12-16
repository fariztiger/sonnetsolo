import type {
  AppData,
  ChecklistItem,
  Idea,
  IdeaResolution,
  Project,
  ProjectChecklist,
  ProjectStatus,
  Task,
  TaskStatus,
  TemplateItem,
  TimeEntry,
} from "../types";
import { PROJECT_STATUSES, TASK_STATUSES } from "../types";

export const STORAGE_KEY = "solo-dev-hub:data:v1";

const DEFAULT_TEMPLATE_LABELS = [
  "Buy & connect custom domain",
  "HTTPS / SSL certificate active",
  "Analytics installed (e.g. Plausible, Umami)",
  "Privacy policy page",
  "Terms of service page",
  "Error monitoring (e.g. Sentry)",
  "Uptime monitoring",
  "Automated backups for data",
  "Favicon, title & social/OG preview tags",
  "Custom 404 page",
  "Support / contact email set up",
  "README & license added to repo",
  "Launch post drafted (HN / Reddit / X)",
];

export function defaultTemplate(): TemplateItem[] {
  return DEFAULT_TEMPLATE_LABELS.map((label, i) => ({ id: `tpl-${i}`, label }));
}

export function emptyData(): AppData {
  return {
    version: 1,
    projects: [],
    tasks: [],
    ideas: [],
    timeEntries: [],
    template: defaultTemplate(),
    checklists: [],
  };
}

/* ---------- tolerant coercion helpers (used for load + import) ---------- */

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function normalizeData(raw: unknown): AppData {
  if (!isObj(raw)) throw new Error("File is not a valid Solo Dev Hub backup.");
  // Accept both wrapped ({ app, data }) and bare AppData
  const src = isObj(raw.data) ? raw.data : raw;
  const hasAny = ["projects", "tasks", "ideas", "timeEntries", "template", "checklists"].some(
    (k) => k in src,
  );
  if (!hasAny) throw new Error("No Solo Dev Hub data found in this file.");

  const now = Date.now();

  const projects: Project[] = [];
  for (const p of arr(src.projects)) {
    if (!isObj(p) || typeof p.id !== "string" || !str(p.name)) continue;
    const created = num(p.createdAt, now);
    projects.push({
      id: p.id,
      name: str(p.name),
      description: str(p.description),
      status: PROJECT_STATUSES.includes(p.status as ProjectStatus)
        ? (p.status as ProjectStatus)
        : "idea",
      repoUrl: str(p.repoUrl),
      liveUrl: str(p.liveUrl),
      tags: arr(p.tags).filter((t): t is string => typeof t === "string"),
      archived: p.archived === true,
      createdAt: created,
      updatedAt: num(p.updatedAt, created),
      lastActivityAt: num(p.lastActivityAt, num(p.updatedAt, created)),
    });
  }
  const pids = new Set(projects.map((p) => p.id));

  const tasks: Task[] = [];
  for (const t of arr(src.tasks)) {
    if (!isObj(t) || typeof t.id !== "string" || !pids.has(str(t.projectId)) || !str(t.title))
      continue;
    const created = num(t.createdAt, now);
    const status = TASK_STATUSES.includes(t.status as TaskStatus) ? (t.status as TaskStatus) : "todo";
    tasks.push({
      id: t.id,
      projectId: str(t.projectId),
      title: str(t.title),
      notes: str(t.notes),
      status,
      createdAt: created,
      updatedAt: num(t.updatedAt, created),
      completedAt: status === "done" ? num(t.completedAt, num(t.updatedAt, created)) : null,
    });
  }

  const ideas: Idea[] = [];
  for (const i of arr(src.ideas)) {
    if (!isObj(i) || typeof i.id !== "string" || !str(i.text)) continue;
    let resolution: IdeaResolution | null = null;
    if (isObj(i.resolution)) {
      const r = i.resolution;
      const at = num(r.at, now);
      if (r.type === "task" || r.type === "project") {
        resolution = { type: r.type, id: str(r.id), at };
      } else if (r.type === "dismissed") {
        resolution = { type: "dismissed", at };
      }
    }
    ideas.push({
      id: i.id,
      text: str(i.text),
      kind: i.kind === "bug" ? "bug" : "idea",
      projectId: pids.has(str(i.projectId)) ? str(i.projectId) : null,
      createdAt: num(i.createdAt, now),
      resolution,
    });
  }

  const timeEntries: TimeEntry[] = [];
  let runningSeen = false;
  for (const e of arr(src.timeEntries)) {
    if (!isObj(e) || typeof e.id !== "string" || !pids.has(str(e.projectId))) continue;
    const startedAt = num(e.startedAt, NaN);
    if (!Number.isFinite(startedAt)) continue;
    let endedAt: number | null = typeof e.endedAt === "number" ? e.endedAt : null;
    if (endedAt === null) {
      // Only a single running timer is allowed
      if (runningSeen) endedAt = startedAt;
      runningSeen = true;
    }
    timeEntries.push({
      id: e.id,
      projectId: str(e.projectId),
      startedAt,
      endedAt: endedAt !== null ? Math.max(endedAt, startedAt) : null,
      note: str(e.note),
    });
  }

  const template: TemplateItem[] = isObj(src) && Array.isArray(src.template)
    ? arr(src.template)
        .filter((t): t is Record<string, unknown> => isObj(t) && typeof t.id === "string" && !!str(t.label))
        .map((t) => ({ id: str(t.id), label: str(t.label) }))
    : defaultTemplate();

  const checklists: ProjectChecklist[] = [];
  for (const c of arr(src.checklists)) {
    if (!isObj(c) || !pids.has(str(c.projectId))) continue;
    if (checklists.some((x) => x.projectId === c.projectId)) continue;
    const items: ChecklistItem[] = arr(c.items)
      .filter((i): i is Record<string, unknown> => isObj(i) && typeof i.id === "string" && !!str(i.label))
      .map((i) => ({ id: str(i.id), label: str(i.label), done: i.done === true }));
    checklists.push({ projectId: str(c.projectId), attachedAt: num(c.attachedAt, now), items });
  }

  return { version: 1, projects, tasks, ideas, timeEntries, template, checklists };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return normalizeData(JSON.parse(raw));
  } catch (err) {
    console.error("Failed to load saved data", err);
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("Failed to save data", err);
  }
}

/* ---------- export / import ---------- */

export function exportJson(data: AppData): string {
  return JSON.stringify(
    { app: "solo-dev-hub", version: 1, exportedAt: new Date().toISOString(), data },
    null,
    2,
  );
}

export function downloadBackup(data: AppData): void {
  const blob = new Blob([exportJson(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `solo-dev-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImport(text: string): AppData {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  return normalizeData(json);
}
