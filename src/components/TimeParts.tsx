import { useState } from "react";
import type { Project, TimeEntry } from "../types";
import { actions } from "../lib/store";
import { formatClock, formatDateTime, formatDuration } from "../lib/utils";
import { Button, inputCls, toast } from "./ui";

export function EntryRow({
  entry,
  project,
  now,
}: {
  entry: TimeEntry;
  project?: Project;
  now: number;
}) {
  const running = entry.endedAt === null;
  const ms = (entry.endedAt ?? now) - entry.startedAt;
  return (
    <li className="flex items-center gap-3 py-2 text-sm">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2">
          {project && <span className="truncate font-medium">{project.name}</span>}
          <span className="text-xs text-muted">{formatDateTime(entry.startedAt)}</span>
        </div>
        {entry.note && <p className="truncate text-xs text-muted">{entry.note}</p>}
      </div>
      <span className="font-mono text-sm tabular-nums">
        {running ? (
          <span className="text-emerald-500">{formatClock(ms)}</span>
        ) : (
          formatDuration(ms)
        )}
      </span>
      {!running && (
        <button
          type="button"
          aria-label="Delete time entry"
          onClick={() => {
            actions.deleteEntry(entry.id);
            toast("Entry deleted");
          }}
          className="rounded p-1 text-muted hover:bg-raised hover:text-red-400"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14" />
          </svg>
        </button>
      )}
    </li>
  );
}

function todayInput(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Log time after the fact. Pass `projectId` to lock it to one project. */
export function ManualEntryForm({
  projectId,
  projects,
}: {
  projectId?: string;
  projects?: Project[];
}) {
  const [pid, setPid] = useState(projectId ?? projects?.[0]?.id ?? "");
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(todayInput());
  const [note, setNote] = useState("");

  const target = projectId ?? pid;

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const m = Number(minutes);
        if (!target || !(m > 0)) return;
        // Entry ends at "now" if today, otherwise at noon on the picked day
        const [y, mo, d] = date.split("-").map(Number);
        const picked = new Date(y, mo - 1, d, 12, 0, 0).getTime();
        const isToday = date === todayInput();
        actions.addManualEntry(target, m, isToday ? Date.now() : picked, note.trim());
        setMinutes("");
        setNote("");
        toast(`Logged ${formatDuration(m * 60000)}`);
      }}
    >
      {!projectId && (
        <label className="min-w-[10rem] flex-1">
          <span className="mb-1 block text-xs text-muted">Project</span>
          <select value={pid} onChange={(e) => setPid(e.target.value)} className={inputCls}>
            {projects?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="w-24">
        <span className="mb-1 block text-xs text-muted">Minutes</span>
        <input
          type="number"
          min={1}
          max={1440}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          className={inputCls}
          placeholder="45"
        />
      </label>
      <label className="w-40">
        <span className="mb-1 block text-xs text-muted">Date</span>
        <input type="date" max={todayInput()} value={date} onChange={(e) => setDate(e.target.value || todayInput())} className={inputCls} />
      </label>
      <label className="min-w-[8rem] flex-1">
        <span className="mb-1 block text-xs text-muted">Note (optional)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder="What did you work on?" />
      </label>
      <Button type="submit" disabled={!target || !(Number(minutes) > 0)}>
        Add
      </Button>
    </form>
  );
}
