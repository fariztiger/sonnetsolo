import { useState } from "react";
import { actions, useData } from "../lib/store";
import { Link, navigate } from "../lib/router";
import { PROJECT_STATUSES, type ProjectStatus } from "../types";
import { Button, ConfirmDialog, EmptyState, StatusBadge, Tag, toast } from "../components/ui";
import { ProjectForm } from "../components/ProjectForm";
import { KanbanBoard } from "../components/KanbanBoard";
import { ProjectTimer } from "../components/ProjectTimer";
import { ProjectChecklist } from "../components/ProjectChecklist";
import { shortUrl } from "../lib/utils";

export default function ProjectDetail({ id }: { id: string }) {
  const data = useData();
  const project = data.projects.find((p) => p.id === id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!project) {
    return (
      <EmptyState
        title="Project not found"
        action={
          <Button onClick={() => navigate("/projects")}>← Back to projects</Button>
        }
      >
        It may have been deleted or the link is wrong.
      </EmptyState>
    );
  }

  const tasks = data.tasks.filter((t) => t.projectId === project.id);
  const related = data.ideas.filter((i) => i.projectId === project.id && !i.resolution);

  return (
    <>
      <Link to="/projects" className="mb-3 inline-block text-sm text-muted hover:text-fg">
        ← Projects
      </Link>

      <header className="mb-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
              <StatusBadge status={project.status} />
              {project.archived && (
                <span className="rounded-full bg-zinc-500/20 px-2 py-0.5 text-[11px] font-semibold text-muted">Archived</span>
              )}
            </div>
            {project.description && <p className="mt-1 max-w-2xl text-sm text-muted">{project.description}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              {project.repoUrl && (
                <a href={project.repoUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                  ⌥ {shortUrl(project.repoUrl)}
                </a>
              )}
              {project.liveUrl && (
                <a href={project.liveUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                  ↗ {shortUrl(project.liveUrl)}
                </a>
              )}
              {project.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Project status"
              value={project.status}
              onChange={(e) => actions.updateProject(project.id, { status: e.target.value as ProjectStatus })}
              className="rounded-lg border border-line bg-raised px-2.5 py-2 text-sm capitalize"
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <Button onClick={() => setEditing(true)}>Edit</Button>
            <Button
              onClick={() => {
                actions.archiveProject(project.id, !project.archived);
                toast(project.archived ? "Project restored" : "Project archived");
                if (!project.archived) navigate("/projects");
              }}
            >
              {project.archived ? "Restore" : "Archive"}
            </Button>
            <Button variant="danger" onClick={() => setDeleting(true)}>
              Delete
            </Button>
          </div>
        </div>
      </header>

      <section aria-label="Task board" className="mb-8">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Task board</h2>
          <span className="text-xs text-muted">Drag cards between columns or use the arrows</span>
        </div>
        <KanbanBoard projectId={project.id} tasks={tasks} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <ProjectTimer data={data} project={project} />
          {related.length > 0 && (
            <section className="rounded-xl border border-line bg-surface p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-semibold">Inbox for this project</h2>
                <Link to="/inbox" className="text-xs text-accent hover:underline">
                  Open inbox
                </Link>
              </div>
              <ul className="space-y-2">
                {related.map((i) => (
                  <li key={i.id} className="flex items-start gap-2 text-sm">
                    <span className="mt-0.5">{i.kind === "bug" ? "🐞" : "💡"}</span>
                    <span className="min-w-0 flex-1 break-words">{i.text}</span>
                    <Button
                      size="sm"
                      onClick={() => {
                        actions.convertIdeaToTask(i.id, project.id);
                        toast("Converted to task");
                      }}
                    >
                      → Task
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <ProjectChecklist data={data} project={project} />
      </div>

      {editing && <ProjectForm project={project} onClose={() => setEditing(false)} />}
      {deleting && (
        <ConfirmDialog
          title="Delete project?"
          message={`“${project.name}” and all its tasks, time entries and checklist will be permanently deleted. Consider archiving instead.`}
          confirmLabel="Delete project"
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            actions.deleteProject(project.id);
            toast("Project deleted");
            navigate("/projects");
          }}
        />
      )}
    </>
  );
}
