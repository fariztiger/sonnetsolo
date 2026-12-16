import { useState } from "react";
import { actions, useData } from "../lib/store";
import { activeProjects } from "../lib/selectors";
import type { IdeaKind } from "../types";
import { Button, Kbd, Modal, inputCls, toast } from "./ui";
import { cn } from "../utils/cn";

export function QuickCapture({
  onClose,
  defaultProjectId,
}: {
  onClose: () => void;
  defaultProjectId?: string | null;
}) {
  const data = useData();
  const projects = activeProjects(data);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<IdeaKind>("idea");
  const [projectId, setProjectId] = useState<string>(
    defaultProjectId && projects.some((p) => p.id === defaultProjectId) ? defaultProjectId : "",
  );

  function save(keepOpen = false) {
    let t = text.trim();
    let k = kind;
    // "bug: something broke" shortcut
    const m = t.match(/^(bug|idea)\s*:\s*/i);
    if (m) {
      k = m[1].toLowerCase() as IdeaKind;
      t = t.slice(m[0].length).trim();
    }
    if (!t) return;
    actions.addIdea(t, k, projectId || null);
    toast(k === "bug" ? "Bug captured" : "Idea captured");
    if (keepOpen) {
      setText("");
    } else {
      onClose();
    }
  }

  return (
    <Modal title="Quick capture" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-3"
      >
        <textarea
          data-autofocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              save(e.ctrlKey || e.metaKey);
            }
          }}
          rows={4}
          placeholder="What's on your mind? Tip: start with “bug:” to log a bug."
          className={cn(inputCls, "resize-none")}
        />
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-line p-0.5" role="radiogroup" aria-label="Kind">
            {(["idea", "bug"] as IdeaKind[]).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium capitalize",
                  kind === k ? "bg-indigo-500 text-white" : "text-muted hover:text-fg",
                )}
              >
                {k}
              </button>
            ))}
          </div>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            aria-label="Related project"
            className={cn(inputCls, "w-auto min-w-0 flex-1 py-1.5")}
          >
            <option value="">No project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <p className="hidden text-xs text-muted sm:block">
            <Kbd>Enter</Kbd> save · <Kbd>Ctrl</Kbd>+<Kbd>Enter</Kbd> save &amp; add another · <Kbd>Esc</Kbd> cancel
          </p>
          <div className="ml-auto flex gap-2">
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={!text.trim()}>
              Save
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
