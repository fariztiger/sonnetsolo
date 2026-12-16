import { useState } from "react";
import type { Project, ProjectStatus } from "../types";
import { PROJECT_STATUSES } from "../types";
import { actions } from "../lib/store";
import { navigate } from "../lib/router";
import { Button, Field, Modal, Tag, inputCls, toast } from "./ui";
import { cn } from "../utils/cn";

export function ProjectForm({
  project,
  onClose,
  navigateOnCreate = true,
}: {
  project?: Project;
  onClose: () => void;
  navigateOnCreate?: boolean;
}) {
  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? "idea");
  const [repoUrl, setRepoUrl] = useState(project?.repoUrl ?? "");
  const [liveUrl, setLiveUrl] = useState(project?.liveUrl ?? "");
  const [tags, setTags] = useState<string[]>(project?.tags ?? []);
  const [tagDraft, setTagDraft] = useState("");

  function commitTag() {
    const parts = tagDraft
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (parts.length) setTags((prev) => [...prev, ...parts.filter((p) => !prev.includes(p))]);
    setTagDraft("");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    // include any tag still being typed
    const draft = tagDraft
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const allTags = [...tags, ...draft.filter((d) => !tags.includes(d))];
    const input = { name, description, status, repoUrl, liveUrl, tags: allTags };
    if (project) {
      actions.updateProject(project.id, input);
      toast("Project updated");
      onClose();
    } else {
      const id = actions.addProject(input);
      toast("Project created");
      onClose();
      if (navigateOnCreate) navigate(`/projects/${id}`);
    }
  }

  return (
    <Modal title={project ? "Edit project" : "New project"} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Field label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My next big thing"
              className={inputCls}
              required
              maxLength={80}
            />
          </Field>
          <div>
            <span className="mb-1 block text-xs font-medium text-muted">Status</span>
            <div className="inline-flex rounded-lg border border-line p-0.5" role="radiogroup" aria-label="Status">
              {PROJECT_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={status === s}
                  onClick={() => setStatus(s)}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-xs font-medium capitalize",
                    status === s ? "bg-indigo-500 text-white" : "text-muted hover:text-fg",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Field label="Description">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="One-liner about what it is"
            className={cn(inputCls, "resize-none")}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Repo URL">
            <input
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="github.com/you/project"
              className={inputCls}
              inputMode="url"
            />
          </Field>
          <Field label="Live URL">
            <input
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder="myproject.com"
              className={inputCls}
              inputMode="url"
            />
          </Field>
        </div>

        <Field label="Tech stack" hint="Press Enter or comma to add a tag. Backspace removes the last one.">
          <div className={cn(inputCls, "flex flex-wrap items-center gap-1.5 py-1.5 focus-within:border-indigo-400")}>
            {tags.map((t) => (
              <span key={t} className="inline-flex items-center gap-1">
                <Tag>
                  {t}
                  <button
                    type="button"
                    aria-label={`Remove ${t}`}
                    className="ml-1 text-muted hover:text-fg"
                    onClick={() => setTags(tags.filter((x) => x !== t))}
                  >
                    ×
                  </button>
                </Tag>
              </span>
            ))}
            <input
              value={tagDraft}
              onChange={(e) => {
                const v = e.target.value;
                if (v.includes(",")) {
                  const parts = v.split(",");
                  const rest = parts.pop() ?? "";
                  const added = parts.map((t) => t.trim()).filter(Boolean);
                  setTags((prev) => [...prev, ...added.filter((a) => !prev.includes(a))]);
                  setTagDraft(rest);
                } else setTagDraft(v);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitTag();
                } else if (e.key === "Backspace" && !tagDraft && tags.length) {
                  setTags(tags.slice(0, -1));
                }
              }}
              placeholder={tags.length ? "" : "react, tailwind, supabase…"}
              className="min-w-[8ch] flex-1 border-0 bg-transparent p-0.5 text-sm outline-none placeholder:text-muted/70"
            />
          </div>
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!name.trim()}>
            {project ? "Save changes" : "Create project"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
