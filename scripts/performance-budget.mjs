import fs from "fs";
import path from "path";
import zlib from "zlib";

const root = process.cwd();
const chunksRoot = path.join(root, ".next", "static", "chunks");
const lighthousePath = path.join(root, ".lighthouse", "report-production.json");
const buildManifestPath = path.join(root, ".next", "build-manifest.json");

function routeFirstLoadReport() {
  if (!fs.existsSync(buildManifestPath)) return;
  const manifest = JSON.parse(fs.readFileSync(buildManifestPath, "utf8"));
  const routes = [
    ["/", "/page"],
    ["/grades/8", "/grades/[grade]/page"],
    ["/quiz", "/quiz/page"],
    ["/league", "/league/page"],
  ];
  const uniqueFiles = (entries) => [...new Set(entries)];
  console.log("Route JavaScript chunks:");
  for (const [route, key] of routes) {
    const entry = manifest.pagesChunkGroupBootstrapParams?.[key];
    const files = uniqueFiles([...(manifest.rootMainFiles || []), ...(entry?.otherChunks || [])]);
    const gzipBytes = files.reduce((total, file) => {
      const full = path.join(root, ".next", file);
      return total + (fs.existsSync(full) ? zlib.gzipSync(fs.readFileSync(full)).length : 0);
    }, 0);
    console.log(`- ${route}: ${(gzipBytes / 1024).toFixed(1)} KB gz`);
  }
}

routeFirstLoadReport();

const jsFiles = [];
function walk(directory) {
  if (!fs.existsSync(directory)) return;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".js")) jsFiles.push(full);
  }
}
walk(chunksRoot);

const chunks = jsFiles
  .map((file) => ({
    file: path.relative(root, file),
    gzipBytes: zlib.gzipSync(fs.readFileSync(file)).length,
  }))
  .sort((a, b) => b.gzipBytes - a.gzipBytes);

const limitBytes = 150 * 1024;
const oversized = chunks.filter((chunk) => chunk.gzipBytes > limitBytes);
console.log("Largest JavaScript chunks:");
for (const chunk of chunks.slice(0, 10)) {
  console.log(`- ${chunk.file}: ${(chunk.gzipBytes / 1024).toFixed(1)} KB gz`);
}

if (fs.existsSync(lighthousePath)) {
  const report = JSON.parse(fs.readFileSync(lighthousePath, "utf8"));
  const lcp = report.audits["largest-contentful-paint"]?.numericValue;
  const cls = report.audits["cumulative-layout-shift"]?.numericValue;
  const performance = report.categories?.performance?.score;
  console.log(`Lighthouse production: performance=${performance === null ? "N/A" : performance * 100}, LCP=${lcp ? (lcp / 1000).toFixed(2) + "s" : "N/A"}, CLS=${cls ?? "N/A"}`);
}

if (oversized.length) {
  console.error(`Performance budget failed: ${oversized.length} JavaScript chunk(s) exceed 150 KB gzipped.`);
  process.exit(1);
}
console.log("Performance budget passed: no JavaScript chunk exceeds 150 KB gzipped.");
