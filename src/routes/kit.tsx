import { createFileRoute } from "@tanstack/react-router";
import { BOM } from "@/lib/meridian/kit";
import { useMeridian } from "@/lib/meridian/store";

export const Route = createFileRoute("/kit")({ component: KitPage });

function KitPage() {
  const checks = useMeridian((s) => s.checks);
  const toggleCheck = useMeridian((s) => s.toggleCheck);
  const done = checks.filter((item) => item.done).length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">The kit, not a dashboard</h1>
        <p className="mt-1 max-w-xl text-sm text-muted">
          MCK-1 is hardware and this console together. One high-care train. The problems it is built to catch are reversal, a bypassed airlock, a lying probe, a loaded filter, and a wet gown room.
        </p>
      </div>

      <section className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="bg-surface text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">SKU</th>
              <th className="px-3 py-2 font-medium">Item</th>
              <th className="px-3 py-2 font-medium">Qty</th>
              <th className="px-3 py-2 font-medium">Discipline</th>
              <th className="px-3 py-2 font-medium">Role</th>
            </tr>
          </thead>
          <tbody>
            {BOM.map((item) => (
              <tr key={item.sku} className="border-t border-border bg-bg">
                <td className="px-3 py-3 font-mono text-xs text-primary">{item.sku}</td>
                <td className="px-3 py-3">{item.name}</td>
                <td className="px-3 py-3 font-mono">{item.qty}</td>
                <td className="px-3 py-3 text-muted">{item.discipline}</td>
                <td className="px-3 py-3">{item.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-base font-semibold">Commissioning</h2>
          <p className="font-mono text-xs text-muted">
            {done} / {checks.length}
          </p>
        </div>
        <ul className="flex flex-col gap-2">
          {checks.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => toggleCheck(item.id)}
                aria-pressed={item.done}
                className="flex w-full min-h-11 items-start gap-3 rounded-lg border border-border bg-surface px-3 py-3 text-left"
              >
                <span
                  className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border ${
                    item.done ? "border-primary bg-primary text-primary-fg" : "border-border"
                  }`}
                  aria-hidden
                >
                  {item.done ? "✓" : ""}
                </span>
                <span>
                  <span className="block text-sm font-medium">{item.title}</span>
                  <span className="block text-sm text-muted">{item.detail}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-base font-semibold">Engineering pack</h2>
        <p className="mt-1 text-sm text-muted">
          Research, hardware, setup criteria, the feature map, and versions 1 through 15. Version 1 is this console.
        </p>
        <a
          href="/downloads/meridian-cascade-kit.zip"
          download
          className="mt-3 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg"
        >
          Download the pack
        </a>
      </section>
    </div>
  );
}
