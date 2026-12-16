import { useState } from "react";
import { useData, actions } from "../lib/store";
import { Link } from "../lib/router";
import { PROJECT_STATUSES, type Project, type ProjectStatus } from "../types";
import { Button, EmptyState, PageHeader, StatusBadge, Tag, toast } from "../components/ui";
import { ProjectForm } from "../components/ProjectForm";
import { checklistProgress, lastActivity, weekSummary } from "../lib/selectors";
import { formatDuration, shortUrl, startOfWeek, timeAgo } from "../lib/utils";
import { cn } from "../utils/cn";

export default function Projects() {
  const data = useData();
  const [filter, setFilter] = useState<ProjectStatus | "all">("all");
  const [showArchived, setShowArchived] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);

  const now = Date.now();
  const week = weekSummary(data, startOfWeek(now), now);
  const archivedCount = data.projects.filter((p) => p.archived).length;

  const list = data.projects
    .filter((p) => p.archived === showArchived)
    .filter((p) => filter === "all" || p.status === filter);

  const counts = (s: ProjectStatus | "all") =>
    data.projects.filter((p) => p.archived === showArchived && (s === "all" || p.status === s)).length;

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle={`${data.projects.filter((p) => !p.archived).length} active · ${archivedCount} archived`}
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            + New project
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {(["all", ...PROJECT_STATUSES] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            aria-pressed={filter === s}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors",
              filter === s
                ? "border-indigo-400 bg-indigo-500/15 text-accent"
                : "border-line text-muted hover:text-fg",
            )}
          >
            {s} <span className="opacity-60">{counts(s)}</span>
          </button>
        ))}
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-muted">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="accent-indigo-500"
          />
          Show archived
        </label>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title={showArchived ? "No archived projects" : data.projects.length ? "No projects match this filter" : "No projects yet"}
          action={
            !showArchived && (
              <Button variant="primary" onClick={() => setCreating(true)}>
                + Create your first project
              </Button>
            )
          }
        >
          {!showArchived && !data.projects.length && "Projects hold your tasks, time logs and launch checklist."}
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const tasks = data.tasks.filter((t) => t.projectId === p.id);
            const open = tasks.filter((t) => t.status !== "done").length;
            const done = tasks.length - open;
            const weekMs = week.byProject.find((x) => x.projectId === p.id)?.ms ?? 0;
            const cl = checklistProgress(data, p.id);
            return (
              <li
                key={p.id}
                className={cn(
                  "flex flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-muted/50",
                  p.archived && "opacity-70",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/projects/${p.id}`} className="min-w-0 text-base font-semibold hover:text-accent">
                    <span className="block truncate">{p.name}</span>
                  </Link>
                  <StatusBadge status={p.status} />
                </div>
                {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{p.description}</p>}

                {p.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {p.tags.map((t) => (
                      <Tag key={t}>{t}</Tag>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  {p.repoUrl && (
                    <a href={p.repoUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                      ⌥ {shortUrl(p.repoUrl)}
                    </a>
                  )}
                  {p.liveUrl && (
                    <a href={p.liveUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                      ↗ {shortUrl(p.liveUrl)}
                    </a>
                  )}
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
                  <div>
                    <dt className="text-muted">Tasks</dt>
                    <dd className="font-medium">
                      {open} open{done ? ` · ${done} done` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">This week</dt>
                    <dd className="font-medium">{formatDuration(weekMs)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Launch</dt>
                    <dd className="font-medium">{cl ? `${cl.done}/${cl.total}` : "–"}</dd>
                  </div>
                </dl>

                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
                  <span>Active {timeAgo(lastActivity(data, p, now), now)}</span>
                  <span className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        actions.archiveProject(p.id, !p.archived);
                        toast(p.archived ? "Project restored" : "Project archived");
                      }}
                    >
                      {p.archived ? "Restore" : "Archive"}
                    </Button>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {creating && <ProjectForm onClose={() => setCreating(false)} />}
      {editing && <ProjectForm project={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
