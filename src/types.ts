// Shared data model for Solo Dev Hub. All timestamps are epoch milliseconds.

export type ProjectStatus = "idea" | "building" | "launched" | "paused";
export type TaskStatus = "todo" | "doing" | "done";
export type IdeaKind = "idea" | "bug";

export const PROJECT_STATUSES: ProjectStatus[] = ["idea", "building", "launched", "paused"];
export const TASK_STATUSES: TaskStatus[] = ["todo", "doing", "done"];

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  repoUrl: string;
  liveUrl: string;
  tags: string[];
  archived: boolean;
  createdAt: number;
  updatedAt: number;
  /** Bumped by task changes, timer start/stop, edits. Drives "needs attention". */
  lastActivityAt: number;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  notes: string;
  status: TaskStatus;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
}

export type IdeaResolution =
  | { type: "task"; id: string; at: number }
  | { type: "project"; id: string; at: number }
  | { type: "dismissed"; at: number };

export interface Idea {
  id: string;
  text: string;
  kind: IdeaKind;
  /** Optional project this idea/bug relates to. */
  projectId: string | null;
  createdAt: number;
  resolution: IdeaResolution | null;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  startedAt: number;
  /** null = timer currently running */
  endedAt: number | null;
  note: string;
}

export interface TemplateItem {
  id: string;
  label: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface ProjectChecklist {
  projectId: string;
  attachedAt: number;
  items: ChecklistItem[];
}

export interface AppData {
  version: 1;
  projects: Project[];
  /** Array order = display order inside each column. */
  tasks: Task[];
  ideas: Idea[];
  timeEntries: TimeEntry[];
  template: TemplateItem[];
  checklists: ProjectChecklist[];
}

export type ProjectInput = Pick<
  Project,
  "name" | "description" | "status" | "repoUrl" | "liveUrl" | "tags"
>;
