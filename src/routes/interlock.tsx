import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { formatSim } from "@/lib/meridian/physics";
import { useMeridian } from "@/lib/meridian/store";

export const Route = createFileRoute("/interlock")({ component: Interlock });

function Interlock() {
  const sim = useMeridian((s) => s.sim);
  const proveWiring = useMeridian((s) => s.proveWiring);
  const armBypass = useMeridian((s) => s.armBypass);
  const clearBypass = useMeridian((s) => s.clearBypass);
  const heartbeat = useMeridian((s) => s.heartbeat);
  const pullGateway = useMeridian((s) => s.pullGateway);
  const stickRelay = useMeridian((s) => s.stickRelay);

  const [reason, setReason] = useState("");
  const [by, setBy] = useState("");
  const [seconds, setSeconds] = useState("120");

  const il = sim.interlockState;
  const heartbeatLost = il.heartbeatAgeS > 5;
  const disagree = il.command !== il.feedback;
  const bypassActive = il.bypass != null && il.bypass.expiresAtS > sim.t;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Interlock prove-out</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          V1 calculates INHIBIT. V4 makes the relay earn it. Command and force-guided feedback are
          both recorded. A lost heartbeat fails safe. A bypass needs a reason and an expiry.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          label="Command bit"
          value={il.command}
          tone={il.command === "INHIBIT" ? "alarm" : "ok"}
        />
        <Card
          label="Feedback contact"
          value={il.feedback}
          tone={disagree ? "alarm" : il.feedback === "INHIBIT" ? "alarm" : "ok"}
        />
        <Card
          label="Heartbeat"
          value={heartbeatLost ? `LOST ${Math.round(il.heartbeatAgeS)} s` : `${Math.round(il.heartbeatAgeS)} s`}
          tone={heartbeatLost ? "alarm" : "ok"}
        />
        <Card
          label="Wiring prove-out"
          value={il.wiringProved ? "Proved" : "Not proved"}
          tone={il.wiringProved ? "ok" : "alarm"}
        />
      </section>

      {disagree && (
        <p className="rounded-md border border-alarm bg-surface px-4 py-3 text-sm text-alarm">
          Command/feedback disagree: command {il.command}, feedback {il.feedback}. The coil did not
          do what it was told.
        </p>
      )}
      {heartbeatLost && (
        <p className="rounded-md border border-alarm bg-surface px-4 py-3 text-sm text-alarm">
          Heartbeat older than 5 s. The console has forced INHIBIT.
        </p>
      )}

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-base font-semibold">Prove the wire</h2>
        <p className="mt-1 text-sm text-muted">
          Mandatory before handover. Confirm the force-guided feedback contact moves with the coil
          and that a pulled gateway lead drops the relay without a software command.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => proveWiring(by)}
            disabled={!by.trim()}
            className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg disabled:opacity-60"
          >
            Record wiring proved
          </button>
          <button
            type="button"
            onClick={heartbeat}
            className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm text-fg"
          >
            Send heartbeat
          </button>
          <button
            type="button"
            onClick={pullGateway}
            className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm text-fg"
          >
            Pull gateway lead
          </button>
          <button
            type="button"
            onClick={() => stickRelay(il.stuckFeedback ? null : "PERMIT")}
            aria-pressed={il.stuckFeedback === "PERMIT"}
            className={`inline-flex min-h-11 items-center rounded-md px-4 text-sm ${
              il.stuckFeedback ? "bg-alarm text-bg" : "bg-surface-2 text-fg"
            }`}
          >
            {il.stuckFeedback ? "Clear stuck fault" : "Simulate stuck relay"}
          </button>
        </div>
        <label className="mt-3 block text-sm">
          <span className="text-xs uppercase tracking-wide text-muted">Proved by</span>
          <input
            type="text"
            value={by}
            onChange={(event) => setBy(event.target.value)}
            placeholder="Commissioning engineer"
            className="mt-1 min-h-11 w-full max-w-md rounded-md border border-border bg-bg px-3 text-fg"
          />
        </label>
        {il.wiringProvedAtIso && (
          <p className="mt-2 font-mono text-xs text-primary">
            Proved {il.wiringProvedAtIso} · {il.wiringProvedBy}
          </p>
        )}
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-base font-semibold">Bypass key</h2>
        <p className="mt-1 text-sm text-muted">
          A bypass is a physical key in the real kit. Here it is recorded as an audited event. A
          reason and an expiry are mandatory; no silent jumper.
        </p>
        {il.bypass ? (
          <div className="mt-3 rounded-md bg-surface-2 px-3 py-3 text-sm">
            <p className={bypassActive ? "text-alarm" : "text-muted"}>
              {bypassActive ? "ACTIVE" : "EXPIRED"} · {il.bypass.by}
            </p>
            <p className="mt-1">{il.bypass.reason}</p>
            <p className="mt-1 font-mono text-xs text-muted">
              armed {formatSim(il.bypass.armedAtS)} · expires {formatSim(il.bypass.expiresAtS)}
            </p>
            <button
              type="button"
              onClick={clearBypass}
              className="mt-3 inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm text-fg"
            >
              Remove bypass
            </button>
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:max-w-xl">
            <label className="block text-sm">
              <span className="text-xs uppercase tracking-wide text-muted">Reason</span>
              <input
                type="text"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Why the key is turned"
                className="mt-1 min-h-11 w-full rounded-md border border-border bg-bg px-3 text-fg"
              />
            </label>
            <label className="block text-sm">
              <span className="text-xs uppercase tracking-wide text-muted">Expiry (seconds)</span>
              <input
                type="number"
                min="5"
                max="3600"
                value={seconds}
                onChange={(event) => setSeconds(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-border bg-bg px-3 font-mono text-fg"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                armBypass(reason, by, Number(seconds));
                setReason("");
              }}
              disabled={!reason.trim() || !by.trim()}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg disabled:opacity-60"
            >
              Arm bypass
            </button>
            {(!reason.trim() || !by.trim()) && (
              <p className="text-xs text-muted">Reason and name are both required.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function Card({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "ok" | "alarm";
}) {
  return (
    <div className={`rounded-lg border bg-surface p-4 ${tone === "alarm" ? "border-alarm" : "border-border"}`}>
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 font-mono text-xl ${tone === "alarm" ? "text-alarm" : "text-primary"}`}>
        {value}
      </p>
    </div>
  );
}
