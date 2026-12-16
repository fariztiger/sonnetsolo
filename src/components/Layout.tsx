import type { ReactNode } from "react";
import { Link, type Route } from "../lib/router";
import { actions, useData } from "../lib/store";
import { runningEntry } from "../lib/selectors";
import { formatClock } from "../lib/utils";
import { Button, Kbd, useNow } from "./ui";
import { cn } from "../utils/cn";

const icons: Record<string, string> = {
  dashboard: "M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10",
  projects: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z",
  inbox: "M3 13l3-8h12l3 8v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM3 13h5l1 3h6l1-3h5",
  time: "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  checklists: "M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h9",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
};

export const NAV: { key: Route["name"]; to: string; label: string; hotkey: string }[] = [
  { key: "dashboard", to: "/", label: "Dashboard", hotkey: "1" },
  { key: "projects", to: "/projects", label: "Projects", hotkey: "2" },
  { key: "inbox", to: "/inbox", label: "Inbox", hotkey: "3" },
  { key: "time", to: "/time", label: "Time", hotkey: "4" },
  { key: "checklists", to: "/checklists", label: "Checklists", hotkey: "5" },
  { key: "settings", to: "/settings", label: "Settings", hotkey: "6" },
];

function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      className={cn("h-5 w-5 shrink-0", className)}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={icons[name]} />
    </svg>
  );
}

function RunningTimer() {
  const data = useData();
  const running = runningEntry(data);
  const now = useNow(!!running);
  if (!running) return null;
  const project = data.projects.find((p) => p.id === running.projectId);
  return (
    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3">
      <div className="flex items-center gap-2 text-xs font-medium text-emerald-500">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
        Tracking
      </div>
      <Link to={`/projects/${running.projectId}`} className="mt-1 block truncate text-sm font-medium hover:underline">
        {project?.name ?? "Project"}
      </Link>
      <div className="mt-1 flex items-center justify-between">
        <span className="font-mono text-lg tabular-nums">{formatClock(now - running.startedAt)}</span>
        <Button size="sm" variant="danger" onClick={() => actions.stopTimer()}>
          Stop
        </Button>
      </div>
    </div>
  );
}

export function Layout({
  route,
  onCapture,
  onHelp,
  inboxCount,
  children,
}: {
  route: Route;
  onCapture: () => void;
  onHelp: () => void;
  inboxCount: number;
  children: ReactNode;
}) {
  const activeKey = route.name === "project" ? "projects" : route.name;
  return (
    <div className="min-h-screen md:pl-60">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col gap-4 border-r border-line bg-surface p-4 md:flex">
        <Link to="/" className="flex items-center gap-2.5 px-1 py-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white">
            S
          </span>
          <span className="font-semibold tracking-tight">Solo Dev Hub</span>
        </Link>

        <Button variant="primary" onClick={onCapture} className="justify-between">
          <span>Quick capture</span>
          <span className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">N</span>
        </Button>

        <nav aria-label="Main" className="flex flex-col gap-0.5">
          {NAV.map((n) => (
            <Link
              key={n.key}
              to={n.to}
              aria-current={activeKey === n.key ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                activeKey === n.key ? "bg-raised text-fg" : "text-muted hover:bg-raised/60 hover:text-fg",
              )}
            >
              <Icon name={n.key} />
              <span className="flex-1">{n.label}</span>
              {n.key === "inbox" && inboxCount > 0 && (
                <span className="rounded-full bg-indigo-500 px-1.5 text-[10px] font-semibold text-white">{inboxCount}</span>
              )}
              <Kbd>{n.hotkey}</Kbd>
            </Link>
          ))}
        </nav>

        <div className="mt-auto space-y-3">
          <RunningTimer />
          <button onClick={onHelp} className="flex w-full items-center gap-2 px-1 text-xs text-muted hover:text-fg">
            <Kbd>?</Kbd> Keyboard shortcuts
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/90 px-4 py-2.5 backdrop-blur md:hidden">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-bold text-white">
            S
          </span>
          <span className="font-semibold">Solo Dev Hub</span>
        </Link>
        <Button size="sm" variant="primary" onClick={onCapture}>
          + Capture
        </Button>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 md:px-8 md:pb-10 md:pt-8">
        <div className="mb-4 md:hidden">
          <RunningTimer />
        </div>
        {children}
      </main>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-surface/95 backdrop-blur md:hidden"
      >
        {NAV.map((n) => (
          <Link
            key={n.key}
            to={n.to}
            aria-current={activeKey === n.key ? "page" : undefined}
            className={cn(
              "relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium",
              activeKey === n.key ? "text-accent" : "text-muted",
            )}
          >
            <Icon name={n.key} className="h-5 w-5" />
            {n.label}
            {n.key === "inbox" && inboxCount > 0 && (
              <span className="absolute right-3 top-1 h-2 w-2 rounded-full bg-indigo-500" />
            )}
          </Link>
        ))}
      </nav>
    </div>
  );
}
