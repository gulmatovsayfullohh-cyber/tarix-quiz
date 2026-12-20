import iconv from "iconv-lite";

const markers = [
  String.fromCodePoint(0x0432, 0x0402),
  String.fromCodePoint(0x00d0),
  String.fromCodePoint(0x00c3),
  String.fromCodePoint(0x00c4),
  String.fromCodePoint(0x00d1),
];
const markerPattern = new RegExp(
  markers.map((marker) => marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
  "g"
);
const apostrophePattern = /[\u2018\u2019\u02bb\u02bc\u02bd\uff07]/g;

function markerCount(value) {
  return [...value.matchAll(markerPattern)].length;
}

function questionMarkCount(value) {
  return (value.match(/\?/g) || []).length;
}

export function repairText(value) {
  let repaired = value;
  const suspiciousCount = markerCount(value);

  if (suspiciousCount > 0) {
    const candidates = ["win1251", "latin1", "win1252"]
      .map((encoding) => iconv.decode(iconv.encode(value, encoding), "utf8"))
      .filter(
        (candidate) =>
          !candidate.includes("\ufffd") &&
          markerCount(candidate) < suspiciousCount &&
          questionMarkCount(candidate) <= questionMarkCount(value)
      )
      .sort((left, right) => markerCount(left) - markerCount(right));
    if (candidates.length > 0) repaired = candidates[0];
  }

  return repaired.replace(apostrophePattern, "'");
}

export function repairSqlText(source) {
  let output = "";
  let index = 0;

  while (index < source.length) {
    if (source.startsWith("--", index)) {
      const end = source.indexOf("\n", index);
      const lineEnd = end < 0 ? source.length : end;
      output += repairText(source.slice(index, lineEnd));
      index = lineEnd;
      continue;
    }

    if (source.startsWith("/*", index)) {
      const end = source.indexOf("*/", index + 2);
      const commentEnd = end < 0 ? source.length : end + 2;
      output += repairText(source.slice(index, commentEnd));
      index = commentEnd;
      continue;
    }

    if (source[index] !== "'") {
      output += source[index];
      index += 1;
      continue;
    }

    let cursor = index + 1;
    let content = "";
    while (cursor < source.length) {
      if (source[cursor] === "'" && source[cursor + 1] === "'") {
        content += "'";
        cursor += 2;
      } else if (source[cursor] === "'") {
        cursor += 1;
        break;
      } else {
        content += source[cursor];
        cursor += 1;
      }
    }

    output += `'${repairText(content).replace(/'/g, "''")}'`;
    index = cursor;
  }

  return output;
}
