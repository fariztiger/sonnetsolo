import { useSyncExternalStore } from "react";
import type {
  AppData,
  IdeaKind,
  Project,
  ProjectInput,
  Task,
  TaskStatus,
  TimeEntry,
} from "../types";
import { STORAGE_KEY, defaultTemplate, emptyData, loadData, saveData } from "./storage";
import { DAY, HOUR, MINUTE, firstLine, normalizeUrl, uid } from "./utils";

/* ---------------- core store ---------------- */

let state: AppData = loadData();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}
function commit(next: AppData) {
  state = next;
  saveData(next);
  emit();
}
function update(fn: (s: AppData) => AppData) {
  commit(fn(state));
}

export const getState = () => state;
export function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
export function useData(): AppData {
  return useSyncExternalStore(subscribe, getState);
}

// Keep multiple tabs in sync
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      state = loadData();
      emit();
    }
  });
}

/* ---------------- helpers ---------------- */

function touch(projects: Project[], id: string, now: number): Project[] {
  return projects.map((p) => (p.id === id ? { ...p, lastActivityAt: now } : p));
}

function cleanTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tags) {
    const v = t.trim();
    if (v && !seen.has(v.toLowerCase())) {
      seen.add(v.toLowerCase());
      out.push(v);
    }
  }
  return out;
}

function stopRunning(entries: TimeEntry[], now: number): TimeEntry[] {
  return entries.map((e) => (e.endedAt === null ? { ...e, endedAt: Math.max(now, e.startedAt) } : e));
}

/* ---------------- actions ---------------- */

