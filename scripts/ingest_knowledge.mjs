#!/usr/bin/env node
/**
 * Merux Authorized Document Ingestion & License Verification CLI (Zero-Dependency ESM)
 *
 * Usage:
 *   node scripts/ingest_knowledge.mjs --file path/to/doc.md --title "..." --author "..." --license CC-BY-4.0 --lang ru
 *
 * Enforces strict commercial copyright policy:
 *   - Category A (CC0, CC-BY, MIT, Apache-2.0, Public-Domain, Merux-Original) -> approved
 *   - Category B (CC-BY-NC*, All-Rights-Reserved) -> rejected (never enters production)
 *   - Category C (Unknown / Unverified) -> quarantined in knowledge/sources/quarantined/
 *   - Category D (Written-License with --permission-evidence) -> approved
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const KNOWLEDGE_DIR = path.join(ROOT, "knowledge");
const REGISTRY_PATH = path.join(KNOWLEDGE_DIR, "sources", "metadata", "registry.json");
const APPROVED_DIR = path.join(KNOWLEDGE_DIR, "sources", "approved");
const QUARANTINED_DIR = path.join(KNOWLEDGE_DIR, "sources", "quarantined");

const SUPPORTED_EXTS = new Set([".md", ".txt", ".html", ".htm", ".json", ".cnxml"]);
const CATEGORY_A = new Set(["CC0-1.0", "CC-BY-4.0", "CC-BY-3.0", "MIT", "Apache-2.0", "Public-Domain", "Merux-Original"]);
const CATEGORY_B = new Set(["CC-BY-NC-4.0", "CC-BY-NC-SA-4.0", "CC-BY-NC-ND-4.0", "All-Rights-Reserved"]);

export function classifyLicense(license, permissionEvidence = "") {
  const lic = String(license || "").trim();
  if (!lic || /^unknown|unverified$/i.test(lic)) {
    return { category: "C", commercial_use_allowed: false, status: "quarantined" };
  }
  if (CATEGORY_B.has(lic) || /NC|NonCommercial|All-Rights-Reserved/i.test(lic)) {
    return { category: "B", commercial_use_allowed: false, status: "rejected_non_commercial" };
  }
  if (CATEGORY_A.has(lic)) {
    return { category: "A", commercial_use_allowed: true, status: "approved" };
  }
  if (/^Written-License$/i.test(lic) && String(permissionEvidence || "").trim().length > 3) {
    return { category: "D", commercial_use_allowed: true, status: "approved" };
  }
  return { category: "C", commercial_use_allowed: false, status: "quarantined" };
}

export function sanitizeUntrustedPassage(text) {
  return String(text || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?/gi, "[REDACTED_DIRECTIVE]")
    .replace(/^\s*(?:system|assistant|developer)\s*:/gim, "[ROLE_LABEL]:")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function chunkStructuredText(rawText, docMeta) {
  const lines = String(rawText || "").split(/\r?\n/);
  const chunks = [];
  let currentChapter = docMeta.title || "General";
  let currentSection = "Overview";
  let buf = [];
  let seq = 1;

  const flush = () => {
    const content = sanitizeUntrustedPassage(buf.join("\n"));
    buf = [];
    if (content.length < 40) return;
    chunks.push({
      document_id: docMeta.document_id,
      title: docMeta.title,
      author: docMeta.author,
      language: docMeta.language,
      license: docMeta.license,
      commercial_use_allowed: docMeta.commercial_use_allowed,
      chapter: currentChapter,
      section: currentSection,
      chunk_id: `${docMeta.document_id}_c${String(seq++).padStart(3, "0")}`,
      content: content.slice(0, 1800),
      content_type: /[=÷×*/].*\b(?:revenue|cogs|profit|margin|выручк|прибыль|маржа|түсім|пайда)\b/i.test(content)
        ? "formula_and_explanation"
        : "educational_explanation"
    });
  };

  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+)$/);
    const h2 = line.match(/^#{2,3}\s+(.+)$/);
    if (h1) {
      flush();
      currentChapter = h1[1].trim();
      currentSection = "Overview";
      continue;
    }
    if (h2) {
      flush();
      currentSection = h2[1].trim();
      continue;
    }
    buf.push(line);
    if (buf.join("\n").length >= 1400 && line.trim() === "") {
      flush();
    }
  }
  flush();
  return chunks;
}

function decodeXmlEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

/**
 * Converts OpenStax MathML (<m:math>) blocks into clean readable ASCII/UTF-8 formulas
 * (e.g., <m:mfrac><m:mrow>A</m:mrow><m:mrow>B</m:mrow></m:mfrac> -> "(A) / (B)")
 * so mathematical notation is NEVER corrupted or flattened into gibberish.
 */
export function mathMlToText(mathXml) {
  let s = String(mathXml || "");
  // Convert fractions iteratively from innermost out
  for (let iter = 0; iter < 5; iter++) {
    const prev = s;
    s = s.replace(
      /<m:mfrac[^>]*>\s*<m:mrow[^>]*>([\s\S]*?)<\/m:mrow>\s*<m:mrow[^>]*>([\s\S]*?)<\/m:mrow>\s*<\/m:mfrac>/gi,
      (_m, num, den) => `(${num.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}) / (${den.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()})`
    );
    s = s.replace(
      /<m:mfrac[^>]*>\s*<m:[a-z]+[^>]*>([\s\S]*?)<\/m:[a-z]+>\s*<m:[a-z]+[^>]*>([\s\S]*?)<\/m:[a-z]+>\s*<\/m:mfrac>/gi,
      (_m, num, den) => `(${num.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}) / (${den.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()})`
    );
    if (s === prev) break;
  }
  return decodeXmlEntities(s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

/**
 * Converts OpenStax CNXML (<table ...>, <m:math>, <section>, <title>, <para>, <list>)
 * into structured Markdown preserving headings, formulas, and pipe tables.
 */
export function cnxmlToMarkdown(rawXml) {
  let xml = String(rawXml || "");
  // Extract module title
  const topTitle = decodeXmlEntities((xml.match(/<title>([\s\S]*?)<\/title>/i) || ["", ""])[1].replace(/<[^>]+>/g, "").trim());
  const contentMatch = xml.match(/<content>([\s\S]*?)<\/content>/i);
  let body = contentMatch ? contentMatch[1] : xml;

  // Remove non-textual metadata/figure media tags while keeping captions
  body = body.replace(/<media[\s\S]*?<\/media>/gi, "");

  // 1. Convert MathML blocks first so formulas stay intact inside paragraphs/equations
  body = body.replace(/<m:math[\s\S]*?<\/m:math>/gi, (m) => ` ${mathMlToText(m)} `);

  // 2. Convert CNXML <table> into clean Markdown pipe tables
  body = body.replace(/<table[\s\S]*?<\/table>/gi, (tbl) => {
    const tblTitle = decodeXmlEntities((tbl.match(/<title>([\s\S]*?)<\/title>/i) || ["", ""])[1].replace(/<[^>]+>/g, "").trim());
    const rows = [...tbl.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/gi)].map((r) =>
      [...r[1].matchAll(/<entry[^>]*>([\s\S]*?)<\/entry>/gi)].map((e) =>
        decodeXmlEntities(e[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
      )
    ).filter((r) => r.some(Boolean));
    if (!rows.length) return "";
    const cols = Math.max(...rows.map((r) => r.length));
    const padRow = (r) => Array.from({ length: cols }, (_, i) => (r[i] || "").replace(/\|/g, "/"));
    const mdLines = [];
    if (tblTitle) mdLines.push(`\n### Table: ${tblTitle}`);
    mdLines.push(`| ${padRow(rows[0]).join(" | ")} |`);
    mdLines.push(`| ${Array.from({ length: cols }, () => "---").join(" | ")} |`);
    for (const r of rows.slice(1)) {
      mdLines.push(`| ${padRow(r).join(" | ")} |`);
    }
    return "\n" + mdLines.join("\n") + "\n";
  });

  // 3. Preserve section headings and paragraphs
  body = body.replace(/<section[^>]*>\s*<title>([\s\S]*?)<\/title>/gi, (_m, t) =>
    `\n\n## ${decodeXmlEntities(t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())}\n\n`
  );
  body = body.replace(/<title>([\s\S]*?)<\/title>/gi, (_m, t) =>
    `\n\n### ${decodeXmlEntities(t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())}\n\n`
  );
  body = body.replace(/<item[^>]*>([\s\S]*?)<\/item>/gi, (_m, t) =>
    `\n- ${decodeXmlEntities(t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())}`
  );
  body = body.replace(/<\/para>/gi, "\n\n");
  body = body.replace(/<[^>]+>/g, " ");
  body = decodeXmlEntities(body)
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return topTitle ? `# ${topTitle}\n\n${body}` : body;
}

export function ingestDocument({
  filePath,
  title,
  author = "Unknown",
  publisher = "",
  year = "",
  edition = "",
  chapterOverride = "",
  license = "Unknown",
  lang = "ru",
  sourceUrl = "",
  permissionEvidence = ""
}) {
  const absPath = path.resolve(filePath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`File not found: ${absPath}`);
  }
  const ext = path.extname(absPath).toLowerCase();
  if (!SUPPORTED_EXTS.has(ext)) {
    throw new Error(`Unsupported format '${ext}'. Supported native formats: ${[...SUPPORTED_EXTS].join(", ")}. Convert PDF/EPUB/DOCX to Markdown/TXT first.`);
  }

  const rawBuf = fs.readFileSync(absPath);
  const checksum = crypto.createHash("sha256").update(rawBuf).digest("hex");
  const licCheck = classifyLicense(license, permissionEvidence);
  const docId = `doc_${checksum.slice(0, 10)}`;

  const meta = {
    document_id: docId,
    title: title || path.basename(absPath, ext),
    author,
    publisher,
    publication_year: year,
    edition,
    chapter_ref: chapterOverride || "",
    language: lang,
    license,
    source_url: sourceUrl || absPath,
    checksum_sha256: checksum,
    imported_at: new Date().toISOString().slice(0, 10),
    ...licCheck
  };

  if (licCheck.category === "B") {
    return { status: "rejected_non_commercial", meta, chunksCount: 0, outputPath: null };
  }

  let text;
  if (ext === ".cnxml") {
    text = cnxmlToMarkdown(rawBuf.toString("utf8"));
  } else if (ext === ".json") {
    text = JSON.stringify(JSON.parse(rawBuf.toString("utf8")), null, 2);
  } else {
    text = rawBuf.toString("utf8");
  }
  const chunks = chunkStructuredText(text, meta);
  const outDir = licCheck.commercial_use_allowed ? APPROVED_DIR : QUARANTINED_DIR;
  fs.mkdirSync(outDir, { recursive: true });
  const outputPath = path.join(outDir, `${docId}.json`);
  fs.writeFileSync(outputPath, JSON.stringify({ meta, chunks }, null, 2));

  // Register metadata without duplicates
  if (fs.existsSync(REGISTRY_PATH)) {
    const reg = JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8"));
    const idx = (reg.sources || []).findIndex((s) => s.source_id === docId || s.checksum_sha256 === checksum);
    const entry = { source_id: docId, ...meta };
    if (idx >= 0) reg.sources[idx] = entry;
    else reg.sources.push(entry);
    reg.updated_at = meta.imported_at;
    fs.writeFileSync(REGISTRY_PATH, JSON.stringify(reg, null, 2));
  }

  return { status: licCheck.status, meta, chunksCount: chunks.length, outputPath };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const getArg = (flag) => {
    const i = args.indexOf(flag);
    return i !== -1 && args[i + 1] ? args[i + 1] : "";
  };
  const filePath = getArg("--file");
  if (!filePath) {
    console.log("Usage: node scripts/ingest_knowledge.mjs --file <doc.md|txt|html|json> --title '...' --author '...' --license <CC-BY-4.0|MIT|Public-Domain> --lang <ru|kk|en>");
    process.exit(0);
  }
  const res = ingestDocument({
    filePath,
    title: getArg("--title"),
    author: getArg("--author") || "Unknown",
    license: getArg("--license") || "Unknown",
    lang: getArg("--lang") || "ru",
    sourceUrl: getArg("--source-url"),
    permissionEvidence: getArg("--permission-evidence")
  });
  console.log(JSON.stringify(res, null, 2));
}
