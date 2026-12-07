import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { runAcceptance, type Challenge } from "@/lib/meridian/acceptance";
import { SCENARIOS } from "@/lib/meridian/scenarios";
import { useMeridian } from "@/lib/meridian/store";

export const Route = createFileRoute("/lab")({ component: Lab });

const SPEEDS = [1, 4, 12] as const;

function Lab() {
  const sim = useMeridian((s) => s.sim);
  const speed = useMeridian((s) => s.speed);
  const scenarioId = useMeridian((s) => s.scenarioId);
  const arm = useMeridian((s) => s.arm);
  const toggle = useMeridian((s) => s.toggle);
  const setSpeed = useMeridian((s) => s.setSpeed);
  const [report, setReport] = useState<Challenge[] | null>(null);
  const [busy, setBusy] = useState(false);

  function accept() {
    setBusy(true);
    window.setTimeout(() => {
      setReport(runAcceptance());
      setBusy(false);
    }, 30);
  }

  const passed = report?.filter((row) => row.pass).length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Challenge the kit</h1>
        <p className="mt-1 max-w-xl text-sm text-muted">
          These are the failures a high-care room actually has between qualifications. Arm one, or run the whole acceptance list.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2">
        {SCENARIOS.map((scenario) => {
          const on = scenario.id === scenarioId;
          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => arm(scenario.id)}
              aria-pressed={on}
              className={`rounded-lg border p-4 text-left ${on ? "border-primary bg-surface" : "border-border bg-surface"}`}
            >
              <span className="block text-base font-medium">{scenario.title}</span>
              <span className="mt-1 block text-sm text-muted">{scenario.summary}</span>
              <span className="mt-2 block font-mono text-xs text-primary">{scenario.expect}</span>
            </button>
          );
        })}
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-base font-semibold">Doors, by hand</h2>
        <div className="mt-3 flex flex-col gap-2">
          {sim.doors.map((door) => (
            <button
              key={door.id}
              type="button"
              onClick={() => toggle(door.id)}
              aria-pressed={door.open}
              className="flex min-h-11 items-center justify-between rounded-md border border-border px-3 text-sm"
            >
              <span>{door.label}</span>
              <span className={door.open ? "font-mono text-alarm" : "font-mono text-primary"}>
                {door.open ? "Open" : "Closed"}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {SPEEDS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setSpeed(value)}
              aria-pressed={speed === value}
              className={`min-h-11 rounded-md px-4 text-sm ${speed === value ? "bg-primary text-primary-fg" : "bg-surface-2 text-fg"}`}
            >
              ×{value}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Acceptance</h2>
            <p className="text-sm text-muted">Full acceptance list. Same checks as the automated suite. The live model is not disturbed.</p>
          </div>
          <button
            type="button"
            onClick={accept}
            disabled={busy}
            className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg disabled:opacity-60"
          >
            {busy ? "Running" : "Run acceptance"}
          </button>
        </div>
        {report && (
          <div className="mt-4">
            <p className="font-mono text-sm text-primary">
              {passed} / {report.length} passed
            </p>
            <ul className="mt-2 flex flex-col gap-2">
              {report.map((row) => (
                <li key={row.id} className="rounded-md bg-surface-2 px-3 py-2">
                  <p className={`text-sm font-medium ${row.pass ? "text-primary" : "text-alarm"}`}>
                    {row.pass ? "Pass" : "Fail"} · {row.title}
                  </p>
                  <p className="font-mono text-xs text-muted">{row.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
