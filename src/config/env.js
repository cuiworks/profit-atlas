import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(__dirname, "..", "..");

function parseDotEnv(content) {
  const result = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

export function loadEnvFile(envFilePath = path.join(PROJECT_ROOT, ".env")) {
  if (!fs.existsSync(envFilePath)) return;
  const parsed = parseDotEnv(fs.readFileSync(envFilePath, "utf8"));
  for (const [key, val] of Object.entries(parsed)) {
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function toInt(val, fallback) {
  const n = Number.parseInt(val, 10);
  return Number.isFinite(n) ? n : fallback;
}

function toOptionalFloat(val) {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim().toLowerCase();
  if (!trimmed || trimmed === "auto" || trimmed === "default") return null;
  const n = Number.parseFloat(trimmed);
  return Number.isFinite(n) ? n : null;
}

function toOptionalString(val) {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim().toLowerCase();
  if (!trimmed || trimmed === "auto" || trimmed === "default") return null;
  return trimmed;
}

function toBool(val, fallback) {
  if (val === undefined || val === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(val).toLowerCase());
}

export function getConfig() {
  loadEnvFile();

  const rawDbPath = process.env.DATABASE_PATH || "./data/p2flat.db";
  const databasePath =
    rawDbPath === ":memory:"
      ? ":memory:"
      : path.isAbsolute(rawDbPath)
        ? rawDbPath
        : path.resolve(PROJECT_ROOT, rawDbPath);

  const aiBaseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const aiApiKey = (process.env.AI_API_KEY || "").trim();

  return {
    host: process.env.HOST || "0.0.0.0",
    port: toInt(process.env.PORT, 3000),
    logLevel: (process.env.LOG_LEVEL || "info").trim().toLowerCase(),
    databasePath,
    ai: {
      baseUrl: aiBaseUrl,
      apiKey: aiApiKey,
      model: process.env.AI_MODEL || "gpt-4o-mini",
      temperature: toOptionalFloat(process.env.AI_TEMPERATURE),
      reasoningEffort: toOptionalString(process.env.AI_REASONING_EFFORT),
      useJsonResponseFormat: toBool(process.env.AI_RESPONSE_FORMAT_JSON, true),
      timeoutMs: toInt(process.env.AI_TIMEOUT_MS, 90000),
      fallbackDemo: toBool(process.env.AI_FALLBACK_DEMO, true),
      configured: aiApiKey.length > 0
    }
  };
}
