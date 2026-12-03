import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { VERSIONS, MAP_ROWS } = await import("../src/lib/meridian/versions.ts");

const stage = "/tmp/meridian-cascade-pack";
rmSync(stage, { recursive: true, force: true });
mkdirSync(join(stage, "versions"), { recursive: true });

for (const name of [
  "README.md",
  "RESEARCH.md",
  "HARDWARE-KIT.md",
  "SETUP-CRITERIA.md",
  "ARCHITECTURE.md",
  "DOCKER.md",
]) {
  cpSync(join(root, "engineering", name), join(stage, name));
}

const feature = ["# Feature map", "", "Rows are capabilities. Columns are versions. A mark means that version is where the capability is specified or shipped.", ""];
const header = ["| Capability |", ...VERSIONS.map((version) => ` ${version.id} |`)].join("");
const rule = ["|---|", ...VERSIONS.map(() => "---:|")].join("");
feature.push(header, rule);
for (const row of MAP_ROWS) {
  const cells = VERSIONS.map((version) => (version.tags.includes(row.tag) ? " ● |" : " · |"));
  feature.push(`| ${row.label} |${cells.join("")}`);
}
feature.push("", "V1 is implemented in Cascade Console. V2–V15 are specified in `versions/` and must not require a different node on the wall.");
feature.push("");
writeFileSync(join(stage, "FEATURE-MAP.md"), feature.join("\n"));

const index = ["# Versions", "", "| Version | Name | State |", "|---|---|---|"];
for (const version of VERSIONS) {
  const file = `${version.id}.md`;
  index.push(`| ${version.id} | ${version.name} | ${version.status} |`);
  const body = [
    `# ${version.id} — ${version.name}`,
    "",
    `Status: **${version.status === "implemented" ? "implemented in Cascade Console" : "specified, not in the V1 console"}**`,
    "",
    "## Intent",
    "",
    version.intent,
    "",
    "## Features",
    "",
    ...version.features.map((item) => `- ${item}`),
    "",
    "## Hardware",
    "",
    ...version.hardware.map((item) => `- ${item}`),
    "",
    "## Software",
    "",
    ...version.software.map((item) => `- ${item}`),
    "",
    "## Acceptance",
    "",
    ...version.acceptance.map((item) => `- ${item}`),
    "",
    "## Not claimed",
    "",
    ...version.notClaimed.map((item) => `- ${item}`),
    "",
    "## Feature-map tags",
    "",
    version.tags.join(", "),
    "",
  ];
  writeFileSync(join(stage, "versions", file), body.join("\n"));
}
index.push("", "Full text is in the matching file. The same text is on the Versions screen of the console.", "");
writeFileSync(join(stage, "versions", "README.md"), index.join("\n"));

const v1 = join(stage, "v1");
mkdirSync(v1, { recursive: true });
for (const entry of [
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "vite.config.ts",
  "vercel.json",
  "src",
  "server",
  "scripts",
  "migrations",
  ".grok",
]) {
  cpSync(join(root, entry), join(v1, entry), { recursive: true });
}
cpSync(join(root, "public"), join(v1, "public"), {
  recursive: true,
  filter: (path) => !path.includes(`${join("public", "downloads")}`),
});
cpSync(join(root, "engineering/docker/Dockerfile"), join(v1, "Dockerfile"));
cpSync(join(root, "engineering/docker/docker-compose.yml"), join(v1, "docker-compose.yml"));
cpSync(join(root, "engineering/docker/e2e.sh"), join(v1, "e2e.sh"));
writeFileSync(
  join(v1, "V1-README.md"),
  [
    "# Cascade Console v1 — source snapshot",
    "",
    "This tree is the application. Build it with Docker from this directory:",
    "",
    "```bash",
    "docker compose build",
    "docker compose up",
    "```",
    "",
    "Domain suite, no image required:",
    "",
    "```bash",
    "node --experimental-strip-types --test src/lib/meridian/physics.test.ts",
    "```",
    "",
    "See ../DOCKER.md and ../TEST-REPORT.md.",
    "",
  ].join("\n"),
);

let domain = "";
try {
  domain = execFileSync(
    "node",
    ["--experimental-strip-types", "--test", "src/lib/meridian/physics.test.ts"],
    { cwd: root, encoding: "utf8" },
  );
} catch (error) {
  domain = `${error.stdout ?? ""}\n${error.stderr ?? ""}\nFAILED`;
  process.exitCode = 1;
}

let dockerNote = "Docker was not installed in the environment that built this pack. The domain suite above is the end-to-end check of the kit rules. The image definition in v1/ is the same production build.";
try {
  execFileSync("docker", ["--version"], { stdio: "ignore" });
  dockerNote = "Docker is installed. Run v1/e2e.sh from a machine with the daemon to build the image and request the console.";
} catch {
  /* absent */
}

const report = [
  "# Test report — Cascade Console v1",
  "",
  "Generated when the engineering pack was built.",
  "",
  "## Domain suite",
  "",
  "```",
  domain.trim(),
  "```",
  "",
  "## Container",
  "",
  dockerNote,
  "",
  "## What passed means",
  "",
  "- Quiet hold stays ordered for three minutes, relay PERMIT.",
  "- Both airlock doors go critical and INHIBIT.",
  "- Starved high-care supply reverses the cascade.",
  "- A loaded HEPA is visible.",
  "- A witness offset by 14 Pa splits. A silent witness breaks the record.",
  "- A propped outer door in monsoon weather wets gowning.",
  "- An ajar high-care door latches dwell and arms recovery when it closes.",
  "- The dossier names the plant, the inhibit bit, and the prohibition on using it as a batch release.",
  "",
].join("\n");
writeFileSync(join(stage, "TEST-REPORT.md"), report);

const zipPath = join(root, "public/downloads/meridian-cascade-kit.zip");
mkdirSync(dirname(zipPath), { recursive: true });
rmSync(zipPath, { force: true });
execFileSync("python3", ["-c", `
import os, zipfile
stage = ${JSON.stringify(stage)}
dest = ${JSON.stringify(zipPath)}
with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as z:
    for dirpath, _, files in os.walk(stage):
        for name in files:
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, stage)
            z.write(full, os.path.join("meridian-cascade-kit", rel))
print(dest, os.path.getsize(dest))
`]);

const artifact = join(root, "artifacts/meridian-cascade-kit.zip");
mkdirSync(dirname(artifact), { recursive: true });
cpSync(zipPath, artifact);
console.log("pack", zipPath);
