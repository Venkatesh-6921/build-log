// The one gate for build-log: build the real site, serve it at /build-log/,
// then run every browser probe at the widths this project cares about.
//
//   npm run check
//
// Requires Microsoft Edge (the probes drive it over CDP) and `npm install`.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const probeDir = join(root, "scripts", "probes");
const PORT = 4174;
const BASE = "/build-log/";
const SITE = `http://localhost:${PORT}${BASE}`;
const RUN_TIMEOUT_MS = 180_000;

// The same matrix the project has been verified at: every gate at a desktop
// width, plus the phone widths where layout bugs actually show up.
const RUNS = [
  { name: "more", file: "build-log-more-probe.mjs", width: 1440 },
  { name: "more", file: "build-log-more-probe.mjs", width: 390 },
  { name: "animal", file: "build-log-animal-probe.mjs", width: 1440 },
  { name: "animal", file: "build-log-animal-probe.mjs", width: 390 },
  { name: "project", file: "build-log-project-probe.mjs", width: 1440 },
  { name: "project", file: "build-log-project-probe.mjs", width: 360 },
  { name: "reader", file: "build-log-reader-probe.mjs", width: 1440 },
  { name: "reader", file: "build-log-reader-probe.mjs", width: 390 },
  { name: "motion", file: "build-log-motion-probe.mjs", width: 1440 },
  { name: "motion", file: "build-log-motion-probe.mjs", width: 390 },
  { name: "pwa", file: "build-log-pwa-probe.mjs", width: 1440 },
];

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

if (!existsSync(join(root, "docs", "index.html"))) {
  console.error("docs/index.html is missing — run `npm run build` first.");
  process.exit(1);
}

for (const run of RUNS) {
  if (!existsSync(join(probeDir, run.file))) {
    console.error(`probe is missing: scripts/probes/${run.file}`);
    process.exit(1);
  }
}

let alreadyServing = false;
try {
  alreadyServing = (await fetch(SITE)).ok;
} catch {}
if (alreadyServing) {
  console.error(`${SITE} already answers. Stop the other preview server, then run again.`);
  process.exit(1);
}

const vite = join(root, "node_modules", "vite", "bin", "vite.js");
if (!existsSync(vite)) {
  console.error("vite is missing — run `npm install` first.");
  process.exit(1);
}

let previewLog = "";
const preview = spawn(
  process.execPath,
  [vite, "preview", "--base=/build-log/", "--port", String(PORT), "--strictPort"],
  { cwd: root, stdio: ["ignore", "pipe", "pipe"] },
);
preview.stdout.on("data", (chunk) => (previewLog += chunk));
preview.stderr.on("data", (chunk) => (previewLog += chunk));

async function waitForSite() {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (preview.exitCode !== null) break;
    try {
      if ((await fetch(SITE)).ok) return;
    } catch {}
    await sleep(200);
  }
  throw new Error(`the preview server did not start.\n${previewLog.trim()}`);
}

function runProbe(file, width) {
  return new Promise((done) => {
    const child = spawn(
      process.execPath,
      [join(probeDir, file), SITE, String(width)],
      { cwd: root, stdio: ["ignore", "pipe", "pipe"] },
    );
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    const timer = setTimeout(() => child.kill(), RUN_TIMEOUT_MS);
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ code, output });
    });
  });
}

console.log("build-log check");
console.log(`  site  ${SITE}`);
console.log(`  runs  ${RUNS.length}\n`);

const results = [];
try {
  await waitForSite();

  for (const [index, run] of RUNS.entries()) {
    process.stdout.write(`  ${String(index + 1).padStart(2)}/${RUNS.length}  ${run.name.padEnd(8)} ${String(run.width).padStart(4)}px  `);
    const started = Date.now();
    const { code, output } = await runProbe(run.file, run.width);
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    const counts = output.match(/(\d+)\/(\d+) checks passed/);
    const passed = counts ? Number(counts[1]) : 0;
    const total = counts ? Number(counts[2]) : 0;
    const ok = code === 0 && counts && passed === total;
    results.push({ ...run, ok, passed, total, output });

    console.log(ok ? `PASS  ${passed}/${total}  ${seconds}s` : `FAIL  ${passed}/${total}  ${seconds}s`);

    if (!ok) {
      const failures = output
        .split(/\r?\n/)
        .filter((line) => line.startsWith("FAIL"));
      const detail = failures.length
        ? failures
        : output.trim().split(/\r?\n/).slice(-20);
      for (const line of detail) console.log(`         ${line}`);
    }
  }
} finally {
  preview.kill();
}

const failed = results.filter((result) => !result.ok);
const checks = results.reduce((sum, result) => sum + result.total, 0);
const passedChecks = results.reduce((sum, result) => sum + result.passed, 0);

console.log("");
if (failed.length) {
  console.log(`${results.length - failed.length}/${results.length} runs passed · ${passedChecks}/${checks} checks`);
  console.log(`failed: ${failed.map((result) => `${result.name}@${result.width}`).join(", ")}`);
  process.exitCode = 1;
} else {
  console.log(`${results.length}/${results.length} runs passed · ${checks} checks`);
}
