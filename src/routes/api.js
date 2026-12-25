import crypto from "node:crypto";
import {
  findNodeInTree,
  replaceChildrenInTree,
  validateAndNormalizeGraph
} from "../schema/graphSchema.js";
import { createLogger } from "../utils/logger.js";

const MAX_BODY_BYTES = 1024 * 1024; // 1MB

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("请求体超过 1MB 限制"), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("请求体不是有效的 JSON"), { statusCode: 400 }));
      }
    });
    req.on("error", reject);
  });
}

export function createApiHandler({ config, repo, aiService, logger }) {
  const baseLog = logger || createLogger(config.logLevel);

  return async function handleApi(req, res, url) {
    const pathname = url.pathname;
    const method = req.method || "GET";
    const reqId = `r_${crypto.randomBytes(2).toString("hex")}`;
    const log = baseLog.child(reqId);
    const tStart = Date.now();

    const finish = (statusCode, payload) => {
      sendJson(res, statusCode, payload);
      log.info("http", `<-- ${statusCode} ${method} ${pathname}`, {
        totalMs: `${Date.now() - tStart}ms`
      });
    };

    log.info("http", `--> ${method} ${pathname}${url.search || ""}`);

    try {
      // GET /api/health
      if (method === "GET" && pathname === "/api/health") {
        return finish(200, {
          ok: true,
          ai: {
            configured: config.ai.configured,
            model: config.ai.model,
            reasoningEffort: config.ai.reasoningEffort,
            fallbackDemo: config.ai.fallbackDemo
          },
          graphCount: repo.count(),
          tokenUsage: repo.getTotalUsage()
        });
      }

      // GET /api/graphs
      if (method === "GET" && pathname === "/api/graphs") {
        const query = url.searchParams.get("q") || "";
        const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 50)));
        const items = repo.list({ query, limit });
        log.info("db", "查询历史版图列表", { count: items.length, query: query || undefined });
        return finish(200, { items });
      }

      // POST /api/graphs/generate
      if (method === "POST" && pathname === "/api/graphs/generate") {
        const body = await readJsonBody(req);
        const prompt = String(body.prompt || "").trim();
        if (!prompt) {
          return finish(400, { error: "请输入一个日常生活中的商业切入点" });
        }

        log.info("generate", "收到版图生成任务", { prompt });
        const { schema, sourceMode, usage } = await aiService.generateGraph(prompt, { log });

        log.info("db", "写入 SQLite 持久化", { title: schema.trigger.label, sourceMode });
        const saved = repo.create({ prompt, sourceMode, schema, usage });
        log.info("generate", "版图生成与入库完成", {
          id: saved.id,
          title: saved.title,
          nodes: saved.nodeCount
        });

        return finish(201, {
          graph: saved,
          sourceMode,
          usage,
          totalTokenUsage: repo.getTotalUsage()
        });
      }

      // Match /api/graphs/:id/nodes/:nodeId/expand (supports arbitrary multi-level tree depth!)
      const expandMatch = pathname.match(/^\/api\/graphs\/([^/]+)\/nodes\/([^/]+)\/expand$/);
      if (method === "POST" && expandMatch) {
        const graphId = decodeURIComponent(expandMatch[1]);
        const nodeId = decodeURIComponent(expandMatch[2]);

        log.info("expand", "查找目标版图与节点", { graphId, nodeId });
        const record = repo.getById(graphId);
        if (!record) return finish(404, { error: "未找到该商业版图" });

        const found = findNodeInTree(record.schema.nodes, nodeId);
        if (!found) return finish(404, { error: "未找到该商业节点" });
        if (found.depth >= 6) {
          return finish(400, { error: "已达到最大下钻深度（6 级）" });
        }

        const lineage = [
          record.schema.trigger.label,
          ...found.ancestry.map((a) => a.label),
          found.node.label
        ].join(" → ");
        log.info("expand", "节点定位成功，准备深度拆解", { depth: found.depth, lineage });

        const { children, sourceMode, usage } = await aiService.expandNode(
          record.schema,
          found.node,
          found.ancestry,
          { log }
        );

        const updatedSchema = {
          ...record.schema,
          nodes: replaceChildrenInTree(record.schema.nodes, nodeId, children)
        };
        log.info("db", "更新递归节点树与累计 Token", { graphId, nodeId, children: children.length });
        const saved = repo.updateSchema(graphId, updatedSchema, usage);
        log.info("expand", "节点深度拆解完成", { graphId, nodeId });

        return finish(200, {
          graph: saved,
          sourceMode,
          usage,
          totalTokenUsage: repo.getTotalUsage()
        });
      }

      // Match /api/graphs/:id
      const idMatch = pathname.match(/^\/api\/graphs\/([^/]+)$/);
      if (idMatch) {
        const id = decodeURIComponent(idMatch[1]);

        if (method === "GET") {
          const record = repo.getById(id);
          if (!record) {
            log.warn("db", "版图不存在", { id });
            return finish(404, { error: "未找到该商业版图" });
          }
          log.info("db", "读取版图成功", { id, title: record.title, nodes: record.nodeCount });
          return finish(200, { graph: record });
        }

        if (method === "PUT") {
          const body = await readJsonBody(req);
          const rawSchema = body.schema || body;
          const autoRebalance = Boolean(body.autoRebalance);
          log.info("schema", "校验手动编辑的 Schema JSON", { id, autoRebalance });
          const validated = validateAndNormalizeGraph(rawSchema, { autoRebalance });
          const saved = repo.updateSchema(id, validated);
          if (!saved) return finish(404, { error: "未找到该商业版图" });
          log.info("db", "Schema 更新已持久化", { id, title: saved.title });
          return finish(200, { graph: saved });
        }

        if (method === "DELETE") {
          const deleted = repo.remove(id);
          if (!deleted) return finish(404, { error: "未找到该商业版图" });
          log.info("db", "已删除版图", { id });
          return finish(200, { deleted: true, id });
        }
      }

      return finish(404, { error: `未知接口：${method} ${pathname}` });
    } catch (err) {
      const status = err.statusCode || (err.name === "AbortError" ? 504 : 400);
      const message = err.name === "AbortError" ? "AI 生成超时，请稍后重试" : err.message || "服务内部错误";
      log.error("error", message, { status, totalMs: `${Date.now() - tStart}ms` });
      return finish(status, { error: message });
    }
  };
}
