import { useState } from "react";
import type { Task, TaskStatus } from "../types";
import { TASK_STATUSES } from "../types";
import { actions } from "../lib/store";
import { Button, ConfirmDialog, Field, Modal, inputCls, taskStatusLabel } from "./ui";
import { cn } from "../utils/cn";

const columnAccent: Record<TaskStatus, string> = {
  todo: "bg-zinc-400",
  doing: "bg-sky-400",
  done: "bg-emerald-400",
};

function TaskEditor({ task, onClose }: { task: Task; onClose: () => void }) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (confirmDelete) {
    return (
      <ConfirmDialog
        title="Delete task?"
        message={`“${task.title}” will be permanently removed.`}
        confirmLabel="Delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          actions.deleteTask(task.id);
          onClose();
        }}
      />
    );
  }

  return (
    <Modal title="Edit task" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          actions.updateTask(task.id, { title, notes, status });
          onClose();
        }}
      >
        <Field label="Title">
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} required />
        </Field>
        <Field label="Notes">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            className={cn(inputCls, "resize-y")}
            placeholder="Details, links, acceptance criteria…"
          />
        </Field>
        <Field label="Column">
          <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className={inputCls}>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {taskStatusLabel[s]}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex items-center justify-between pt-2">
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Delete
          </Button>
          <div className="flex gap-2">
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary">
              Save
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function AddTask({ status, projectId }: { status: TaskStatus; projectId: string }) {
  const [text, setText] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        actions.addTask(projectId, text, status);
        setText("");
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setText("");
        }}
        placeholder="+ Add task, press Enter"
        aria-label={`Add task to ${taskStatusLabel[status]}`}
        className="w-full rounded-lg border border-transparent bg-transparent px-2.5 py-2 text-sm placeholder:text-muted/70 hover:bg-raised focus:border-indigo-400 focus:bg-raised"
      />
    </form>
  );
}

export function KanbanBoard({ projectId, tasks }: { projectId: string; tasks: Task[] }) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<TaskStatus | null>(null);
  const [beforeId, setBeforeId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Task | null>(null);

  const byCol = (s: TaskStatus) => tasks.filter((t) => t.status === s);

  function endDrag() {
    setDragId(null);
    setOverCol(null);
    setBeforeId(null);
  }

  function drop(col: TaskStatus) {
    if (dragId) actions.moveTask(dragId, col, beforeId);
    endDrag();
  }

  function shift(task: Task, dir: -1 | 1) {
    const i = TASK_STATUSES.indexOf(task.status) + dir;
    if (i < 0 || i >= TASK_STATUSES.length) return;
    actions.moveTask(task.id, TASK_STATUSES[i], null);
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        {TASK_STATUSES.map((col) => {
          const list = byCol(col);
          const isOver = overCol === col && dragId !== null;
          return (
            <div
              key={col}
              data-column={col}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setOverCol(col);
                setBeforeId(null);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setOverCol((c) => (c === col ? null : c));
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                drop(col);
              }}
              className={cn(
                "flex min-h-40 flex-col rounded-xl border bg-surface p-2 transition-colors",
                isOver ? "border-indigo-400/70 bg-indigo-500/5" : "border-line",
              )}
            >
              <div className="mb-2 flex items-center gap-2 px-2 pt-1">
                <span className={cn("h-2 w-2 rounded-full", columnAccent[col])} />
                <h3 className="text-sm font-semibold">{taskStatusLabel[col]}</h3>
                <span className="rounded-full bg-raised px-2 text-xs text-muted">{list.length}</span>
              </div>

              <ul className="flex flex-1 flex-col">
                {list.map((t, idx) => (
                  <li
                    key={t.id}
                    className="pb-2"
                    onDragOver={(e) => {
                      if (!dragId) return;
                      e.preventDefault();
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const upper = e.clientY < rect.top + rect.height / 2;
                      setOverCol(col);
                      setBeforeId(upper ? t.id : (list[idx + 1]?.id ?? null));
                    }}
                  >
                    {isOver && beforeId === t.id && dragId !== t.id && <DropLine />}
                    <div
                      draggable
                      tabIndex={0}
                      role="button"
                      aria-label={`Task: ${t.title}. Press Enter to edit.`}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", t.id);
                        setDragId(t.id);
                      }}
                      onDragEnd={endDrag}
                      onClick={() => setEditing(t)}
                      onKeyDown={(e) => {
                        if (e.target !== e.currentTarget) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setEditing(t);
                        }
                      }}
                      className={cn(
                        "group cursor-grab rounded-lg border border-line bg-raised p-3 text-sm shadow-sm transition hover:border-muted/50 active:cursor-grabbing",
                        dragId === t.id && "opacity-40",
                      )}
                    >
                      <p className={cn("break-words", t.status === "done" && "text-muted line-through")}>{t.title}</p>
                      {t.notes && <p className="mt-1 line-clamp-2 text-xs text-muted">{t.notes}</p>}
                      <div className="mt-2 flex items-center justify-end gap-1 opacity-60 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                        <button
                          type="button"
                          aria-label="Move to previous column"
                          disabled={col === "todo"}
                          onClick={(e) => {
                            e.stopPropagation();
                            shift(t, -1);
                          }}
                          className="rounded px-1.5 py-0.5 text-xs text-muted hover:bg-surface hover:text-fg disabled:opacity-20"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          aria-label="Move to next column"
                          disabled={col === "done"}
                          onClick={(e) => {
                            e.stopPropagation();
                            shift(t, 1);
                          }}
                          className="rounded px-1.5 py-0.5 text-xs text-muted hover:bg-surface hover:text-fg disabled:opacity-20"
                        >
                          →
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
                {isOver && beforeId === null && dragId && <DropLine />}
              </ul>

              <div className="mt-2">
                <AddTask status={col} projectId={projectId} />
              </div>
            </div>
          );
        })}
      </div>
      {editing && <TaskEditor task={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function DropLine() {
  return <div className="my-1 h-0.5 rounded-full bg-indigo-400" aria-hidden />;
}
