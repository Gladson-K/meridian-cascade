import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  CALIBRATION_POINTS,
  fitProbe,
  makeCertificate,
  simulatedPoints,
  QUARANTINE_RESIDUAL_PA,
} from "@/lib/meridian/calibration";
import { useMeridian } from "@/lib/meridian/store";
import type { CalibrationPoint, ProbeId } from "@/lib/meridian/types";

export const Route = createFileRoute("/calibration")({ component: Calibration });

const PROBES: { id: ProbeId; label: string }[] = [
  { id: "primary", label: "Primary high-care" },
  { id: "witness", label: "Witness" },
];

function Calibration() {
  const sim = useMeridian((s) => s.sim);
  const calibration = useMeridian((s) => s.calibration);
  const saveCalibration = useMeridian((s) => s.saveCalibration);
  const clearCalibration = useMeridian((s) => s.clearCalibration);

  const [probeId, setProbeId] = useState<ProbeId>("witness");
  const [points, setPoints] = useState<CalibrationPoint[]>(() => simulatedPoints(sim, "witness"));
  const [by, setBy] = useState("");
  const [saved, setSaved] = useState<string | null>(null);

  const fit = fitProbe(points);
  const record = calibration[probeId];

  function chooseProbe(id: ProbeId) {
    setProbeId(id);
    setPoints(simulatedPoints(sim, id));
    setSaved(null);
  }

  function capture() {
    setPoints(simulatedPoints(sim, probeId));
    setSaved(null);
  }

  function edit(index: number, raw: string) {
    const value = Number(raw);
    setPoints((rows) =>
      rows.map((row, i) => (i === index ? { ...row, measuredPa: Number.isFinite(value) ? value : 0 } : row)),
    );
    setSaved(null);
  }

  function save() {
    const certificate = makeCertificate(probeId, points, by);
    saveCalibration(probeId, certificate);
    setSaved(certificate.certificateId);
  }

  const blocked = fit.status === "quarantined";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Calibration wizard</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Put both high-care probes on the hand pump at four points. The console fits bias and span.
          A probe that misses by more than {QUARANTINE_RESIDUAL_PA} Pa is quarantined, not displayed
          and not averaged.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PROBES.map((probe) => (
          <button
            key={probe.id}
            type="button"
            onClick={() => chooseProbe(probe.id)}
            aria-pressed={probe.id === probeId}
            className={`min-h-11 rounded-md px-4 text-sm ${
              probe.id === probeId ? "bg-primary text-primary-fg" : "bg-surface text-muted"
            }`}
          >
            {probe.label}
          </button>
        ))}
      </div>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Pump points</h2>
            <button
              type="button"
              onClick={capture}
              className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm text-fg"
            >
              Capture from plant
            </button>
          </div>
          <p className="mt-1 text-sm text-muted">
            Enter what the probe reported at each labelled pump stop. Capture fills the as-found
            readings from the live model.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[22rem] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th className="pb-2 pr-4 font-medium">Pump (Pa)</th>
                  <th className="pb-2 pr-4 font-medium">Measured (Pa)</th>
                  <th className="pb-2 font-medium">Residual</th>
                </tr>
              </thead>
              <tbody>
                {points.map((point, index) => {
                  const residual = Math.abs(
                    point.measuredPa - (fit.biasPa + fit.span * point.setPa),
                  );
                  const width = Math.min(100, (residual / 12) * 100);
                  return (
                    <tr key={point.setPa} className="border-t border-border">
                      <td className="py-2 pr-4 font-mono">{point.setPa}</td>
                      <td className="py-2 pr-4">
                        <input
                          type="number"
                          step="0.1"
                          value={point.measuredPa}
                          onChange={(event) => edit(index, event.target.value)}
                          aria-label={`Measured at ${point.setPa} Pa`}
                          className="min-h-11 w-28 rounded-md border border-border bg-bg px-3 font-mono text-fg"
                        />
                      </td>
                      <td className="py-2">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-surface-2">
                            <div
                              className={`h-full ${residual > QUARANTINE_RESIDUAL_PA ? "bg-alarm" : "bg-primary"}`}
                              style={{ width: `${width}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs text-muted">{residual.toFixed(1)}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 font-mono text-xs text-muted">
            Nominal stops: {CALIBRATION_POINTS.join(" · ")} Pa
          </p>
        </div>

        <div
          className={`rounded-lg border p-4 ${blocked ? "border-alarm bg-surface" : "border-primary bg-surface"}`}
        >
          <h2 className="text-base font-semibold">Fit</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Bias</dt>
              <dd className="font-mono text-lg">{fit.biasPa.toFixed(2)} Pa</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Span</dt>
              <dd className="font-mono text-lg">{fit.span.toFixed(3)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Max residual</dt>
              <dd className={`font-mono text-lg ${blocked ? "text-alarm" : "text-primary"}`}>
                {fit.maxResidualPa.toFixed(2)} Pa
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Status</dt>
              <dd className={`text-lg font-medium ${blocked ? "text-alarm" : "text-primary"}`}>
                {blocked ? "Quarantined" : "Valid"}
              </dd>
            </div>
          </dl>
          {blocked && (
            <p className="mt-3 rounded-md bg-alarm/10 px-3 py-2 text-sm text-alarm">
              This probe is blocked. The split rule cannot average it, and the deck will raise a
              probe-quarantined alarm.
            </p>
          )}

          <label className="mt-4 block text-sm">
            <span className="text-xs uppercase tracking-wide text-muted">Calibrated by</span>
            <input
              type="text"
              value={by}
              onChange={(event) => setBy(event.target.value)}
              placeholder="Commissioning engineer"
              className="mt-1 min-h-11 w-full rounded-md border border-border bg-bg px-3 text-fg"
            />
          </label>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={save}
              disabled={!by.trim()}
              className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg disabled:opacity-60"
            >
              {blocked ? "Save and quarantine" : "Save certificate"}
            </button>
            <button
              type="button"
              onClick={() => {
                clearCalibration(probeId);
                setSaved(null);
              }}
              className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm text-fg"
            >
              Remove certificate
            </button>
          </div>
          {saved && <p className="mt-3 font-mono text-xs text-primary">Saved {saved}</p>}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-base font-semibold">On file</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {PROBES.map((probe) => {
            const savedRecord = calibration[probe.id];
            return (
              <div key={probe.id} className="rounded-md bg-surface-2 px-3 py-2">
                <p className="text-sm font-medium">{probe.label}</p>
                {savedRecord ? (
                  <>
                    <p
                      className={`font-mono text-xs ${
                        savedRecord.status === "quarantined" ? "text-alarm" : "text-primary"
                      }`}
                    >
                      {savedRecord.status.toUpperCase()} · {savedRecord.certificateId}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {savedRecord.calibratedAtIso} · {savedRecord.by} · bias{" "}
                      {savedRecord.biasPa.toFixed(2)} Pa · span {savedRecord.span.toFixed(3)}
                    </p>
                  </>
                ) : (
                  <p className="font-mono text-xs text-muted">No certificate this session</p>
                )}
              </div>
            );
          })}
        </div>
        {record && (
          <p className="mt-3 text-xs text-muted">
            The selected probe currently carries {record.status === "quarantined" ? "a quarantine" : "a valid certificate"}.
            Saving a new fit supersedes it for the live model.
          </p>
        )}
      </section>
    </div>
  );
}
