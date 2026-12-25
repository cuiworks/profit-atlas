import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeExpandedChildren,
  validateAndNormalizeGraph
} from "../src/schema/graphSchema.js";
import { createAiService } from "../src/services/aiService.js";

test("validateAndNormalizeGraph normalizes and rebalances profitShare to 100%", () => {
  const raw = {
    trigger: { id: "root", label: "夜市15元烤冷面", unitPrice: 15, currency: "¥" },
    nodes: [
      { id: "a", label: "冷面/酱料厂", profitShare: 30, marginPct: 40, unitAmount: 3.5 },
      { id: "b", label: "摊位管理方", profitShare: 25, marginPct: 80, unitAmount: 2.0 },
      { id: "c", label: "摊主", profitShare: 15, marginPct: 22, unitAmount: 4.5 }
    ],
    links: [
      { source: "root", target: "c", label: "消费" },
      { source: "c", target: "a", label: "进货" },
      { source: "c", target: "missing_id", label: "无效边" }
    ]
  };

  const result = validateAndNormalizeGraph(raw, { autoRebalance: true });
  const sum = result.nodes.reduce((acc, n) => acc + n.profitShare, 0);
  assert.equal(sum, 100);
  assert.deepEqual(result.disruptors, []);
  // Node "b" had no valid link in input, so validator ensures it is connected
  assert.ok(result.links.some((l) => l.target === "b" || l.source === "b"));
  assert.ok(!result.links.some((l) => l.target === "missing_id"));

  assert.throws(
    () => validateAndNormalizeGraph(raw, { requireDisruptors: true }),
    /disruptors/
  );

  const withDisruptors = validateAndNormalizeGraph(
    {
      ...raw,
      disruptors: [
        {
          name: "电子书与订阅阅读",
          threatLevel: "high",
          shareImpact: "侵蚀约35%份额",
          reason: "低价订阅与便携检索替代纸质阅读",
          players: ["微信读书", "Kindle"]
        }
      ]
    },
    { requireDisruptors: true }
  );
  assert.equal(withDisruptors.disruptors.length, 1);
  assert.equal(withDisruptors.disruptors[0].threatLevel, "high");
  assert.equal(withDisruptors.disruptors[0].name, "电子书与订阅阅读");
});

test("validateAndNormalizeGraph throws on invalid schema", () => {
  assert.throws(() => validateAndNormalizeGraph({}), /trigger/);
  assert.throws(
    () => validateAndNormalizeGraph({ trigger: { label: "x" }, nodes: [{ label: "only1" }], links: [] }),
    /至少包含 2 个/
  );
});

test("normalizeExpandedChildren aligns child profitShare sum to parent profitShare", () => {
  const parent = { id: "n_brand", label: "品牌总部", profitShare: 22, marginPct: 38 };
  const children = normalizeExpandedChildren(parent, [
    { label: "物料加价", profitShare: 30, marginPct: 35, unitAmount: 1.2 },
    { label: "管理费", profitShare: 10, marginPct: 70, unitAmount: 0.4 }
  ]);
  const sum = children.reduce((acc, c) => acc + c.profitShare, 0);
  assert.equal(Math.round(sum), 22);
});

test("createAiService auto-retries without unsupported temperature and response_format on 400", async () => {
  const seenPayloads = [];
  const mockFetch = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    seenPayloads.push(body);
    if (body.temperature !== undefined) {
      return {
        ok: false,
        status: 400,
        async text() {
          return JSON.stringify({
            error: {
              message: "Unsupported value: 'temperature' does not support 0.4 with this model.",
              param: "temperature"
            }
          });
        }
      };
    }
    if (body.reasoning_effort !== undefined) {
      return {
        ok: false,
        status: 400,
        async text() {
          return JSON.stringify({
            error: { message: "Unsupported parameter: 'reasoning_effort' is not supported." }
          });
        }
      };
    }
    if (body.response_format !== undefined) {
      return {
        ok: false,
        status: 400,
        async text() {
          return JSON.stringify({
            error: { message: "response_format json_object is not supported" }
          });
        }
      };
    }
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          model: "gpt-5",
          usage: {
            prompt_tokens: 620,
            completion_tokens: 380,
            total_tokens: 1000,
            completion_tokens_details: { reasoning_tokens: 140 }
          },
          choices: [
            {
              message: {
                content: JSON.stringify({
                  trigger: { id: "root", label: "共享充电宝", unitPrice: 4, currency: "¥" },
                  nodes: [
                    { id: "n1", label: "商户分成", tier: "winner", profitShare: 60, marginPct: 80, unitAmount: 2.4 },
                    { id: "n2", label: "品牌运营", tier: "normal", profitShare: 40, marginPct: 35, unitAmount: 1.6 }
                  ],
                  links: [{ source: "root", target: "n1", label: "扫码租借" }],
                  disruptors: [
                    {
                      name: "大电池快充手机",
                      threatLevel: "high",
                      shareImpact: "减少外出租借频次",
                      reason: "6000mAh电池与百瓦快充缓解续航焦虑",
                      players: ["华为", "小米", "OPPO"]
                    }
                  ]
                })
              }
            }
          ]
        };
      }
    };
  };

  const ai = createAiService(
    {
      baseUrl: "https://example.test/v1",
      apiKey: "test-key",
      model: "gpt-5",
      temperature: 0.4,
      reasoningEffort: "low",
      useJsonResponseFormat: true,
      timeoutMs: 5000,
      fallbackDemo: false,
      configured: true
    },
    { fetchImpl: mockFetch }
  );

  const res = await ai.generateGraph("商场共享充电宝");
  assert.equal(res.sourceMode, "ai");
  assert.equal(seenPayloads.length, 4);
  assert.equal(seenPayloads[0].temperature, 0.4);
  assert.equal(seenPayloads[0].reasoning_effort, "low");
  assert.equal(seenPayloads[1].temperature, undefined);
  assert.equal(seenPayloads[2].reasoning_effort, undefined);
  assert.equal(seenPayloads[3].response_format, undefined);
  assert.equal(res.usage.promptTokens, 620);
  assert.equal(res.usage.completionTokens, 380);
  assert.equal(res.usage.reasoningTokens, 140);
  assert.equal(res.usage.totalTokens, 1000);
  assert.equal(res.schema.nodes.reduce((a, n) => a + n.profitShare, 0), 100);
});
