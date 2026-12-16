import { useState } from "react";
import { actions, useData } from "../lib/store";
import { Link } from "../lib/router";
import { Button, Card, ConfirmDialog, EmptyState, PageHeader, ProgressBar, inputCls, toast } from "../components/ui";
import { activeProjects, checklistProgress } from "../lib/selectors";

function TemplateRow({ id, label, index, total }: { id: string; label: string; index: number; total: number }) {
  const [value, setValue] = useState(label);
  const commit = () => {
    if (value.trim() && value.trim() !== label) actions.renameTemplateItem(id, value);
    else setValue(label);
  };
  return (
    <li className="flex items-center gap-1.5">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") setValue(label);
        }}
        aria-label={`Template item ${index + 1}`}
        className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2.5 py-1.5 text-sm hover:bg-raised focus:border-indigo-400 focus:bg-raised"
      />
      <Button size="sm" variant="ghost" aria-label="Move up" disabled={index === 0} onClick={() => actions.moveTemplateItem(id, -1)}>
        ↑
      </Button>
      <Button size="sm" variant="ghost" aria-label="Move down" disabled={index === total - 1} onClick={() => actions.moveTemplateItem(id, 1)}>
        ↓
      </Button>
      <Button size="sm" variant="ghost" aria-label="Remove item" onClick={() => actions.removeTemplateItem(id)}>
        ×
      </Button>
    </li>
  );
}

export default function Checklists() {
  const data = useData();
  const [draft, setDraft] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const projects = activeProjects(data);

  return (
    <>
      <PageHeader
        title="Launch checklists"
        subtitle="Edit your reusable template once, attach it to any project. Changes to the template don't touch checklists already attached, but you can sync new items."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Template · {data.template.length} items</h2>
            <Button size="sm" variant="ghost" onClick={() => setConfirmReset(true)}>
              Reset to defaults
            </Button>
          </div>
          <ul className="space-y-0.5">
            {data.template.map((t, i) => (
              <TemplateRow key={t.id} id={t.id} label={t.label} index={i} total={data.template.length} />
            ))}
          </ul>
          {data.template.length === 0 && <p className="py-2 text-sm text-muted">Template is empty. Add your first item below.</p>}
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              actions.addTemplateItem(draft);
              setDraft("");
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add template item, e.g. “Set up cookie banner”"
              className={inputCls}
              aria-label="New template item"
            />
            <Button type="submit" variant="primary" disabled={!draft.trim()}>
              Add
            </Button>
          </form>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 font-semibold">Projects</h2>
          {projects.length === 0 ? (
            <EmptyState title="No projects yet">Create a project to attach this checklist.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {projects.map((p) => {
                const prog = checklistProgress(data, p.id);
                return (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <Link to={`/projects/${p.id}`} className="block truncate text-sm font-medium hover:text-accent">
                        {p.name}
                      </Link>
                      {prog ? (
                        <div className="mt-1.5 flex items-center gap-2">
                          <ProgressBar value={prog.total ? prog.done / prog.total : 0} className="flex-1" />
                          <span className="text-xs text-muted">
                            {prog.done}/{prog.total}
                          </span>
                        </div>
                      ) : (
                        <p className="text-xs text-muted">No checklist attached</p>
                      )}
                    </div>
                    {prog ? (
                      <Link to={`/projects/${p.id}`} className="text-xs text-accent hover:underline">
                        Open
                      </Link>
                    ) : (
                      <Button
                        size="sm"
                        disabled={data.template.length === 0}
                        onClick={() => {
                          actions.attachChecklist(p.id);
                          toast(`Checklist attached to ${p.name}`);
                        }}
                      >
                        Attach
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {confirmReset && (
        <ConfirmDialog
          title="Reset template?"
          message="This replaces your template with the default launch items. Attached project checklists are unaffected."
          confirmLabel="Reset"
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            actions.resetTemplate();
            setConfirmReset(false);
          }}
        />
      )}
    </>
  );
}
