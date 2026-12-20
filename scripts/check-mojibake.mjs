import fs from "node:fs";
import path from "node:path";

const ignoredDirectories = new Set([
  ".git",
  ".next",
  "node_modules",
  "test-results",
  "fix-evidence",
  ".vscode",
]);
const sourceExtensions = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".json",
  ".sql",
  ".csv",
  ".tsv",
]);
const markers = [
  String.fromCodePoint(0x0432, 0x0402),
  String.fromCodePoint(0x00d0),
  String.fromCodePoint(0x00c3),
  String.fromCodePoint(0x00c4),
  String.fromCodePoint(0x00d1),
];

function walk(directory, files = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath, files);
    else if (sourceExtensions.has(path.extname(entry.name).toLowerCase())) {
      files.push(fullPath);
    }
  }
  return files;
}

const root = process.cwd();
const failures = [];

for (const file of walk(root)) {
  const content = fs.readFileSync(file, "utf8");
  const lines = content.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (markers.some((marker) => line.includes(marker))) {
      failures.push(`${path.relative(root, file)}:${index + 1}`);
    }
  });
}

if (failures.length > 0) {
  console.error("Suspicious mojibake markers found:");
  failures.forEach((location) => console.error(`  ${location}`));
  process.exitCode = 1;
} else {
  console.log("Mojibake scan passed.");
}
