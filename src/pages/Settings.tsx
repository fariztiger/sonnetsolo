import { useRef, useState } from "react";
import { actions, getState, useData } from "../lib/store";
import { downloadBackup, parseImport } from "../lib/storage";
import { setTheme, useTheme } from "../lib/theme";
import type { AppData } from "../types";
import { Button, Card, ConfirmDialog, PageHeader, toast } from "../components/ui";

export default function Settings() {
  const data = useData();
  const theme = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<AppData | null>(null);
  const [error, setError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  async function onFile(file: File | undefined) {
    setError("");
    if (!file) return;
    try {
      setPending(parseImport(await file.text()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that file.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Everything is stored in this browser's localStorage. Back it up regularly." />

      <div className="grid max-w-3xl gap-6">
        <Card className="p-4">
          <h2 className="font-semibold">Backup</h2>
          <p className="mt-1 text-sm text-muted">
            {data.projects.length} projects · {data.tasks.length} tasks · {data.ideas.length} inbox items ·{" "}
            {data.timeEntries.length} time entries
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() => {
                downloadBackup(getState());
                toast("Backup downloaded");
              }}
            >
              Export JSON
            </Button>
            <Button onClick={() => fileRef.current?.click()}>Import JSON…</Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => onFile(e.target.files?.[0])}
              aria-label="Import backup file"
            />
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-400">
              {error}
            </p>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="font-semibold">Appearance</h2>
          <div className="mt-3 inline-flex rounded-lg border border-line p-0.5">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={`rounded-md px-4 py-1.5 text-sm font-medium capitalize ${theme === t ? "bg-indigo-500 text-white" : "text-muted hover:text-fg"}`}
              >
                {t}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="font-semibold">Data</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                actions.seedDemo();
                toast("Sample data added");
              }}
            >
              Add sample data
            </Button>
            <Button variant="danger" onClick={() => setConfirmReset(true)}>
              Erase everything
            </Button>
          </div>
        </Card>
      </div>

      {pending && (
        <ConfirmDialog
          title="Replace all data?"
          message={`Importing will replace your current data with ${pending.projects.length} projects, ${pending.tasks.length} tasks, ${pending.ideas.length} inbox items and ${pending.timeEntries.length} time entries. Export a backup first if you're unsure.`}
          confirmLabel="Replace data"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            actions.replaceAll(pending);
            setPending(null);
            toast("Backup imported");
          }}
        />
      )}
      {confirmReset && (
        <ConfirmDialog
          title="Erase everything?"
          message="All projects, tasks, ideas, time entries and checklists will be deleted. This can't be undone."
          confirmLabel="Erase"
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            actions.resetAll();
            setConfirmReset(false);
            toast("All data erased");
          }}
        />
      )}
    </>
  );
}
