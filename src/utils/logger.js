const LEVELS = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 99
};

function formatTime(date = new Date()) {
  const pad = (n, len = 2) => String(n).padStart(len, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

function formatMeta(meta) {
  if (!meta || typeof meta !== "object") return "";
  const parts = [];
  for (const [k, v] of Object.entries(meta)) {
    if (v === undefined || v === null || v === "") continue;
    const str = typeof v === "string" ? (/\s/.test(v) ? `"${v}"` : v) : String(v);
    parts.push(`${k}=${str}`);
  }
  return parts.length ? " " + parts.join(" ") : "";
}

export function createLogger(levelName = process.env.LOG_LEVEL || "info", prefix = "") {
  const minLevel = LEVELS[String(levelName || "info").toLowerCase()] ?? LEVELS.info;

  function write(level, stage, message, meta) {
    if (LEVELS[level] < minLevel) return;
    const ts = formatTime();
    const tag = prefix ? `[${prefix}] ` : "";
    const st = stage ? `[${stage}] ` : "";
    const line = `[${ts}] ${tag}${st}${message}${formatMeta(meta)}`;
    if (level === "error") {
      console.error(line);
    } else if (level === "warn") {
      console.warn(line);
    } else {
      console.log(line);
    }
  }

  return {
    debug: (stage, msg, meta) => write("debug", stage, msg, meta),
    info: (stage, msg, meta) => write("info", stage, msg, meta),
    warn: (stage, msg, meta) => write("warn", stage, msg, meta),
    error: (stage, msg, meta) => write("error", stage, msg, meta),
    child(childPrefix) {
      const next = prefix ? `${prefix}:${childPrefix}` : childPrefix;
      return createLogger(levelName, next);
    }
  };
}