export const actions = {
  /* ----- projects ----- */
  addProject(input: ProjectInput): string {
    const now = Date.now();
    const id = uid();
    const project: Project = {
      id,
      name: input.name.trim(),
      description: input.description.trim(),
      status: input.status,
      repoUrl: normalizeUrl(input.repoUrl),
      liveUrl: normalizeUrl(input.liveUrl),
      tags: cleanTags(input.tags),
      archived: false,
      createdAt: now,
      updatedAt: now,
      lastActivityAt: now,
    };
    update((s) => ({ ...s, projects: [project, ...s.projects] }));
    return id;
  },

  updateProject(id: string, patch: Partial<ProjectInput>) {
    const now = Date.now();
    update((s) => ({
      ...s,
      projects: s.projects.map((p) =>
        p.id !== id
          ? p
          : {
              ...p,
              ...patch,
              name: patch.name !== undefined ? patch.name.trim() || p.name : p.name,
              description: patch.description !== undefined ? patch.description.trim() : p.description,
              repoUrl: patch.repoUrl !== undefined ? normalizeUrl(patch.repoUrl) : p.repoUrl,
              liveUrl: patch.liveUrl !== undefined ? normalizeUrl(patch.liveUrl) : p.liveUrl,
              tags: patch.tags !== undefined ? cleanTags(patch.tags) : p.tags,
              updatedAt: now,
              lastActivityAt: now,
            },
      ),
    }));
  },

  archiveProject(id: string, archived: boolean) {
    const now = Date.now();
    update((s) => ({
      ...s,
      projects: s.projects.map((p) =>
        p.id === id ? { ...p, archived, updatedAt: now, lastActivityAt: archived ? p.lastActivityAt : now } : p,
      ),
      // Archiving a project stops its running timer
      timeEntries: archived
        ? s.timeEntries.map((e) =>
            e.projectId === id && e.endedAt === null ? { ...e, endedAt: Math.max(now, e.startedAt) } : e,
          )
        : s.timeEntries,
    }));
  },

  deleteProject(id: string) {
    update((s) => ({
      ...s,
      projects: s.projects.filter((p) => p.id !== id),
      tasks: s.tasks.filter((t) => t.projectId !== id),
      timeEntries: s.timeEntries.filter((e) => e.projectId !== id),
      checklists: s.checklists.filter((c) => c.projectId !== id),
      ideas: s.ideas.map((i) => (i.projectId === id ? { ...i, projectId: null } : i)),
    }));
  },

  /* ----- tasks ----- */
  addTask(projectId: string, title: string, status: TaskStatus = "todo", notes = ""): string {
    const now = Date.now();
    const id = uid();
    const task: Task = {
      id,
      projectId,
      title: title.trim(),
      notes,
      status,
      createdAt: now,
      updatedAt: now,
      completedAt: status === "done" ? now : null,
    };
    update((s) => ({ ...s, tasks: [...s.tasks, task], projects: touch(s.projects, projectId, now) }));
    return id;
  },

  updateTask(id: string, patch: Partial<Pick<Task, "title" | "notes" | "status">>) {
    const now = Date.now();
    update((s) => {
      const existing = s.tasks.find((t) => t.id === id);
      if (!existing) return s;
      const status = patch.status ?? existing.status;
      return {
        ...s,
        tasks: s.tasks.map((t) =>
          t.id !== id
            ? t
            : {
                ...t,
                ...patch,
                title: patch.title !== undefined ? patch.title.trim() || t.title : t.title,
                updatedAt: now,
                completedAt: status === "done" ? (t.status === "done" ? t.completedAt : now) : null,
              },
        ),
        projects: touch(s.projects, existing.projectId, now),
      };
    });
  },

  deleteTask(id: string) {
    const now = Date.now();
    update((s) => {
      const t = s.tasks.find((x) => x.id === id);
      return {
        ...s,
        tasks: s.tasks.filter((x) => x.id !== id),
        projects: t ? touch(s.projects, t.projectId, now) : s.projects,
      };
    });
  },

  /** Move a task to a column, placing it before `beforeId` (or at the end of the board when null). */
  moveTask(id: string, status: TaskStatus, beforeId: string | null) {
    const now = Date.now();
    update((s) => {
      const task = s.tasks.find((t) => t.id === id);
      if (!task || beforeId === id) return s;
      const moved: Task = {
        ...task,
        status,
        updatedAt: now,
        completedAt: status === "done" ? (task.status === "done" ? task.completedAt : now) : null,
      };
      const rest = s.tasks.filter((t) => t.id !== id);
      let idx = beforeId ? rest.findIndex((t) => t.id === beforeId) : -1;
      if (idx === -1) idx = rest.length;
      rest.splice(idx, 0, moved);
      const changed = task.status !== status || rest.some((t, i) => t.id !== s.tasks[i]?.id);
      if (!changed) return s;
      return { ...s, tasks: rest, projects: touch(s.projects, task.projectId, now) };
    });
  },

  /* ----- ideas ----- */
  addIdea(text: string, kind: IdeaKind = "idea", projectId: string | null = null) {
    const t = text.trim();
    if (!t) return;
    update((s) => ({
      ...s,
      ideas: [
        { id: uid(), text: t, kind, projectId, createdAt: Date.now(), resolution: null },
        ...s.ideas,
      ],
    }));
  },

  deleteIdea(id: string) {
    update((s) => ({ ...s, ideas: s.ideas.filter((i) => i.id !== id) }));
  },

  dismissIdea(id: string) {
    update((s) => ({
      ...s,
      ideas: s.ideas.map((i) => (i.id === id ? { ...i, resolution: { type: "dismissed", at: Date.now() } } : i)),
    }));
  },

  reopenIdea(id: string) {
    update((s) => ({ ...s, ideas: s.ideas.map((i) => (i.id === id ? { ...i, resolution: null } : i)) }));
  },

  convertIdeaToTask(ideaId: string, projectId: string): string | null {
    const idea = state.ideas.find((i) => i.id === ideaId);
    if (!idea) return null;
    const lines = idea.text.trim().split("\n");
    const title = firstLine(idea.text);
    const notes = [idea.kind === "bug" ? "Reported as a bug." : "", lines.slice(1).join("\n").trim()]
      .filter(Boolean)
      .join("\n\n");
    const taskId = actions.addTask(projectId, title, "todo", notes);
    update((s) => ({
      ...s,
      ideas: s.ideas.map((i) =>
        i.id === ideaId ? { ...i, resolution: { type: "task", id: taskId, at: Date.now() } } : i,
      ),
    }));
    return taskId;
  },

  convertIdeaToProject(ideaId: string): string | null {
    const idea = state.ideas.find((i) => i.id === ideaId);
    if (!idea) return null;
    const projectId = actions.addProject({
      name: firstLine(idea.text, 60),
      description: idea.text.trim().split("\n").slice(1).join("\n").trim(),
      status: "idea",
      repoUrl: "",
      liveUrl: "",
      tags: [],
    });
    update((s) => ({
      ...s,
      ideas: s.ideas.map((i) =>
        i.id === ideaId ? { ...i, resolution: { type: "project", id: projectId, at: Date.now() } } : i,
      ),
    }));
    return projectId;
  },

  /* ----- time ----- */
  startTimer(projectId: string, note = "") {
    const now = Date.now();
    update((s) => ({
      ...s,
      timeEntries: [
        ...stopRunning(s.timeEntries, now),
        { id: uid(), projectId, startedAt: now, endedAt: null, note },
      ],
      projects: touch(s.projects, projectId, now),
    }));
  },

  stopTimer() {
    const now = Date.now();
    update((s) => {
      const running = s.timeEntries.find((e) => e.endedAt === null);
      if (!running) return s;
      return {
        ...s,
        timeEntries: stopRunning(s.timeEntries, now),
        projects: touch(s.projects, running.projectId, now),
      };
    });
  },

  addManualEntry(projectId: string, minutes: number, endedAt: number, note = "") {
    if (!(minutes > 0)) return;
    const now = Date.now();
    update((s) => ({
      ...s,
      timeEntries: [
        ...s.timeEntries,
        { id: uid(), projectId, startedAt: endedAt - minutes * MINUTE, endedAt, note },
      ],
      projects: touch(s.projects, projectId, now),
    }));
  },

  updateEntryNote(id: string, note: string) {
    update((s) => ({ ...s, timeEntries: s.timeEntries.map((e) => (e.id === id ? { ...e, note } : e)) }));
  },

  deleteEntry(id: string) {
    update((s) => ({ ...s, timeEntries: s.timeEntries.filter((e) => e.id !== id) }));
  },

  /* ----- launch checklist ----- */
  addTemplateItem(label: string) {
    const l = label.trim();
    if (!l) return;
    update((s) => ({ ...s, template: [...s.template, { id: uid(), label: l }] }));
  },
  renameTemplateItem(id: string, label: string) {
    const l = label.trim();
    if (!l) return;
    update((s) => ({ ...s, template: s.template.map((t) => (t.id === id ? { ...t, label: l } : t)) }));
  },
  removeTemplateItem(id: string) {
    update((s) => ({ ...s, template: s.template.filter((t) => t.id !== id) }));
  },
  moveTemplateItem(id: string, dir: -1 | 1) {
    update((s) => {
      const i = s.template.findIndex((t) => t.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= s.template.length) return s;
      const next = [...s.template];
      [next[i], next[j]] = [next[j], next[i]];
      return { ...s, template: next };
    });
  },
  resetTemplate() {
    update((s) => ({ ...s, template: defaultTemplate() }));
  },

  /** Attach the template to a project. If already attached, adds only missing items (by label). */
  attachChecklist(projectId: string) {
    const now = Date.now();
    update((s) => {
      const existing = s.checklists.find((c) => c.projectId === projectId);
      if (!existing) {
        return {
          ...s,
          checklists: [
            ...s.checklists,
            {
              projectId,
              attachedAt: now,
              items: s.template.map((t) => ({ id: uid(), label: t.label, done: false })),
            },
          ],
          projects: touch(s.projects, projectId, now),
        };
      }
      const have = new Set(existing.items.map((i) => i.label.trim().toLowerCase()));
      const missing = s.template
        .filter((t) => !have.has(t.label.trim().toLowerCase()))
        .map((t) => ({ id: uid(), label: t.label, done: false }));
      if (!missing.length) return s;
      return {
        ...s,
        checklists: s.checklists.map((c) =>
          c.projectId === projectId ? { ...c, items: [...c.items, ...missing] } : c,
        ),
      };
    });
  },
  detachChecklist(projectId: string) {
    update((s) => ({ ...s, checklists: s.checklists.filter((c) => c.projectId !== projectId) }));
  },
  toggleChecklistItem(projectId: string, itemId: string) {
    const now = Date.now();
    update((s) => ({
      ...s,
      checklists: s.checklists.map((c) =>
        c.projectId === projectId
          ? { ...c, items: c.items.map((i) => (i.id === itemId ? { ...i, done: !i.done } : i)) }
          : c,
      ),
      projects: touch(s.projects, projectId, now),
    }));
  },
  addChecklistItem(projectId: string, label: string) {
    const l = label.trim();
    if (!l) return;
    update((s) => ({
      ...s,
      checklists: s.checklists.map((c) =>
        c.projectId === projectId ? { ...c, items: [...c.items, { id: uid(), label: l, done: false }] } : c,
      ),
    }));
  },
  removeChecklistItem(projectId: string, itemId: string) {
    update((s) => ({
      ...s,
      checklists: s.checklists.map((c) =>
        c.projectId === projectId ? { ...c, items: c.items.filter((i) => i.id !== itemId) } : c,
      ),
    }));
  },

  /* ----- data ----- */
  replaceAll(data: AppData) {
    commit(data);
  },
  resetAll() {
    commit(emptyData());
  },

  /** Adds a small set of example data so the dashboard has something to show. */
  seedDemo() {
    const now = Date.now();
    const mk = (name: string, status: Project["status"], tags: string[], idleDays: number, description: string): Project => ({
      id: uid(),
      name,
      description,
      status,
      repoUrl: `https://github.com/you/${name.toLowerCase().replace(/\s+/g, "-")}`,
      liveUrl: status === "launched" ? `https://${name.toLowerCase().replace(/\s+/g, "")}.app` : "",
      tags,
      archived: false,
      createdAt: now - 60 * DAY,
      updatedAt: now - idleDays * DAY,
      lastActivityAt: now - idleDays * DAY,
    });
    const a = mk("Pocket Invoice", "building", ["react", "supabase"], 1, "Dead-simple invoicing for freelancers.");
    const b = mk("Habit Garden", "launched", ["svelte", "pwa"], 20, "A habit tracker where streaks grow plants.");
    const c = mk("CLI Notes", "idea", ["rust"], 3, "Markdown notes from the terminal.");
    const task = (p: Project, title: string, status: TaskStatus): Task => ({
      id: uid(),
      projectId: p.id,
      title,
      notes: "",
      status,
      createdAt: now - 5 * DAY,
      updatedAt: now - DAY,
      completedAt: status === "done" ? now - DAY : null,
    });
    const entry = (p: Project, hoursAgo: number, mins: number): TimeEntry => ({
      id: uid(),
      projectId: p.id,
      startedAt: now - hoursAgo * HOUR - mins * MINUTE,
      endedAt: now - hoursAgo * HOUR,
      note: "",
    });
    update((s) => ({
      ...s,
      projects: [a, b, c, ...s.projects],
      tasks: [
        ...s.tasks,
        task(a, "Design invoice PDF layout", "done"),
        task(a, "Stripe payment links", "doing"),
        task(a, "Client portal login", "todo"),
        task(a, "Email reminders for overdue invoices", "todo"),
        task(b, "Fix streak reset at midnight (timezones)", "todo"),
        task(b, "Add dark mode", "todo"),
        task(c, "Pick a name & crate layout", "todo"),
      ],
      timeEntries: [...s.timeEntries, entry(a, 2, 95), entry(a, 20, 60), entry(c, 5, 35)],
      ideas: [
        { id: uid(), text: "Widget showing today's streaks on the home screen", kind: "idea", projectId: b.id, createdAt: now - 2 * DAY, resolution: null },
        { id: uid(), text: "PDF export cuts off long line items", kind: "bug", projectId: a.id, createdAt: now - HOUR, resolution: null },
      ...s.ideas,
      ],
    }));
  },
};
