import { useState } from "react";
import type { AppData, Project } from "../types";
import { actions } from "../lib/store";
import { Link } from "../lib/router";
import { Button, Card, ProgressBar, inputCls, toast } from "./ui";
import { cn } from "../utils/cn";

export function ProjectChecklist({ data, project }: { data: AppData; project: Project }) {
  const checklist = data.checklists.find((c) => c.projectId === project.id);
  const [draft, setDraft] = useState("");

  if (!checklist) {
    return (
      <Card className="p-4">
        <h2 className="font-semibold">Launch checklist</h2>
        <p className="mt-1 text-sm text-muted">
          Attach your reusable template ({data.template.length} items) to track what's left before launch.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            onClick={() => {
              actions.attachChecklist(project.id);
              toast("Checklist attached");
            }}
            disabled={data.template.length === 0}
          >
            Attach launch checklist
          </Button>
          <Link to="/checklists" className="text-sm text-accent hover:underline">
            Edit template
          </Link>
        </div>
      </Card>
    );
  }

  const done = checklist.items.filter((i) => i.done).length;
  const total = checklist.items.length;
  const have = new Set(checklist.items.map((i) => i.label.trim().toLowerCase()));
  const missing = data.template.filter((t) => !have.has(t.label.trim().toLowerCase())).length;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Launch checklist</h2>
        <span className="text-sm text-muted">
          {done}/{total}
        </span>
      </div>
      <ProgressBar value={total ? done / total : 0} className="mt-2" />
      {total > 0 && done === total && <p className="mt-2 text-sm text-emerald-500">All set. Ready to launch! 🚀</p>}

      <ul className="mt-3 space-y-0.5">
        {checklist.items.map((item) => (
          <li key={item.id} className="group flex items-center gap-2 rounded-md px-1 py-1 hover:bg-raised">
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => actions.toggleChecklistItem(project.id, item.id)}
                className="h-4 w-4 shrink-0 accent-indigo-500"
              />
              <span className={cn("break-words", item.done && "text-muted line-through")}>{item.label}</span>
            </label>
            <button
              type="button"
              aria-label={`Remove ${item.label}`}
              onClick={() => actions.removeChecklistItem(project.id, item.id)}
              className="rounded px-1.5 text-muted opacity-0 hover:text-red-400 focus:opacity-100 group-hover:opacity-100"
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          actions.addChecklistItem(project.id, draft);
          setDraft("");
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a custom item"
          className={inputCls}
          aria-label="Add checklist item"
        />
        <Button type="submit" disabled={!draft.trim()}>
          Add
        </Button>
      </form>

      <div className="mt-3 flex flex-wrap gap-3 text-xs">
        {missing > 0 && (
          <button
            className="text-accent hover:underline"
            onClick={() => {
              actions.attachChecklist(project.id);
              toast(`Added ${missing} new template item${missing > 1 ? "s" : ""}`);
            }}
          >
            Sync {missing} new template item{missing > 1 ? "s" : ""}
          </button>
        )}
        <button className="text-muted hover:text-red-400" onClick={() => actions.detachChecklist(project.id)}>
          Detach checklist
        </button>
      </div>
    </Card>
  );
}
