import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createDatabase } from "../src/db/database.js";
import { createGraphRepo } from "../src/db/graphRepo.js";
import { seedIfEmpty } from "../src/db/seed.js";
import { createAiService } from "../src/services/aiService.js";
import { createApiHandler } from "../src/routes/api.js";

function makeTestApp(dbPath) {
  const config = {
    host: "127.0.0.1",
    port: 3000,
    databasePath: dbPath,
    ai: {
      baseUrl: "https://api.openai.com/v1",
      apiKey: "",
      model: "gpt-4o-mini",
      temperature: 0.4,
      timeoutMs: 5000,
      fallbackDemo: true,
      configured: false
    }
  };
  const db = createDatabase(dbPath);
  const repo = createGraphRepo(db);
  seedIfEmpty(repo);
  const aiService = createAiService(config.ai);
  const handleApi = createApiHandler({ config, repo, aiService });

  async function invoke(method, pathWithQuery, body) {
    const req = new EventEmitter();
    req.method = method;
    req.destroy = () => {};

    let statusCode = 200;
    let rawBody = "";
    const res = {
      writeHead(code) {
        statusCode = code;
      },
      end(chunk) {
        rawBody += chunk || "";
      }
    };

    const url = new URL(pathWithQuery, "http://127.0.0.1:3000");
    const promise = handleApi(req, res, url);

    queueMicrotask(() => {
      if (body !== undefined) {
        req.emit("data", Buffer.from(JSON.stringify(body), "utf8"));
      }
      req.emit("end");
    });

    await promise;
    return { status: statusCode, data: rawBody ? JSON.parse(rawBody) : null };
  }

  return { db, repo, invoke };
}

test("Full persistence lifecycle: seed -> generate -> expand -> edit -> reopen SQLite -> delete", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "p2flat-test-"));
  const dbPath = path.join(tmpDir, "test.db");

  let app = makeTestApp(dbPath);
  try {
    // 1. Health & seed verification
    const health = await app.invoke("GET", "/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
    assert.equal(health.data.graphCount, 2);

    // 2. Generate a new graph from a daily-life prompt
    const gen = await app.invoke("POST", "/api/graphs/generate", { prompt: "夜市 15 元烤冷面" });
    assert.equal(gen.status, 201);
    assert.equal(gen.data.sourceMode, "demo");
    const created = gen.data.graph;
    assert.equal(created.schema.trigger.unitPrice, 15);
    const profitSum = created.schema.nodes.reduce((a, n) => a + n.profitShare, 0);
    assert.equal(profitSum, 100);

    // 3. Expand a depth-1 node AND recursively expand one of its depth-2 children to depth-3!
    const targetNodeId = created.schema.nodes[0].id;
    const exp = await app.invoke("POST", `/api/graphs/${created.id}/nodes/${targetNodeId}/expand`);
    assert.equal(exp.status, 200);
    const expandedNode = exp.data.graph.schema.nodes.find((n) => n.id === targetNodeId);
    assert.ok(expandedNode.children.length >= 2);
    assert.ok(expandedNode.insight.length > 0);

    const depth2ChildId = expandedNode.children[0].id;
    const expDeep = await app.invoke("POST", `/api/graphs/${created.id}/nodes/${depth2ChildId}/expand`);
    assert.equal(expDeep.status, 200);
    const parentAfterDeep = expDeep.data.graph.schema.nodes.find((n) => n.id === targetNodeId);
    const depth2Node = parentAfterDeep.children.find((c) => c.id === depth2ChildId);
    assert.ok(depth2Node.children.length >= 2);
    assert.ok(depth2Node.children[0].insight.length > 0);

    // 4. Edit Schema JSON & persist
    const modifiedSchema = structuredClone(expDeep.data.graph.schema);
    modifiedSchema.trigger.label = "烤冷面修改版";
    const put = await app.invoke("PUT", `/api/graphs/${created.id}`, {
      schema: modifiedSchema,
      autoRebalance: true
    });
    assert.equal(put.status, 200);
    assert.equal(put.data.graph.title, "烤冷面修改版");

    // 5. Close SQLite and reopen from disk to prove true durability
    app.db.close();
    app = makeTestApp(dbPath);

    const list = await app.invoke("GET", `/api/graphs?q=${encodeURIComponent("烤冷面")}`);
    assert.equal(list.status, 200);
    assert.equal(list.data.items.length, 1);
    assert.equal(list.data.items[0].id, created.id);
    assert.equal(list.data.items[0].title, "烤冷面修改版");

    // 6. Delete graph & confirm gone
    const del = await app.invoke("DELETE", `/api/graphs/${created.id}`);
    assert.equal(del.status, 200);
    const after = await app.invoke("GET", `/api/graphs/${created.id}`);
    assert.equal(after.status, 404);
  } finally {
    app.db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
