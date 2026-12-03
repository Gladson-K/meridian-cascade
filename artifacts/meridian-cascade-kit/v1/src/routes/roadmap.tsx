import { createFileRoute } from "@tanstack/react-router";
import { MAP_ROWS, VERSIONS } from "@/lib/meridian/versions";

export const Route = createFileRoute("/roadmap")({ component: Roadmap });

function Roadmap() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Fifteen versions, one kit</h1>
        <p className="mt-1 max-w-xl text-sm text-muted">
          V1 is running. V2 through V15 are specified so the hardware you mount now is not thrown away when the record, the fleet, or the BMS show up.
        </p>
      </div>

      <section className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[52rem] border-collapse text-left text-xs">
          <thead className="bg-surface text-muted">
            <tr>
              <th className="sticky left-0 bg-surface px-3 py-2 font-medium">Capability</th>
              {VERSIONS.map((version) => (
                <th key={version.id} className="px-2 py-2 text-center font-mono font-medium">
                  {version.id.replace("V", "")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MAP_ROWS.map((row) => (
              <tr key={row.tag} className="border-t border-border">
                <th className="sticky left-0 bg-bg px-3 py-2 text-left font-medium text-fg">{row.label}</th>
                {VERSIONS.map((version) => {
                  const on = version.tags.includes(row.tag);
                  return (
                    <td key={version.id} className="px-2 py-2 text-center">
                      <span className={on ? "text-primary" : "text-border"}>{on ? "●" : "·"}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="flex flex-col gap-3">
        {VERSIONS.map((version) => (
          <details key={version.id} className="rounded-lg border border-border bg-surface px-4 py-3" open={version.status === "implemented"}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
              <span className="text-base font-medium">
                {version.id} · {version.name}
              </span>
              <span className={`font-mono text-xs ${version.status === "implemented" ? "text-primary" : "text-muted"}`}>
                {version.status === "implemented" ? "In this console" : "Specified"}
              </span>
            </summary>
            <p className="mt-2 text-sm text-fg">{version.intent}</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Block title="Features" items={version.features} />
              <Block title="Hardware" items={version.hardware} />
              <Block title="Software" items={version.software} />
              <Block title="Acceptance" items={version.acceptance} />
            </div>
            <div className="mt-3">
              <Block title="Not claimed" items={version.notClaimed} />
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-xs font-medium text-muted">{title}</h3>
      <ul className="mt-1 flex flex-col gap-1 text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
