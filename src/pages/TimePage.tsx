import { useState } from "react";
import { actions, useData } from "../lib/store";
import { Link } from "../lib/router";
import { Button, Card, EmptyState, PageHeader, useNow } from "../components/ui";
import { EntryRow, ManualEntryForm } from "../components/TimeParts";
import { activeProjects, runningEntry, weekSummary } from "../lib/selectors";
import { DAY, addDays, formatClock, formatDate, formatDuration, formatHours, overlap, startOfWeek } from "../lib/utils";
import { cn } from "../utils/cn";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function TimePage() {
  const data = useData();
  const running = runningEntry(data);
  const now = useNow(!!running);
  const [offset, setOffset] = useState(0); // weeks back from current

  const thisWeek = startOfWeek(now);
  const weekStart = addDays(thisWeek, -7 * offset);
  const weekEnd = addDays(weekStart, 7);
  const summary = weekSummary(data, weekStart, now);
  const projects = activeProjects(data);
  const maxProject = Math.max(1, ...summary.byProject.map((x) => x.ms));
  const maxDay = Math.max(1, ...summary.byDay);

  const entries = data.timeEntries
    .filter((e) => overlap(e, weekStart, weekEnd, now) > 0)
    .sort((a, b) => b.startedAt - a.startedAt);

  const label =
    offset === 0
      ? "This week"
      : offset === 1
        ? "Last week"
        : `${formatDate(weekStart)} – ${formatDate(weekEnd - DAY)}`;

  if (data.projects.length === 0) {
    return (
      <>
        <PageHeader title="Time" />
        <EmptyState
          title="No projects to track yet"
          action={
            <Link to="/projects" className="rounded-lg bg-indigo-500 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-400">
              Create a project
            </Link>
          }
        >
          Create a project, then start a timer here or from the project page.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Time" subtitle="Start a timer on a project, or log time after the fact." />

      <Card className="mb-6 p-4">
        <h2 className="mb-3 font-semibold">Timer</h2>
        {running && (
          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            <span className="font-medium">{data.projects.find((p) => p.id === running.projectId)?.name}</span>
            <span className="font-mono text-xl tabular-nums text-emerald-500">{formatClock(now - running.startedAt)}</span>
            <Button className="ml-auto" variant="danger" onClick={() => actions.stopTimer()}>
              ■ Stop
            </Button>
          </div>
        )}
        {projects.length === 0 ? (
          <p className="text-sm text-muted">All projects are archived. Restore one to track time.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {projects.map((p) => {
              const active = running?.projectId === p.id;
              return (
                <li key={p.id}>
                  <button
                    onClick={() => (active ? actions.stopTimer() : actions.startTimer(p.id))}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                      active
                        ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-500"
                        : "border-line bg-raised hover:border-muted/60",
                    )}
                  >
                    {active ? "■" : "▶"} {p.name}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Weekly summary</h2>
        <div className="flex items-center gap-1">
          <Button size="sm" aria-label="Previous week" onClick={() => setOffset((o) => o + 1)}>
            ←
          </Button>
          <span className="min-w-32 text-center text-sm">{label}</span>
          <Button size="sm" aria-label="Next week" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - 1))}>
            →
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-4">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-semibold">Hours per project</h3>
            <span className="text-sm text-muted">
              Total <span className="font-semibold text-fg">{formatHours(summary.total)}</span>
            </span>
          </div>
          {summary.byProject.length === 0 ? (
            <p className="text-sm text-muted">No time logged this week.</p>
          ) : (
            <ul className="space-y-3">
              {summary.byProject.map(({ projectId, ms }) => {
                const p = data.projects.find((x) => x.id === projectId);
                return (
                  <li key={projectId}>
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate">{p?.name ?? "Deleted project"}</span>
                      <span className="shrink-0 font-mono text-xs">
                        <span className="font-semibold">{formatHours(ms)}</span>
                        <span className="ml-2 text-muted">{formatDuration(ms)}</span>
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-raised">
                      <div className="h-full rounded-full bg-indigo-400" style={{ width: `${(ms / maxProject) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <h3 className="mb-4 font-semibold">By day</h3>
          <div className="flex h-40 items-end gap-2">
            {summary.byDay.map((ms, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-muted">{ms > 0 ? formatHours(ms) : ""}</span>
                <div
                  className={cn("w-full rounded-t-md", ms > 0 ? "bg-indigo-400" : "bg-raised")}
                  style={{ height: `${Math.max(ms > 0 ? 4 : 2, (ms / maxDay) * 100 * 0.8)}%` }}
                  title={`${DAY_NAMES[i]}: ${formatDuration(ms)}`}
                />
                <span className="text-xs text-muted">{DAY_NAMES[i]}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-4">
        <h3 className="mb-3 font-semibold">Log time manually</h3>
        {projects.length === 0 ? (
          <p className="text-sm text-muted">Restore a project to log time.</p>
        ) : (
          <ManualEntryForm projects={projects} />
        )}
      </Card>

      <Card className="mt-6 p-4">
        <h3 className="mb-1 font-semibold">Entries · {label.toLowerCase()}</h3>
        {entries.length === 0 ? (
          <p className="text-sm text-muted">Nothing logged.</p>
        ) : (
          <ul className="divide-y divide-line">
            {entries.map((e) => (
              <EntryRow key={e.id} entry={e} project={data.projects.find((p) => p.id === e.projectId)} now={now} />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
