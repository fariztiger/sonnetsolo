import { useState } from "react";
import type { AppData, Project } from "../types";
import { actions } from "../lib/store";
import { runningEntry, weekSummary } from "../lib/selectors";
import { formatClock, formatDuration, startOfWeek } from "../lib/utils";
import { Button, Card, inputCls, useNow } from "./ui";
import { EntryRow, ManualEntryForm } from "./TimeParts";

export function ProjectTimer({ data, project }: { data: AppData; project: Project }) {
  const running = runningEntry(data);
  const isRunning = running?.projectId === project.id;
  const now = useNow(isRunning);
  const [note, setNote] = useState("");
  const [showManual, setShowManual] = useState(false);

  const week = weekSummary(data, startOfWeek(now), now);
  const weekMs = week.byProject.find((x) => x.projectId === project.id)?.ms ?? 0;
  const totalMs = data.timeEntries
    .filter((e) => e.projectId === project.id)
    .reduce((s, e) => s + ((e.endedAt ?? now) - e.startedAt), 0);
  const entries = data.timeEntries
    .filter((e) => e.projectId === project.id)
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, 5);

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Time</h2>
        <button className="text-xs text-muted hover:text-fg" onClick={() => setShowManual((v) => !v)}>
          {showManual ? "Hide manual entry" : "+ Log time manually"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="font-mono text-3xl tabular-nums">
          {isRunning && running ? (
            <span className="text-emerald-500">{formatClock(now - running.startedAt)}</span>
          ) : (
            <span className="text-muted">00:00:00</span>
          )}
        </div>
        {isRunning ? (
          <Button variant="danger" onClick={() => actions.stopTimer()}>
            ■ Stop
          </Button>
        ) : (
          <Button
            variant="primary"
            disabled={project.archived}
            onClick={() => {
              actions.startTimer(project.id, note.trim());
              setNote("");
            }}
          >
            ▶ Start timer
          </Button>
        )}
        {!isRunning && (
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional)"
            aria-label="Timer note"
            className={`${inputCls} min-w-0 flex-1`}
          />
        )}
      </div>
      {!isRunning && running && (
        <p className="mt-2 text-xs text-amber-500">Another project's timer is running; starting here will stop it.</p>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-raised p-3">
          <dt className="text-xs text-muted">This week</dt>
          <dd className="mt-0.5 text-lg font-semibold">{formatDuration(weekMs)}</dd>
        </div>
        <div className="rounded-lg bg-raised p-3">
          <dt className="text-xs text-muted">All time</dt>
          <dd className="mt-0.5 text-lg font-semibold">{formatDuration(totalMs)}</dd>
        </div>
      </dl>

      {showManual && (
        <div className="mt-4 border-t border-line pt-4">
          <ManualEntryForm projectId={project.id} />
        </div>
      )}

      {entries.length > 0 && (
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {entries.map((e) => (
            <EntryRow key={e.id} entry={e} now={now} />
          ))}
        </ul>
      )}
    </Card>
  );
}
