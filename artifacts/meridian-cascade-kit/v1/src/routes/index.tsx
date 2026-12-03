import { createFileRoute } from "@tanstack/react-router";
import { CascadeChart } from "@/components/meridian/chart";
import { activeAlarms, dewPointC } from "@/lib/meridian/physics";
import { useMeridian } from "@/lib/meridian/store";
import type { ZoneId } from "@/lib/meridian/types";

export const Route = createFileRoute("/")({ component: Deck });

const ORDER: ZoneId[] = ["corridor", "gown", "airlock", "highcare"];

function Deck() {
  const sim = useMeridian((s) => s.sim);
  const running = useMeridian((s) => s.running);
  const setRunning = useMeridian((s) => s.setRunning);
  const alarms = activeAlarms(sim);
  const dew = dewPointC(sim.zones.highcare.tempC, sim.zones.highcare.rh);

  const nodes = [
    { id: "N1", name: "Corridor", ok: sim.nodesOnline },
    { id: "N2", name: "Gown", ok: sim.nodesOnline },
    { id: "N3", name: "Airlock", ok: sim.nodesOnline },
    { id: "N4", name: "High-care", ok: sim.nodesOnline },
    { id: "W", name: sim.witnessOnline ? "Witness" : "Silent", ok: sim.witnessOnline },
    { id: "F1", name: `${Math.round(sim.hepaDpPa)} Pa`, ok: sim.hepaDpPa < 280 },
    { id: "R1", name: sim.interlock, ok: sim.interlock === "PERMIT" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">The room, between certifications</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Positive cascade for a high-care culture room. Readings are the kit’s reported values, not a hidden true pressure.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRunning(!running)}
          className="inline-flex min-h-11 items-center rounded-md bg-surface px-4 text-sm text-fg"
        >
          {running ? "Pause model" : "Run model"}
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ORDER.map((id, index) => {
          const zone = sim.zones[id];
          const prev = index > 0 ? sim.zones[ORDER[index - 1]!] : null;
          const stepPa = prev ? zone.reportedPa - prev.reportedPa : zone.reportedPa;
          const bad = prev ? stepPa < 6 : zone.reportedPa < 6;
          const height = Math.max(8, Math.min(100, (zone.reportedPa / 55) * 100));
          return (
            <article key={id} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm text-muted">{zone.name}</h2>
                  <p className="mt-1 font-mono text-3xl font-medium leading-none">
                    {zone.reportedPa.toFixed(1)}
                    <span className="ml-1 text-sm text-muted">Pa</span>
                  </p>
                </div>
                <div className="relative h-16 w-2 rounded-full bg-surface-2" aria-hidden>
                  <div
                    className={`absolute bottom-0 w-2 rounded-full ${bad ? "bg-alarm" : "bg-primary"}`}
                    style={{ height: `${height}%` }}
                  />
                </div>
              </div>
              <p className={`mt-3 font-mono text-xs ${bad ? "text-alarm" : "text-primary"}`}>
                {prev ? `${stepPa >= 0 ? "+" : ""}${stepPa.toFixed(1)} Pa vs ${prev.short}` : `${stepPa.toFixed(1)} Pa vs outside`}
              </p>
              <dl className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs text-muted">
                <div>
                  <dt>Temp</dt>
                  <dd className="text-fg">{zone.tempC.toFixed(1)}°</dd>
                </div>
                <div>
                  <dt>RH</dt>
                  <dd className="text-fg">{zone.rh.toFixed(0)}%</dd>
                </div>
                <div>
                  <dt>People</dt>
                  <dd className="text-fg">{zone.occupancy}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface p-4 lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold">Active alarms</h2>
            <p className="font-mono text-xs text-muted">Stress {sim.stress.toFixed(0)}</p>
          </div>
          {alarms.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Quiet. Door delays are still counting, they are just not late yet.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {alarms.map((alarm) => (
                <li key={alarm.rule} className="rounded-md border border-border bg-surface-2 px-3 py-2">
                  <p className={`text-sm font-medium ${alarm.severity === "watch" ? "text-muted" : "text-alarm"}`}>
                    {alarm.severity} · {alarm.title}
                  </p>
                  <p className="text-sm text-fg">{alarm.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="text-base font-semibold">High-care witness</h2>
          <p className="mt-2 font-mono text-3xl">
            {sim.witnessOnline ? sim.witnessReportedPa.toFixed(1) : "—"}
            <span className="ml-1 text-sm text-muted">Pa</span>
          </p>
          <p className="mt-2 text-sm text-muted">
            Dew point {dew.toFixed(1)}°C, margin {(sim.zones.highcare.tempC - dew).toFixed(1)}°C. HEPA {sim.hepaDpPa.toFixed(0)} Pa.
          </p>
          <p className="mt-3 text-sm">
            Relay R1 <span className={sim.interlock === "INHIBIT" ? "text-alarm" : "text-primary"}>{sim.interlock}</span>
          </p>
        </div>
      </section>

      <CascadeChart />

      <section>
        <h2 className="mb-2 text-sm text-muted">Kit heartbeat</h2>
        <ul className="flex flex-wrap gap-2">
          {nodes.map((node) => (
            <li
              key={node.id}
              className={`rounded-md border px-3 py-2 font-mono text-xs ${
                node.ok ? "border-border text-fg" : "border-alarm text-alarm"
              }`}
            >
              {node.id} {node.name}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
