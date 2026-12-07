import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { formatSim } from "@/lib/meridian/physics";
import { proposeRecoveryLimit, recoveryStats } from "@/lib/meridian/recovery";
import { useMeridian } from "@/lib/meridian/store";
import type { OpsMode } from "@/lib/meridian/types";

export const Route = createFileRoute("/recovery")({ component: Recovery });

function Recovery() {
  const sim = useMeridian((s) => s.sim);
  const mode = useMeridian((s) => s.mode);
  const policy = useMeridian((s) => s.recoveryPolicy);
  const setMode = useMeridian((s) => s.setMode);
  const acceptLimit = useMeridian((s) => s.acceptRecoveryLimit);
  const setPolicy = useMeridian((s) => s.setRecoveryPolicy);
  const seed = useMeridian((s) => s.seedRecoveryHistory);

  const [by, setBy] = useState("");
  const [productionS, setProductionS] = useState(String(policy.productionS));
  const [cleaningS, setCleaningS] = useState(String(policy.cleaningS));

  useEffect(() => {
    setProductionS(String(policy.productionS));
    setCleaningS(String(policy.cleaningS));
  }, [policy.productionS, policy.cleaningS]);

  const stats = recoveryStats(sim.recoveryEvents);
  const proposal = proposeRecoveryLimit(sim.recoveryEvents);
  const recent = [...sim.recoveryEvents].reverse().slice(0, 12);
  const modes: { id: OpsMode; label: string }[] = [
    { id: "production", label: "Production" },
    { id: "cleaning", label: "Cleaning" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Recovery SOP</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Every door close records how long the step takes to return. After enough clean closes the
          console proposes a limit; a human accepts it. Cleaning has its own limit because doors are
          held open on purpose.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            aria-pressed={mode === item.id}
            className={`min-h-11 rounded-md px-4 text-sm ${
              mode === item.id ? "bg-primary text-primary-fg" : "bg-surface text-muted"
            }`}
          >
            {item.label}
          </button>
        ))}
        <span className="ml-1 font-mono text-xs text-muted">
          Recovery alarms use the {mode} limit
        </span>
      </div>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="text-base font-semibold">Accepted limits</h2>
          <p className="mt-1 text-sm text-muted">
            Source: {policy.source}
            {policy.acceptedBy ? ` · ${policy.acceptedBy}` : ""}
            {policy.acceptedAtIso ? ` · ${policy.acceptedAtIso}` : ""}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-xs uppercase tracking-wide text-muted">Production (s)</span>
              <input
                type="number"
                min="5"
                step="1"
                value={productionS}
                onChange={(event) => setProductionS(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-border bg-bg px-3 font-mono text-fg"
              />
            </label>
            <label className="block text-sm">
              <span className="text-xs uppercase tracking-wide text-muted">Cleaning (s)</span>
              <input
                type="number"
                min="5"
                step="1"
                value={cleaningS}
                onChange={(event) => setCleaningS(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-border bg-bg px-3 font-mono text-fg"
              />
            </label>
          </div>
          <label className="mt-3 block text-sm">
            <span className="text-xs uppercase tracking-wide text-muted">Accepted by</span>
            <input
              type="text"
              value={by}
              onChange={(event) => setBy(event.target.value)}
              placeholder="Shift lead"
              className="mt-1 min-h-11 w-full rounded-md border border-border bg-bg px-3 text-fg"
            />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setPolicy({
                  productionS: Number(productionS),
                  cleaningS: Number(cleaningS),
                  by,
                })
              }
              disabled={!by.trim()}
              className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg disabled:opacity-60"
            >
              Accept these limits
            </button>
            <button
              type="button"
              onClick={() => acceptLimit(by)}
              disabled={!proposal || !by.trim()}
              className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm text-fg disabled:opacity-60"
            >
              Accept proposal{proposal ? ` (${proposal.suggestedS} s)` : ""}
            </button>
          </div>
          {!by.trim() && (
            <p className="mt-2 text-xs text-muted">Name the person accepting the SOP limit.</p>
          )}
        </div>

        <div className="rounded-lg border border-primary bg-surface p-4">
          <h2 className="text-base font-semibold">Proposal</h2>
          {proposal ? (
            <>
              <p className="mt-2 font-mono text-3xl text-primary">{proposal.suggestedS} s</p>
              <p className="mt-1 text-sm text-muted">
                p90 {proposal.p90.toFixed(1)} s · p50 {proposal.p50.toFixed(1)} s · {proposal.sampleN} clean
                production closes
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted">
              Need {Math.max(0, 8 - stats.overall.n)} more clean production closes before a
              limit can be proposed.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={seed}
              className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm text-fg"
            >
              Record 10 demo closes
            </button>
          </div>
          <p className="mt-2 text-xs text-muted">
            Demo closes open and shut the airlock-to-high-care leaf on the live model.
          </p>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Clean closes" value={String(stats.overall.n)} />
        <Stat label="p50" value={stats.overall.p50 == null ? "—" : `${stats.overall.p50.toFixed(1)} s`} />
        <Stat label="p90" value={stats.overall.p90 == null ? "—" : `${stats.overall.p90.toFixed(1)} s`} />
      </section>

      {stats.byDoor.length > 0 && (
        <section className="rounded-lg border border-border bg-surface p-4">
          <h2 className="text-base font-semibold">By door</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {stats.byDoor.map((door) => (
              <li
                key={door.doorId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-2 px-3 py-2 text-sm"
              >
                <span>{door.doorLabel}</span>
                <span className="font-mono text-xs text-muted">
                  n {door.n} · p50 {door.p50?.toFixed(1) ?? "—"} s · p90{" "}
                  {door.p90?.toFixed(1) ?? "—"} s · last {door.lastS?.toFixed(1) ?? "—"} s
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-base font-semibold">Recent closes</h2>
        {recent.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            No closes recorded. Open and shut a door, or record the demo closes above.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th className="pb-2 pr-4 font-medium">Closed</th>
                  <th className="pb-2 pr-4 font-medium">Door</th>
                  <th className="pb-2 pr-4 font-medium">Open</th>
                  <th className="pb-2 pr-4 font-medium">Recovery</th>
                  <th className="pb-2 pr-4 font-medium">Mode</th>
                  <th className="pb-2 font-medium">Clean</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((event) => (
                  <tr key={event.id} className="border-t border-border">
                    <td className="py-2 pr-4 font-mono text-xs">{formatSim(event.endedAtS)}</td>
                    <td className="py-2 pr-4">{event.doorLabel}</td>
                    <td className="py-2 pr-4 font-mono">{event.openS.toFixed(0)} s</td>
                    <td className="py-2 pr-4 font-mono">{event.durationS.toFixed(1)} s</td>
                    <td className="py-2 pr-4">{event.mode}</td>
                    <td className={`py-2 font-mono ${event.clean ? "text-primary" : "text-muted"}`}>
                      {event.clean ? "yes" : "no"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-mono text-2xl">{value}</p>
    </div>
  );
}
