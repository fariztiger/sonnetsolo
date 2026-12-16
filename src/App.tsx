import { useEffect, useState } from "react";
import { Layout, NAV } from "./components/Layout";
import { QuickCapture } from "./components/QuickCapture";
import { Kbd, Modal, Toaster } from "./components/ui";
import { navigate, useRoute } from "./lib/router";
import { useData } from "./lib/store";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Inbox from "./pages/Inbox";
import TimePage from "./pages/TimePage";
import Checklists from "./pages/Checklists";
import Settings from "./pages/Settings";

function isTyping(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

const SHORTCUTS: [string, string][] = [
  ["N", "Quick capture an idea or bug"],
  ["1 – 6", "Go to Dashboard, Projects, Inbox, Time, Checklists, Settings"],
  ["?", "Show this help"],
  ["Esc", "Close dialogs"],
  ["Enter", "Save in capture / add-task boxes"],
  ["Ctrl + Enter", "Save capture and add another"],
  ["Tab · Enter", "Focus a task card, then Enter to edit it; use its arrow buttons to move columns"],
];

export default function App() {
  const route = useRoute();
  const data = useData();
  const [capture, setCapture] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping(e.target)) return;
      if (document.querySelector('[role="dialog"]')) return;
      const k = e.key;
      if (k === "n" || k === "N") {
        e.preventDefault();
        setCapture(true);
      } else if (k === "?") {
        e.preventDefault();
        setHelp(true);
      } else {
        const item = NAV.find((n) => n.hotkey === k);
        if (item) {
          e.preventDefault();
          navigate(item.to);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const inboxCount = data.ideas.filter((i) => !i.resolution).length;

  let page;
  switch (route.name) {
    case "projects":
      page = <Projects />;
      break;
    case "project":
      page = <ProjectDetail id={route.id} />;
      break;
    case "inbox":
      page = <Inbox onCapture={() => setCapture(true)} />;
      break;
    case "time":
      page = <TimePage />;
      break;
    case "checklists":
      page = <Checklists />;
      break;
    case "settings":
      page = <Settings />;
      break;
    default:
      page = <Dashboard onCapture={() => setCapture(true)} />;
  }

  return (
    <>
      <Layout route={route} onCapture={() => setCapture(true)} onHelp={() => setHelp(true)} inboxCount={inboxCount}>
        {page}
      </Layout>
      {capture && (
        <QuickCapture
          onClose={() => setCapture(false)}
          defaultProjectId={route.name === "project" ? route.id : null}
        />
      )}
      {help && (
        <Modal title="Keyboard shortcuts" onClose={() => setHelp(false)}>
          <ul className="space-y-2.5">
            {SHORTCUTS.map(([k, d]) => (
              <li key={k} className="flex items-start justify-between gap-4 text-sm">
                <span className="text-muted">{d}</span>
                <span className="shrink-0">
                  <Kbd>{k}</Kbd>
                </span>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      <Toaster />
    </>
  );
}
