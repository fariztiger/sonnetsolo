import type { ReactNode } from "react";
import { actions, useData } from "../lib/store";
import { Link } from "../lib/router";
import { Button, Card, EmptyState, KindBadge, PageHeader, StatusBadge, toast, useNow } from "../components/ui";
import {
  STALE_DAYS,
  activeProjects,
  needsAttention,
  openTaskCount,
  runningEntry,
  weekSummary,
} from "../lib/selectors";
import { formatDuration, formatHours, startOfWeek, timeAgo } from "../lib/utils";
import { cn } from "../utils/cn";

function Stat({
  label,
  value,
  sub,
  to,
  tone,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  to: string;
  tone?: "warn";
}) {
  return (
    <Link
      to={to}
      className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-muted/50"
    >
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className={cn("mt-1 text-3xl font-semibold tabular-nums", tone === "warn" && "text-amber-500")}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </Link>
  );
}

export default function Dashboard({ onCapture }: { onCapture: () => void }) {
  const data = useData();
  const running = runningEntry(data);
  const now = useNow(!!running);

  const projects = activeProjects(data);
  const stale = needsAttention(data, now);
  const week = weekSummary(data, startOfWeek(now), now);
  const openTasks = openTaskCount(data);
  const openIdeas = data.ideas.filter((i) => !i.resolution);
  const doing = data.tasks.filter(
    (t) => t.status === "doing" && projects.some((p) => p.id === t.projectId),
  );
  const maxWeek = Math.max(1, ...week.byProject.map((x) => x.ms));

  if (data.projects.length === 0 && data.ideas.length === 0) {
    return (
      <>
        <PageHeader title="Welcome to Solo Dev Hub" subtitle="One place for all your side projects." />
        <EmptyState
          title="Start with your first project"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/projects"
                className="rounded-lg bg-indigo-500 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-400"
              >
                Create a project
              </Link>
              <Button onClick={onCapture}>Capture an idea (N)</Button>
              <Button
                onClick={() => {
                  actions.seedDemo();
                  toast("Sample data loaded");
                }}
              >
                Load sample data
              </Button>
            </div>
          }
        >
          Track tasks on a kanban board, log your hours, capture ideas with one keystroke and keep a launch checklist
          for every project. Everything stays in your browser.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={new Date(now).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
        actions={
          <Button variant="primary" onClick={onCapture}>
            + Capture <span className="rounded bg-white/20 px-1 font-mono text-[10px]">N</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Hours this week" value={formatHours(week.total)} sub={formatDuration(week.total)} to="/time" />
        <Stat label="Open tasks" value={openTasks} sub={`${doing.length} in progress`} to="/projects" />
        <Stat
          label="Needs attention"
          value={stale.length}
          sub={`No activity in ${STALE_DAYS}+ days`}
          to="/projects"
          tone={stale.length ? "warn" : undefined}
        />
        <Stat label="Inbox" value={openIdeas.length} sub="ideas & bugs to triage" to="/inbox" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 font-semibold">Needs attention</h2>
          {stale.length === 0 ? (
            <p className="rounded-lg bg-emerald-500/10 px-3 py-4 text-sm text-emerald-500">
              ✓ All your projects have had activity in the last {STALE_DAYS} days.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {stale.map(({ project, idleDays }) => (
                <li key={project.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <Link to={`/projects/${project.id}`} className="block truncate font-medium hover:text-accent">
                      {project.name}
                    </Link>
                    <p className="text-xs text-amber-500">
                      {idleDays} days since last activity · {openTaskCount(data, project.id)} open tasks
                    </p>
                  </div>
                  <StatusBadge status={project.status} />
                  <Button size="sm" onClick={() => actions.startTimer(project.id)}>
                    ▶ Start
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">This week by project</h2>
            <Link to="/time" className="text-xs text-accent hover:underline">
              Time log
            </Link>
          </div>
          {week.byProject.length === 0 ? (
            <p className="text-sm text-muted">No time logged yet this week. Start a timer from any project.</p>
          ) : (
            <ul className="space-y-3">
              {week.byProject.map(({ projectId, ms }) => {
                const p = data.projects.find((x) => x.id === projectId);
                return (
                  <li key={projectId}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="truncate">{p?.name ?? "Deleted project"}</span>
                      <span className="font-mono text-xs text-muted">{formatDuration(ms)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-raised">
                      <div className="h-full rounded-full bg-indigo-400" style={{ width: `${(ms / maxWeek) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 font-semibold">In progress</h2>
          {doing.length === 0 ? (
            <p className="text-sm text-muted">Nothing in the “Doing” column. Pull a task from Todo.</p>
          ) : (
            <ul className="divide-y divide-line">
              {doing.slice(0, 6).map((t) => {
                const p = data.projects.find((x) => x.id === t.projectId);
                return (
                  <li key={t.id} className="py-2 text-sm">
                    <Link to={`/projects/${t.projectId}`} className="hover:text-accent">
                      {t.title}
                    </Link>
                    <span className="ml-2 text-xs text-muted">{p?.name}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Latest in inbox</h2>
            <Link to="/inbox" className="text-xs text-accent hover:underline">
              View all
            </Link>
          </div>
          {openIdeas.length === 0 ? (
            <p className="text-sm text-muted">
              Inbox zero. Press <kbd className="rounded border border-line bg-raised px-1 font-mono text-xs">N</kbd> anywhere to capture something.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {openIdeas.slice(0, 5).map((i) => (
                <li key={i.id} className="flex items-start gap-2 text-sm">
                  <KindBadge kind={i.kind} />
                  <span className="min-w-0 flex-1 break-words">{i.text}</span>
                  <span className="shrink-0 text-xs text-muted">{timeAgo(i.createdAt, now)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
