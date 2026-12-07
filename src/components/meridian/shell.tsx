import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { activeAlarms, formatSim, PLANT } from "@/lib/meridian/physics";
import { useMeridian } from "@/lib/meridian/store";

const NAV = [
  { to: "/", label: "Deck" },
  { to: "/lab", label: "Lab" },
  { to: "/calibration", label: "Calibration" },
  { to: "/recovery", label: "Recovery" },
  { to: "/interlock", label: "Interlock" },
  { to: "/ledger", label: "Ledger" },
  { to: "/kit", label: "Kit" },
  { to: "/roadmap", label: "Versions" },
] as const;

function toneOf(critical: boolean, any: boolean): "lost" | "watch" | "hold" {
  if (critical) return "lost";
  if (any) return "watch";
  return "hold";
}

export function Shell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const sim = useMeridian((s) => s.sim);
  const alarms = activeAlarms(sim);
  const critical = alarms.some((alarm) => alarm.severity === "critical");
  const tone = toneOf(critical, alarms.length > 0);
  const label = tone === "lost" ? "Cascade lost" : tone === "watch" ? "Needs a look" : "Cascade holding";
  const pill =
    tone === "lost"
      ? "bg-alarm text-bg"
      : tone === "watch"
        ? "bg-surface-2 text-fg"
        : "bg-primary text-primary-fg";

  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="sticky top-0 z-20 border-b border-border bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="font-mono text-xs text-muted">Fieldline · {PLANT.kit}</p>
            <p className="truncate text-lg font-semibold leading-tight">Meridian Cascade</p>
          </div>
          <div className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium ${pill}`}>{label}</div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3" aria-label="Sections">
          {NAV.map((item) => {
            const on = item.to === "/" ? path === "/" : path.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex min-h-11 shrink-0 items-center rounded-md px-3 text-sm ${
                  on ? "bg-primary text-primary-fg" : "bg-surface text-muted"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-5">{children}</div>
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 pb-10 font-mono text-xs text-muted">
        <span>
          {PLANT.name} · {PLANT.line}
        </span>
        <span>Sim {formatSim(sim.t)} · relay {sim.interlock}</span>
      </footer>
    </div>
  );
}
