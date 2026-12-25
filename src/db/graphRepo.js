import crypto from "node:crypto";

function mapUsage(row) {
  return {
    model: row.ai_model || "",
    promptTokens: Number(row.prompt_tokens || 0),
    completionTokens: Number(row.completion_tokens || 0),
    reasoningTokens: Number(row.reasoning_tokens || 0),
    totalTokens: Number(row.total_tokens || 0),
    durationMs: Number(row.duration_ms || 0)
  };
}

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    prompt: row.prompt,
    sourceMode: row.source_mode,
    unitPrice: row.unit_price,
    currency: row.currency,
    nodeCount: row.node_count,
    usage: mapUsage(row),
    schema: JSON.parse(row.schema_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapSummary(row) {
  return {
    id: row.id,
    title: row.title,
    prompt: row.prompt,
    sourceMode: row.source_mode,
    unitPrice: row.unit_price,
    currency: row.currency,
    nodeCount: row.node_count,
    usage: mapUsage(row),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function createGraphRepo(db) {
  const stmtList = db.prepare(`
    SELECT id, title, prompt, source_mode, unit_price, currency, node_count,
           ai_model, prompt_tokens, completion_tokens, reasoning_tokens, total_tokens, duration_ms,
           created_at, updated_at
    FROM graphs
    ORDER BY updated_at DESC
    LIMIT ?
  `);

  const stmtSearch = db.prepare(`
    SELECT id, title, prompt, source_mode, unit_price, currency, node_count,
           ai_model, prompt_tokens, completion_tokens, reasoning_tokens, total_tokens, duration_ms,
           created_at, updated_at
    FROM graphs
    WHERE title LIKE ? OR prompt LIKE ?
    ORDER BY updated_at DESC
    LIMIT ?
  `);

  const stmtGet = db.prepare(`SELECT * FROM graphs WHERE id = ?`);
  const stmtCount = db.prepare(`SELECT COUNT(*) AS count FROM graphs`);
  const stmtTotalUsage = db.prepare(`
    SELECT COALESCE(SUM(prompt_tokens), 0) AS prompt_tokens,
           COALESCE(SUM(completion_tokens), 0) AS completion_tokens,
           COALESCE(SUM(reasoning_tokens), 0) AS reasoning_tokens,
           COALESCE(SUM(total_tokens), 0) AS total_tokens,
           COALESCE(SUM(duration_ms), 0) AS duration_ms
    FROM graphs
  `);

  const stmtInsert = db.prepare(`
    INSERT INTO graphs (
      id, title, prompt, source_mode, unit_price, currency, node_count,
      ai_model, prompt_tokens, completion_tokens, reasoning_tokens, total_tokens, duration_ms,
      schema_json, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const stmtUpdate = db.prepare(`
    UPDATE graphs
    SET title = ?, unit_price = ?, currency = ?, node_count = ?,
        ai_model = ?, prompt_tokens = ?, completion_tokens = ?, reasoning_tokens = ?, total_tokens = ?, duration_ms = ?,
        schema_json = ?, updated_at = ?
    WHERE id = ?
  `);

  const stmtDelete = db.prepare(`DELETE FROM graphs WHERE id = ?`);

  return {
    count() {
      return Number(stmtCount.get().count || 0);
    },

    getTotalUsage() {
      const row = stmtTotalUsage.get();
      return {
        promptTokens: Number(row?.prompt_tokens || 0),
        completionTokens: Number(row?.completion_tokens || 0),
        reasoningTokens: Number(row?.reasoning_tokens || 0),
        totalTokens: Number(row?.total_tokens || 0),
        durationMs: Number(row?.duration_ms || 0)
      };
    },

    list({ query = "", limit = 50 } = {}) {
      const q = String(query || "").trim();
      const rows = q
        ? stmtSearch.all(`%${q}%`, `%${q}%`, limit)
        : stmtList.all(limit);
      return rows.map(mapSummary);
    },

    getById(id) {
      return mapRow(stmtGet.get(id));
    },

    create({ id, prompt, sourceMode = "ai", schema, usage = null }) {
      const now = new Date().toISOString();
      const recordId = id || `g_${crypto.randomBytes(6).toString("hex")}`;
      const storedSchema = { ...schema, id: recordId };
      const u = usage || {};
      const promptTokens = Number(u.promptTokens || 0);
      const completionTokens = Number(u.completionTokens || 0);
      const reasoningTokens = Number(u.reasoningTokens || 0);
      const totalTokens = Number(u.totalTokens || promptTokens + completionTokens);
      const durationMs = Math.max(0, Math.round(Number(u.durationMs || 0)));

      stmtInsert.run(
        recordId,
        storedSchema.trigger.label,
        String(prompt || storedSchema.trigger.label).trim(),
        sourceMode,
        storedSchema.trigger.unitPrice,
        storedSchema.trigger.currency,
        storedSchema.nodes.length,
        String(u.model || ""),
        promptTokens,
        completionTokens,
        reasoningTokens,
        totalTokens,
        durationMs,
        JSON.stringify(storedSchema),
        now,
        now
      );
      return this.getById(recordId);
    },

    updateSchema(id, schema, usageDelta = null) {
      const existing = this.getById(id);
      if (!existing) return null;
      const now = new Date().toISOString();
      const storedSchema = { ...schema, id };
      const deltaPrompt = Number(usageDelta?.promptTokens || 0);
      const deltaCompletion = Number(usageDelta?.completionTokens || 0);
      const deltaReasoning = Number(usageDelta?.reasoningTokens || 0);
      const deltaTotal = Number(usageDelta?.totalTokens || deltaPrompt + deltaCompletion);
      const deltaDuration = Math.max(0, Math.round(Number(usageDelta?.durationMs || 0)));
      const nextModel = usageDelta?.model || existing.usage.model || "";

      stmtUpdate.run(
        storedSchema.trigger.label,
        storedSchema.trigger.unitPrice,
        storedSchema.trigger.currency,
        storedSchema.nodes.length,
        nextModel,
        existing.usage.promptTokens + deltaPrompt,
        existing.usage.completionTokens + deltaCompletion,
        existing.usage.reasoningTokens + deltaReasoning,
        existing.usage.totalTokens + deltaTotal,
        existing.usage.durationMs + deltaDuration,
        JSON.stringify(storedSchema),
        now,
        id
      );
      return this.getById(id);
    },

    remove(id) {
      const res = stmtDelete.run(id);
      return res.changes > 0;
    }
  };
}
