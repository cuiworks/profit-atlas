import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { getConfig, PROJECT_ROOT } from "./config/env.js";
import { createDatabase } from "./db/database.js";
import { createGraphRepo } from "./db/graphRepo.js";
import { seedIfEmpty } from "./db/seed.js";
import { createAiService } from "./services/aiService.js";
import { createApiHandler } from "./routes/api.js";
import { createLogger } from "./utils/logger.js";

const PUBLIC_DIR = path.join(PROJECT_ROOT, "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function serveStatic(res, pathname) {
  const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const resolved = path.resolve(PUBLIC_DIR, relPath);
  if (!resolved.startsWith(PUBLIC_DIR) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Cache-Control": "no-cache"
  });
  fs.createReadStream(resolved).pipe(res);
}

export function createAppServer(customConfig) {
  const config = customConfig || getConfig();
  const logger = createLogger(config.logLevel);
  const db = createDatabase(config.databasePath);
  const repo = createGraphRepo(db);
  const seeded = seedIfEmpty(repo);
  if (seeded > 0) {
    logger.info("boot", "初始化示例商业版图", { inserted: seeded });
  }

  const aiService = createAiService(config.ai, { logger });
  const handleApi = createApiHandler({ config, repo, aiService, logger });

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }
    serveStatic(res, url.pathname);
  });

  return {
    server,
    db,
    repo,
    config,
    close() {
      return new Promise((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
      });
    }
  };
}

function getLanIpv4Addresses() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const entries of Object.values(nets)) {
    for (const info of entries || []) {
      if (info.family === "IPv4" && !info.internal) {
        ips.push(info.address);
      }
    }
  }
  return ips;
}

// Start server when run directly
if (process.argv[1]?.endsWith("server.js")) {
  const app = createAppServer();
  const { host, port, databasePath, ai } = app.config;

  app.server.listen(port, host, () => {
    if (host === "0.0.0.0" || host === "::") {
      console.log(`[p2flat] local:   http://localhost:${port}`);
      const lanIps = getLanIpv4Addresses();
      for (const ip of lanIps) {
        console.log(`[p2flat] network: http://${ip}:${port}`);
      }
    } else {
      console.log(`[p2flat] listening on http://${host}:${port}`);
    }
    console.log(`[p2flat] sqlite: ${databasePath} (${app.repo.count()} graphs)`);
    console.log(
      `[p2flat] ai mode: ${
        ai.configured
          ? `live (${ai.model}${ai.reasoningEffort ? `, reasoning=${ai.reasoningEffort}` : ""} @ ${ai.baseUrl})`
          : `demo fallback (set AI_API_KEY in .env for live AI)`
      }`
    );
  });

  const shutdown = async () => {
    console.log("\n[p2flat] shutting down...");
    await app.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
