import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const runTests = !process.argv.includes("--no-test");

/** Load the TS version table without depending on a TypeScript loader. */
function loadVersions() {
  const target = pathToFileURL(join(root, "src/lib/meridian/versions.ts")).href;
  const code = `const m = await import(${JSON.stringify(target)}); console.log(JSON.stringify({ VERSIONS: m.VERSIONS, MAP_ROWS: m.MAP_ROWS }));`;
  const out = execFileSync(
    process.execPath,
    ["--experimental-strip-types", "--input-type=module", "-e", code],
    { cwd: root, encoding: "utf8" },
  );
  return JSON.parse(out);
}

const { VERSIONS, MAP_ROWS } = loadVersions();

const stage = join("/tmp", "meridian-cascade-pack");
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

const feature = [
  "# Feature map",
  "",
  "Rows are capabilities. Columns are versions. A mark means that version is where the capability is specified or shipped.",
  "",
];
const header = ["| Capability |", ...VERSIONS.map((version) => ` ${version.id} |`)].join("");
const rule = ["|---|", ...VERSIONS.map(() => "---:|")].join("");
feature.push(header, rule);
for (const row of MAP_ROWS) {
  const cells = VERSIONS.map((version) => (version.tags.includes(row.tag) ? " ● |" : " · |"));
  feature.push(`| ${row.label} |${cells.join("")}`);
}
feature.push(
  "",
  "V1 is implemented in Cascade Console. V2–V15 are specified in `versions/` and must not require a different node on the wall.",
);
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
index.push(
  "",
  "Full text is in the matching file. The same text is on the Versions screen of the console.",
  "",
);
writeFileSync(join(stage, "versions", "README.md"), index.join("\n"));

const skipInPack = (path) => {
  const name = basename(path);
  if (name === "node_modules" || name === "dist" || name === ".vercel") return false;
  if (name === "preview.log" || name === "status" || name === "og-pending") return false;
  if (name === "downloads") return false;
  return true;
};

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
  cpSync(join(root, entry), join(v1, entry), { recursive: true, filter: skipInPack });
}
cpSync(join(root, "public"), join(v1, "public"), {
  recursive: true,
  filter: (path) =>
    !path.includes(`${join("public", "downloads")}`) && !path.includes(`${join("public", "__grok")}`),
});
cpSync(join(root, "engineering/docker/Dockerfile"), join(v1, "Dockerfile"));
cpSync(join(root, "engineering/docker/docker-compose.yml"), join(v1, "docker-compose.yml"));
cpSync(join(root, "engineering/docker/e2e.sh"), join(v1, "e2e.sh"));
writeFileSync(
  join(v1, "V1-README.md"),
  [
    "# Cascade Console — source snapshot",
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

let domain = "skipped (--no-test)";
if (runTests) {
  try {
    domain = execFileSync(
      process.execPath,
      ["--experimental-strip-types", "--test", "src/lib/meridian/physics.test.ts"],
      { cwd: root, encoding: "utf8" },
    );
  } catch (error) {
    domain = `${error.stdout ?? ""}\n${error.stderr ?? ""}\nFAILED`;
    process.exitCode = 1;
  }
}

const report = [
  "# Test report — Cascade Console",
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
  "Build with `docker compose build && docker compose up`, then open the console on port 8080.",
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

// Minimal, dependency-free ZIP writer (deflate + CRC32).
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) c = crcTable[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function walk(dir, base = dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, base, out);
    else out.push(relative(base, full));
  }
  return out;
}

function writeZip(sourceDir, dest) {
  const entries = walk(sourceDir).sort();
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const rel of entries) {
    const data = readFileSync(join(sourceDir, rel));
    const nameBuf = Buffer.from(rel.split(sep).join("/"), "utf8");
    const crc = crc32(data);
    const compressed = deflateRawSync(data);
    const useDeflate = compressed.length < data.length;
    const body = useDeflate ? compressed : data;
    const method = useDeflate ? 8 : 0;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, nameBuf, body);
    central.push({ nameBuf, crc, compSize: body.length, size: data.length, method, offset });
    offset += local.length + nameBuf.length + body.length;
  }
  const cdStart = offset;
  for (const e of central) {
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 8);
    cd.writeUInt16LE(e.method, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0, 14);
    cd.writeUInt32LE(e.crc, 16);
    cd.writeUInt32LE(e.compSize, 20);
    cd.writeUInt32LE(e.size, 24);
    cd.writeUInt16LE(e.nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(e.offset, 42);
    chunks.push(cd, e.nameBuf);
    offset += cd.length + e.nameBuf.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(central.length, 8);
  end.writeUInt16LE(central.length, 10);
  end.writeUInt32LE(offset - cdStart, 12);
  end.writeUInt32LE(cdStart, 16);
  end.writeUInt16LE(0, 20);
  chunks.push(end);
  writeFileSync(dest, Buffer.concat(chunks));
}

const zipPath = join(root, "public/downloads/meridian-cascade-kit.zip");
mkdirSync(dirname(zipPath), { recursive: true });
rmSync(zipPath, { force: true });
writeZip(stage, zipPath);
console.log("pack", zipPath);
