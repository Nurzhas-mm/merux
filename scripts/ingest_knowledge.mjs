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

const SUPPORTED_EXTS = new Set([".md", ".txt", ".html", ".htm", ".json"]);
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

export function ingestDocument({ filePath, title, author = "Unknown", license = "Unknown", lang = "ru", sourceUrl = "", permissionEvidence = "" }) {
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

  const text = ext === ".json" ? JSON.stringify(JSON.parse(rawBuf.toString("utf8")), null, 2) : rawBuf.toString("utf8");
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
