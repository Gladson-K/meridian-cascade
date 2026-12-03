import { createFileRoute } from "@tanstack/react-router";
import { buildDossier } from "@/lib/meridian/dossier";
import { formatSim } from "@/lib/meridian/physics";
import { useMeridian } from "@/lib/meridian/store";

export const Route = createFileRoute("/ledger")({ component: Ledger });

function Ledger() {
  const sim = useMeridian((s) => s.sim);
  const ledger = useMeridian((s) => s.ledger);
  const checks = useMeridian((s) => s.checks);
  const ack = useMeridian((s) => s.ack);
  const done = checks.filter((item) => item.done).length;

  function download() {
    const text = buildDossier(sim, ledger, done, checks.length);
    const blob = new Blob([text], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "meridian-dossier.md";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ledger</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Events latch when they become true and close when the room recovers. Acknowledging does not clear the physics.
          </p>
        </div>
        <button
          type="button"
          onClick={download}
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg"
        >
          Export dossier
        </button>
      </div>
      {ledger.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface p-4 text-sm text-muted">
          Nothing latched. Arm a challenge in the lab if you want a record to file.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {ledger.map((entry) => (
            <li key={entry.id} className="rounded-lg border border-border bg-surface px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className={`text-sm font-medium ${entry.severity === "watch" ? "text-muted" : "text-alarm"}`}>
                    {entry.severity} · {entry.title}
                  </p>
                  <p className="text-sm text-fg">{entry.detail}</p>
                  <p className="mt-1 font-mono text-xs text-muted">
                    {formatSim(entry.openedAtS)}
                    {entry.closedAtS == null ? " · open" : ` → ${formatSim(entry.closedAtS)}`}
                    {entry.acked ? " · acked" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={entry.acked}
                  onClick={() => ack(entry.id)}
                  className="inline-flex min-h-11 items-center rounded-md bg-surface-2 px-3 text-sm disabled:text-muted"
                >
                  {entry.acked ? "Acked" : "Acknowledge"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
