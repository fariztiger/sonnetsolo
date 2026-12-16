import { useState } from "react";
import { actions, useData } from "../lib/store";
import { Link, navigate } from "../lib/router";
import type { Idea } from "../types";
import { Button, EmptyState, Field, KindBadge, Modal, PageHeader, inputCls, toast } from "../components/ui";
import { activeProjects } from "../lib/selectors";
import { timeAgo } from "../lib/utils";
import { cn } from "../utils/cn";

function ConvertToTask({ idea, onClose }: { idea: Idea; onClose: () => void }) {
  const data = useData();
  const projects = activeProjects(data);
  const [projectId, setProjectId] = useState(
    idea.projectId && projects.some((p) => p.id === idea.projectId) ? idea.projectId : (projects[0]?.id ?? ""),
  );
  return (
    <Modal title="Convert to task" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!projectId) return;
          actions.convertIdeaToTask(idea.id, projectId);
          toast("Task added to Todo");
          onClose();
        }}
      >
        <p className="rounded-lg bg-raised p-3 text-sm">{idea.text}</p>
        {projects.length === 0 ? (
          <p className="text-sm text-muted">You need a project first. Convert this to a project instead, or create one.</p>
        ) : (
          <Field label="Add to project (Todo column)">
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={inputCls}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!projectId}>
            Create task
          </Button>
        </div>
      </form>
    </Modal>
  );
}

type Filter = "open" | "resolved" | "all";

export default function Inbox({ onCapture }: { onCapture: () => void }) {
  const data = useData();
  const [filter, setFilter] = useState<Filter>("open");
  const [converting, setConverting] = useState<Idea | null>(null);

  const openCount = data.ideas.filter((i) => !i.resolution).length;
  const list = data.ideas.filter((i) =>
    filter === "all" ? true : filter === "open" ? !i.resolution : !!i.resolution,
  );

  return (
    <>
      <PageHeader
        title="Inbox"
        subtitle={`${openCount} to triage. Press N from anywhere to capture.`}
        actions={
          <Button variant="primary" onClick={onCapture}>
            + Capture <span className="rounded bg-white/20 px-1 font-mono text-[10px]">N</span>
          </Button>
        }
      />

      <div className="mb-4 inline-flex rounded-lg border border-line p-0.5" role="tablist">
        {(["open", "resolved", "all"] as Filter[]).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-md px-3 py-1 text-xs font-medium capitalize",
              filter === f ? "bg-raised text-fg" : "text-muted hover:text-fg",
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState title={filter === "open" ? "Inbox zero 🎉" : "Nothing here"}>
          {filter === "open" ? "Press N to capture a new idea or bug." : "Resolved items show up here."}
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {list.map((idea) => {
            const project = data.projects.find((p) => p.id === idea.projectId);
            const r = idea.resolution;
            return (
              <li key={idea.id} className="rounded-xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <KindBadge kind={idea.kind} />
                  <div className="min-w-0 flex-1">
                    <p className={cn("whitespace-pre-wrap break-words text-sm", r && "text-muted")}>{idea.text}</p>
                    <p className="mt-1 text-xs text-muted">
                      {timeAgo(idea.createdAt)}
                      {project && (
                        <>
                          {" · "}
                          <Link to={`/projects/${project.id}`} className="hover:underline">
                            {project.name}
                          </Link>
                        </>
                      )}
                      {r?.type === "task" && " · converted to task"}
                      {r?.type === "project" && (
                        <>
                          {" · converted to "}
                          {data.projects.some((p) => p.id === r.id) ? (
                            <Link to={`/projects/${r.id}`} className="text-accent hover:underline">
                              project
                            </Link>
                          ) : (
                            "project"
                          )}
                        </>
                      )}
                      {r?.type === "dismissed" && " · dismissed"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {!r ? (
                      <>
                        <Button size="sm" onClick={() => setConverting(idea)}>
                          → Task
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            const id = actions.convertIdeaToProject(idea.id);
                            toast("Project created");
                            if (id) navigate(`/projects/${id}`);
                          }}
                        >
                          → Project
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => actions.dismissIdea(idea.id)}>
                          Dismiss
                        </Button>
                      </>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => actions.reopenIdea(idea.id)}>
                        Reopen
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => actions.deleteIdea(idea.id)} aria-label="Delete">
                      Delete
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {converting && <ConvertToTask idea={converting} onClose={() => setConverting(null)} />}
    </>
  );
}
