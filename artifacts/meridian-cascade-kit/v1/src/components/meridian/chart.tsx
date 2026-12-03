import { useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatSim } from "@/lib/meridian/physics";
import { useMeridian } from "@/lib/meridian/store";
import { ink } from "@/lib/meridian/theme";

export function CascadeChart() {
  const history = useMeridian((s) => s.sim.history);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">Reported pressure</h2>
        <p className="font-mono text-xs text-muted">Pa, gauge</p>
      </div>
      <div className="h-52 w-full">
        {ready ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={ink.border} vertical={false} />
              <XAxis
                dataKey="t"
                tickFormatter={(value) => formatSim(Number(value))}
                stroke={ink.muted}
                tick={{ fill: ink.muted, fontSize: 11 }}
                minTickGap={28}
              />
              <YAxis
                stroke={ink.muted}
                tick={{ fill: ink.muted, fontSize: 11 }}
                width={36}
                domain={["auto", "auto"]}
              />
              <Tooltip
                contentStyle={{
                  background: ink.surface,
                  border: `1px solid ${ink.border}`,
                  borderRadius: 8,
                  color: ink.fg,
                }}
                labelFormatter={(value) => formatSim(Number(value))}
              />
              <Line type="monotone" dataKey="corridor" name="Corridor" stroke={ink.muted} dot={false} strokeWidth={1.5} isAnimationActive={false} />
              <Line type="monotone" dataKey="gown" name="Gown" stroke={ink.fg} dot={false} strokeWidth={1.5} isAnimationActive={false} />
              <Line type="monotone" dataKey="airlock" name="Airlock" stroke={ink.primary} dot={false} strokeWidth={1.5} isAnimationActive={false} />
              <Line type="monotone" dataKey="highcare" name="High-care" stroke={ink.primary} dot={false} strokeWidth={3} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full rounded-md bg-surface-2" />
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
        <li>Thin corridor</li>
        <li className="text-fg">Gown</li>
        <li className="text-primary">Airlock</li>
        <li className="font-medium text-primary">High-care</li>
      </ul>
    </section>
  );
}
