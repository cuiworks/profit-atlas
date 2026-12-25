import {
  collectTreeIds,
  normalizeExpandedChildren,
  validateAndNormalizeGraph
} from "../schema/graphSchema.js";
import { createLogger } from "../utils/logger.js";

const GENERATE_SYSTEM_PROMPT = `你是一位精通中国商业模式、全产业链解剖与利润分配的顶级商业分析专家。
用户会输入一个日常生活中的商业切片（如“楼下 15 元鲜果茶”“1升常温纯牛奶”“夜市烤冷面”“小区宠物洗澡”“共享充电宝”等）。
请将其拆解为一个结构严谨、不遗漏隐形食利者的「商业利润网状图」JSON，只返回纯 JSON，不要输出任何额外说明或 Markdown 解释。

核心拆解框架（必须逐一扫描以下 8 个维度，凡在真实商业中拿走显著利润或隐形成本的必须单独成节点，绝不糊进“其他成本”）：
1. 上游原料与源头生产（农产/化工/元器件/原材）
2. 核心设备、包材、技术专利与 SaaS 卖铲人（灌装机/模具/IP授权/包材/收银系统）
3. 品牌方、代工与中游供应链
4. 干线物流、冷链与末端履约
5. 渠道代理、商超门店与商业房东（租金/转让费/条码进场费）
6. 广告营销、流量平台与投流抽佣（电梯广告/本地生活/信息流/MCN达人）
7. 支付通道、金融垫资与税费合规（支付费率/运费险/消费税增值税/检测认证）
8. 售后损耗、逆向尾货或二次变现引擎（退货逆向/临期折扣/二手设备回收/复购副业）

严格规范：
1. 输出 7~10 个主商业节点（覆盖主干与上述关键隐形环节，宁缺毋滥但不能漏掉真正分走大头利润的环节）。
2. 财务口径必须严格自洽：
   - unitRevenue：该节点在单笔消费中的营收/售价基数（元）
   - marginPct：该节点自身的「净利率」（%），costPct = 100 - marginPct
   - unitAmount：该节点在单笔消费中实际净赚的「单笔利润额」（元），严格满足 unitAmount ≈ unitRevenue × marginPct / 100
   - profitShare：该节点单笔利润占「全链总利润池（所有主节点 unitAmount 之和）」的百分比，所有主节点 profitShare 之和必须等于 100。
3. 每个主节点按真实盈利与议价强弱标注 tier：
   - "winner"：高利润/旱涝保收的赢家、流量收租方或强垄断卖铲人
   - "normal"：常规供应链/制造/配套环节
   - "squeezed"：重资产承压、薄利内卷或议价权最弱的环节
4. 节点 label 必须精炼（2~7 个中文字）；每个节点必须提供一句锋利、直击本质的 insight（<= 24 个中文字，禁止空话套话，要说清“它凭什么赚钱或为什么苦”）。
5. 每个主节点附带 2 个简洁的 children 下级拆解节点（同样包含 insight、unitRevenue、marginPct、unitAmount、profitShare、players）。
6. 必填字段 disruptors（可能存在的市场份额竞争，必须输出 1~3 项，严禁为空数组）：
   - 识别正在或可能分流、吞噬该市场份额的竞争产品或替代形态（包含跨形态替代如纸质图书 ← 电子书/播客/短视频、传统出租车 ← 网约车/无人驾驶，也包含同品类降维竞争如个体街边店 ← 连锁低价品牌/即时零售/无人自助设备）。
   - 每一项必须说明竞争形态名称、威胁程度（high/medium/emerging）、份额冲击描述、一句话竞争原因及代表玩家。

必须严格遵循以下 JSON 结构：
{
  "schemaVersion": "2.1-graph",
  "trigger": {
    "id": "root",
    "label": "简短名称(<=10字)",
    "unitPrice": 15,
    "currency": "¥"
  },
  "nodes": [
    {
      "id": "n_1",
      "label": "节点短名",
      "tier": "winner",
      "profitShare": 22,
      "costPct": 65,
      "marginPct": 35,
      "unitRevenue": 2.4,
      "unitAmount": 0.84,
      "insight": "一句话点破商业本质(<=24字)",
      "players": ["代表玩家1", "代表玩家2"],
      "children": [
        {
          "id": "n_1_1",
          "label": "细分项1",
          "profitShare": 14,
          "marginPct": 40,
          "unitRevenue": 1.35,
          "unitAmount": 0.54,
          "insight": "细分项赚钱逻辑(<=24字)",
          "players": ["玩家A"]
        },
        {
          "id": "n_1_2",
          "label": "细分项2",
          "profitShare": 8,
          "marginPct": 28,
          "unitRevenue": 1.07,
          "unitAmount": 0.30,
          "insight": "细分项赚钱逻辑(<=24字)",
          "players": ["玩家B"]
        }
      ]
    }
  ],
  "links": [
    { "source": "root", "target": "n_1", "label": "简短关系(<=6字)" }
  ],
  "disruptors": [
    {
      "name": "替代产品/形态名(<=12字)",
      "threatLevel": "high",
      "shareImpact": "侵蚀约35%份额",
      "reason": "一句话说明如何吞噬原市场(<=30字)",
      "players": ["代表玩家1", "代表玩家2"]
    }
  ]
}`;

const EXPAND_SYSTEM_PROMPT = `你是商业产业链深度拆解专家。请将指定商业节点沿其上下游/成本利润结构进一步向下拆解为 2~3 个更细颗粒度的子环节，只返回纯 JSON：
{
  "children": [
    {
      "id": "sub_1",
      "label": "细分环节短名(<=8字)",
      "tier": "winner",
      "profitShare": 10,
      "costPct": 55,
      "marginPct": 45,
      "unitRevenue": 2.6,
      "unitAmount": 1.17,
      "insight": "一句话说清这一细分环节如何赚钱(<=24字)",
      "players": ["代表玩家1", "代表玩家2"]
    }
  ]
}
要求：
1. 各子节点 profitShare 之和应尽量等于父节点的 profitShare，unitAmount 之和尽量等于父节点的 unitAmount。
2. 要挖出真正隐藏在这一环背后的上游材料商、专利设备商、分润中介或隐性抽水项，不要重复父节点名字。`;

function extractJsonObject(text) {
  const cleaned = String(text || "").trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI 返回内容中未找到有效 JSON 对象");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

function inferUnitPrice(prompt) {
  const match = String(prompt).match(/(\d+(?:\.\d+)?)\s*(?:元|块|rmb|¥)/i);
  if (match) return Math.max(1, Number(match[1]));
  if (/咖啡|奶茶|果茶|烤冷面|煎饼|汉堡/.test(prompt)) return 15;
  if (/快递|驿站|矿泉水/.test(prompt)) return 3;
  if (/洗车|美甲|理发|宠物|剧本杀|按摩/.test(prompt)) return 98;
  return 30;
}

function inferDemoDisruptors(prompt) {
  if (/图书|纸书|书店|出版|杂志|报纸/.test(prompt)) {
    return [
      {
        name: "电子书与订阅阅读",
        threatLevel: "high",
        shareImpact: "持续替代纸书",
        reason: "低价会员制与便携检索直接替代高频阅读需求",
        players: ["微信读书", "Kindle", "掌阅"]
      },
      {
        name: "短视频与播客听书",
        threatLevel: "high",
        shareImpact: "抢占阅读时长",
        reason: "免费碎片化视听内容挤占深度阅读时间",
        players: ["抖音", "喜马拉雅", "小宇宙"]
      }
    ];
  }
  if (/牛奶|纯奶|乳品/.test(prompt)) {
    return [
      {
        name: "巴氏低温鲜奶",
        threatLevel: "medium",
        shareImpact: "分流中高端客群",
        reason: "消费升级趋势下以更鲜活口感挤压常温奶溢价",
        players: ["每日鲜语", "光明优倍", "简爱"]
      },
      {
        name: "植物奶与现制茶咖",
        threatLevel: "emerging",
        shareImpact: "替代早餐与饮品",
        reason: "燕麦奶/豆奶及9.9元咖啡分流年轻人群日常饮用",
        players: ["OATLY", "瑞幸咖啡"]
      }
    ];
  }
  if (/茶|咖啡|奶茶|果茶/.test(prompt)) {
    return [
      {
        name: "9.9元现磨咖啡",
        threatLevel: "high",
        shareImpact: "抢占下午茶预算",
        reason: "极致性价比与提神刚需高频分流中端果茶复购",
        players: ["瑞幸咖啡", "库迪咖啡"]
      },
      {
        name: "瓶装无糖茶饮",
        threatLevel: "medium",
        shareImpact: "分流解渴刚需",
        reason: "5元即饮无糖茶以零等待和低糖心智替代现制饮品",
        players: ["东方树叶", "三得利"]
      }
    ];
  }
  if (/出租车|的士/.test(prompt)) {
    return [
      {
        name: "聚合网约车平台",
        threatLevel: "high",
        shareImpact: "已占主流出行",
        reason: "透明定价与精准派单持续吞噬巡游出租车客源",
        players: ["滴滴出行", "高德打车"]
      },
      {
        name: "无人驾驶Robotaxi",
        threatLevel: "emerging",
        shareImpact: "长期降维替代",
        reason: "省去司机人力成本，低价试运营冲击传统运力",
        players: ["萝卜快跑", "小马智行"]
      }
    ];
  }
  return [
    {
      name: "头部连锁标准化品牌",
      threatLevel: "medium",
      shareImpact: "持续挤压个体份额",
      reason: "依靠供应链集采降本与规模营销抢占散户客源",
      players: ["全国万店连锁", "区域头部品牌"]
    },
    {
      name: "线上即时零售/自助模式",
      threatLevel: "emerging",
      shareImpact: "分流线下消费场景",
      reason: "以半小时送达或24小时无人自助替代传统线下履约",
      players: ["美团闪购", "京东秒送", "无人自助终端"]
    }
  ];
}

function buildDemoGraph(prompt) {
  const cleanPrompt = String(prompt || "").trim();
  const shortLabel = cleanPrompt.replace(/^(楼下|小区门口|夜市|一次|一杯|一份|一台)/, "").slice(0, 10) || "日常生意";
  const unitPrice = inferUnitPrice(cleanPrompt);
  const totalPool = Number(Math.max(0.8, unitPrice * 0.24).toFixed(2));
  const shareAmt = (pct) => Number(((totalPool * pct) / 100).toFixed(2));

  const raw = {
    schemaVersion: "2.1-graph",
    trigger: { id: "root", label: shortLabel, unitPrice, currency: "¥" },
    nodes: [
      {
        id: "n_traffic",
        label: "流量与广告投流",
        tier: "winner",
        profitShare: 21,
        marginPct: 48,
        unitAmount: shareAmt(21),
        insight: "商家越卷曝光，团购抽佣与信息流买量赚得越稳",
        players: ["美团/点评", "抖音本地生活", "分众传媒"],
        children: [
          {
            id: "n_traffic_1",
            label: "团购核销抽佣",
            tier: "winner",
            profitShare: 9,
            marginPct: 45,
            unitAmount: shareAmt(9),
            insight: "按核销流水固定抽点，几乎零边际成本",
            players: ["美团", "抖音团购"]
          },
          {
            id: "n_traffic_2",
            label: "竞价投流与达人",
            tier: "winner",
            profitShare: 12,
            marginPct: 52,
            unitAmount: shareAmt(12),
            insight: "同商圈越拥挤，单次点击竞价越贵",
            players: ["巨量本地推", "探店MCN"]
          }
        ]
      },
      {
        id: "n_supply",
        label: "品牌与供应链",
        tier: "winner",
        profitShare: 20,
        marginPct: 24,
        unitAmount: shareAmt(20),
        insight: "靠统采配货加价与品牌管理费旱涝保收",
        players: ["连锁总部", "区域总代"],
        children: [
          {
            id: "n_supply_1",
            label: "统采物料加价",
            tier: "winner",
            profitShare: 14,
            marginPct: 22,
            unitAmount: shareAmt(14),
            insight: "规模集采压低进价，向终端稳定加价出货",
            players: ["中央供应链"]
          },
          {
            id: "n_supply_2",
            label: "加盟与管理费",
            tier: "winner",
            profitShare: 6,
            marginPct: 68,
            unitAmount: shareAmt(6),
            insight: "新开门店前置收费，不担单店亏损风险",
            players: ["品牌招商中心"]
          }
        ]
      },
      {
        id: "n_rent",
        label: "场地与房东",
        tier: "winner",
        profitShare: 16,
        marginPct: 62,
        unitAmount: shareAmt(16),
        insight: "生意越火续约越涨租，稳居第一顺位收租",
        players: ["临街业主", "商场物业", "转店中介"],
        children: [
          {
            id: "n_rent_1",
            label: "铺位固定租金",
            tier: "winner",
            profitShare: 12,
            marginPct: 68,
            unitAmount: shareAmt(12),
            insight: "淡旺季均按月刚性收款",
            players: ["商业业主"]
          },
          {
            id: "n_rent_2",
            label: "物业与转让中介",
            tier: "normal",
            profitShare: 4,
            marginPct: 45,
            unitAmount: shareAmt(4),
            insight: "门店换手率越高，中介转店费越肥",
            players: ["商业地产中介"]
          }
        ]
      },
      {
        id: "n_upstream",
        label: "上游原料源头厂",
        tier: "normal",
        profitShare: 12,
        marginPct: 14,
        unitAmount: shareAmt(12),
        insight: "靠工业化大规模走量赚取稳定制造净利",
        players: ["源头加工厂", "大宗批发商"],
        children: [
          {
            id: "n_up_1",
            label: "核心原料生产",
            tier: "normal",
            profitShare: 8,
            marginPct: 15,
            unitAmount: shareAmt(8),
            insight: "配方标准化后边际成本大幅下降",
            players: ["规模型原料厂"]
          },
          {
            id: "n_up_2",
            label: "干线冷链物流",
            tier: "squeezed",
            profitShare: 4,
            marginPct: 8,
            unitAmount: shareAmt(4),
            insight: "油价与满载率决定微薄运力净利",
            players: ["三方冷链物流"]
          }
        ]
      },
      {
        id: "n_tools",
        label: "设备与SaaS卖铲人",
        tier: "normal",
        profitShare: 10,
        marginPct: 30,
        unitAmount: shareAmt(10),
        insight: "不赌哪家店爆火，只赌行业持续复购耗材与软件",
        players: ["包材印刷厂", "商用设备厂", "收银SaaS"],
        children: [
          {
            id: "n_tools_1",
            label: "高频包材耗材",
            tier: "normal",
            profitShare: 6,
            marginPct: 22,
            unitAmount: shareAmt(6),
            insight: "每卖一单就消耗一份，现金流极稳",
            players: ["定制包材厂"]
          },
          {
            id: "n_tools_2",
            label: "设备与收银SaaS",
            tier: "winner",
            profitShare: 4,
            marginPct: 52,
            unitAmount: shareAmt(4),
            insight: "按年续费订阅，边际服务成本近零",
            players: ["美团收银", "客如云"]
          }
        ]
      },
      {
        id: "n_fintech",
        label: "支付金融与税费",
        tier: "normal",
        profitShare: 6,
        marginPct: 38,
        unitAmount: shareAmt(6),
        insight: "每笔扫码抽千分之三至六，积少成多稳收过路费",
        players: ["微信/支付宝", "聚合支付服务商", "保险机构"],
        children: [
          {
            id: "n_fin_1",
            label: "扫码支付通道费",
            tier: "winner",
            profitShare: 4,
            marginPct: 45,
            unitAmount: shareAmt(4),
            insight: "全行业流水必经通道，规模效应极大",
            players: ["财付通", "支付宝", "拉卡拉"]
          },
          {
            id: "n_fin_2",
            label: "质检合规与保险",
            tier: "normal",
            profitShare: 2,
            marginPct: 28,
            unitAmount: shareAmt(2),
            insight: "食品安全检测与责任险刚性支出",
            players: ["第三方检测", "财险公司"]
          }
        ]
      },
      {
        id: "n_operator",
        label: "一线终端经营者",
        tier: "squeezed",
        profitShare: 10,
        marginPct: 9,
        unitAmount: shareAmt(10),
        insight: "承担最重房租人工与装修风险，过保本线才赚钱",
        players: ["单店加盟商", "夫妻店"],
        children: [
          {
            id: "n_op_1",
            label: "门店经营留存",
            tier: "squeezed",
            profitShare: 10,
            marginPct: 9,
            unitAmount: shareAmt(10),
            insight: "扣除房租人工损耗后的最终落袋净利",
            players: ["一线店主"]
          },
          {
            id: "n_op_2",
            label: "员工与损耗成本",
            tier: "squeezed",
            profitShare: 0,
            marginPct: 0,
            unitAmount: 0,
            insight: "旺季排班难、淡季空转吞噬利润",
            players: ["店员", "兼职人力"]
          }
        ]
      },
      {
        id: "n_aftermarket",
        label: "损耗尾货与回收",
        tier: "normal",
        profitShare: 5,
        marginPct: 32,
        unitAmount: shareAmt(5),
        insight: "行业内卷关店越多，二手设备与尾货商反而越赚",
        players: ["二手设备回收商", "临期折扣仓"],
        children: [
          {
            id: "n_aft_1",
            label: "二手设备收尸队",
            tier: "winner",
            profitShare: 3,
            marginPct: 38,
            unitAmount: shareAmt(3),
            insight: "两折收走半年新设备，五折卖给下一批新手",
            players: ["本地二手设备商"]
          },
          {
            id: "n_aft_2",
            label: "临期尾货分销",
            tier: "normal",
            profitShare: 2,
            marginPct: 22,
            unitAmount: shareAmt(2),
            insight: "低价吃进积压库存，靠高周转清货",
            players: ["折扣零售仓"]
          }
        ]
      }
    ],
    links: [
      { source: "root", target: "n_operator", label: "消费支付" },
      { source: "root", target: "n_traffic", label: "种草下单" },
      { source: "n_traffic", target: "n_operator", label: "流量抽佣" },
      { source: "n_operator", target: "n_rent", label: "场地租金" },
      { source: "n_operator", target: "n_supply", label: "进货配货" },
      { source: "n_supply", target: "n_upstream", label: "源头集采" },
      { source: "n_tools", target: "n_operator", label: "设备耗材" },
      { source: "n_operator", target: "n_fintech", label: "支付合规" },
      { source: "n_operator", target: "n_aftermarket", label: "尾货回收" }
    ],
    disruptors: inferDemoDisruptors(cleanPrompt)
  };

  return validateAndNormalizeGraph(raw, { autoRebalance: true, requireDisruptors: true });
}

function buildDemoChildren(parentNode, existingIds) {
  const total = Number(parentNode.profitShare || 10);
  const a = Number((total * 0.62).toFixed(1));
  const b = Math.max(0, Number((total - a).toFixed(1)));
  const unitTotal = Number(parentNode.unitAmount || 0);
  const ua = Number((unitTotal * 0.62).toFixed(2));
  const ub = Math.max(0, Number((unitTotal - ua).toFixed(2)));
  const short = parentNode.label.slice(0, 4);

  return normalizeExpandedChildren(
    parentNode,
    [
      {
        id: `${parentNode.id}_d1`,
        label: `${short}核心上游`,
        tier: "winner",
        profitShare: a,
        marginPct: Math.min(85, (parentNode.marginPct || 25) + 8),
        unitAmount: ua,
        insight: "掌握配方、专利或核心资源，拿走该环大头利润",
        players: ["头部核心供应商"]
      },
      {
        id: `${parentNode.id}_d2`,
        label: `${short}配套履约`,
        tier: "normal",
        profitShare: b,
        marginPct: Math.max(6, (parentNode.marginPct || 25) - 6),
        unitAmount: ub,
        insight: "标准化配套与交付环节，靠规模走量赚稳定利润",
        players: ["区域配套服务商"]
      }
    ],
    existingIds
  );
}

function normalizeUsage(rawUsage, model, durationMs = 0) {
  const promptTokens = Number(rawUsage?.prompt_tokens ?? rawUsage?.input_tokens ?? 0) || 0;
  const completionTokens = Number(rawUsage?.completion_tokens ?? rawUsage?.output_tokens ?? 0) || 0;
  const totalTokens = Number(rawUsage?.total_tokens ?? promptTokens + completionTokens) || 0;
  const reasoningTokens =
    Number(
      rawUsage?.completion_tokens_details?.reasoning_tokens ??
        rawUsage?.output_tokens_details?.reasoning_tokens ??
        rawUsage?.reasoning_tokens ??
        0
    ) || 0;
  return {
    model: model || "",
    promptTokens,
    completionTokens,
    reasoningTokens,
    totalTokens,
    durationMs: Math.max(0, Math.round(Number(durationMs || 0)))
  };
}

export function createAiService(aiConfig, deps = {}) {
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const baseLog = deps.logger || createLogger();
  let stripTemperature = false;
  let stripResponseFormat = false;
  let stripReasoningEffort = false;

  async function callChatCompletion(systemPrompt, userPrompt, log = baseLog, actionName = "生成") {
    const payload = {
      model: aiConfig.model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    };

    if (
      !stripTemperature &&
      aiConfig.temperature !== null &&
      aiConfig.temperature !== undefined
    ) {
      payload.temperature = aiConfig.temperature;
    }

    if (!stripReasoningEffort && aiConfig.reasoningEffort) {
      payload.reasoning_effort = aiConfig.reasoningEffort;
    }

    if (!stripResponseFormat && aiConfig.useJsonResponseFormat !== false) {
      payload.response_format = { type: "json_object" };
    }

    const callStartedAt = Date.now();
    for (let attempt = 1; attempt <= 4; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), aiConfig.timeoutMs);
      const t0 = Date.now();

      log.info("ai", `开始请求模型 (${actionName})`, {
        attempt,
        model: aiConfig.model,
        baseUrl: aiConfig.baseUrl,
        temp: payload.temperature ?? "default",
        reasoning: payload.reasoning_effort ?? "default",
        jsonMode: Boolean(payload.response_format)
      });

      try {
        const resp = await fetchImpl(`${aiConfig.baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${aiConfig.apiKey}`
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        });

        const elapsedMs = Date.now() - t0;

        if (!resp.ok) {
          const body = await resp.text().catch(() => "");

          if (resp.status === 400) {
            const stripped = [];
            if (payload.temperature !== undefined && /temperature/i.test(body)) {
              delete payload.temperature;
              stripTemperature = true;
              stripped.push("temperature");
            }
            if (payload.reasoning_effort !== undefined && /reasoning_effort|reasoning/i.test(body)) {
              delete payload.reasoning_effort;
              stripReasoningEffort = true;
              stripped.push("reasoning_effort");
            }
            if (payload.response_format !== undefined && /response_format|json_object/i.test(body)) {
              delete payload.response_format;
              stripResponseFormat = true;
              stripped.push("response_format");
            }
            if (stripped.length > 0) {
              log.warn("ai", `模型不支持参数 (${stripped.join(",")})，自动剥离并重试`, {
                attempt,
                elapsedMs: `${elapsedMs}ms`
              });
              continue;
            }
          }

          log.error("ai", `模型接口返回异常状态`, {
            status: resp.status,
            elapsedMs: `${elapsedMs}ms`,
            detail: body.slice(0, 160)
          });
          throw new Error(`AI 接口返回 ${resp.status}: ${body.slice(0, 260)}`);
        }

        const data = await resp.json();
        const content = data?.choices?.[0]?.message?.content;
        if (!content) {
          log.error("ai", "模型响应缺少 message.content", { elapsedMs: `${elapsedMs}ms` });
          throw new Error("AI 接口响应缺少 message.content");
        }

        const totalDurationMs = Date.now() - callStartedAt;
        const usage = normalizeUsage(data?.usage, data?.model || aiConfig.model, totalDurationMs);
        log.info("ai", `模型响应完成 (${actionName})`, {
          elapsedMs: `${elapsedMs}ms`,
          totalMs: `${totalDurationMs}ms`,
          model: usage.model,
          tokens: usage.totalTokens,
          in: usage.promptTokens,
          out: usage.completionTokens,
          think: usage.reasoningTokens || undefined,
          chars: content.length
        });

        log.info("parse", "开始解析模型返回的 JSON");
        const parsed = extractJsonObject(content);
        return { parsed, usage };
      } catch (err) {
        if (err.name === "AbortError") {
          log.error("ai", `模型请求超时 (${aiConfig.timeoutMs}ms)`, { attempt });
        }
        throw err;
      } finally {
        clearTimeout(timer);
      }
    }

    throw new Error("AI 请求重试后仍失败");
  }

  return {
    async generateGraph(prompt, opts = {}) {
      const log = opts.log || baseLog;
      const text = String(prompt || "").trim();
      if (!text) {
        throw new Error("请输入一个日常生活中的商业切入点");
      }

      if (!aiConfig.configured) {
        if (!aiConfig.fallbackDemo) {
          const err = new Error("未配置 AI_API_KEY，请在 .env 文件中填入模型密钥");
          err.statusCode = 503;
          throw err;
        }
        log.info("ai", "未配置 AI_API_KEY，使用内置演示生成器", { prompt: text });
        return {
          schema: buildDemoGraph(text),
          sourceMode: "demo",
          usage: { model: "demo", promptTokens: 0, completionTokens: 0, reasoningTokens: 0, totalTokens: 0, durationMs: 0 }
        };
      }

      const { parsed, usage } = await callChatCompletion(
        GENERATE_SYSTEM_PROMPT,
        `请按 8 维商业解剖框架，输出这个日常生活切片的完整商业利润网状图 JSON：${text}`,
        log,
        "全链生成"
      );

      log.info("schema", "开始校验并归一化全链 Schema JSON");
      const schema = validateAndNormalizeGraph(parsed, {
        autoRebalance: true,
        requireDisruptors: true
      });
      const profitPool = schema.nodes.reduce((a, n) => a + (n.unitAmount || 0), 0);
      log.info("schema", "Schema 校验通过", {
        title: schema.trigger.label,
        nodes: schema.nodes.length,
        links: schema.links.length,
        disruptors: schema.disruptors.length,
        unitPrice: `${schema.trigger.currency}${schema.trigger.unitPrice}`,
        profitPool: `${schema.trigger.currency}${profitPool.toFixed(2)}`
      });

      return {
        schema,
        sourceMode: "ai",
        usage
      };
    },

    async expandNode(graphSchema, targetNode, ancestry = [], opts = {}) {
      const log = opts.log || baseLog;
      const existingIds = collectTreeIds(graphSchema.nodes);
      existingIds.add(graphSchema.trigger.id);

      const lineage = [
        graphSchema.trigger.label,
        ...ancestry.map((a) => a.label),
        targetNode.label
      ].join(" → ");

      if (!aiConfig.configured) {
        if (!aiConfig.fallbackDemo) {
          const err = new Error("未配置 AI_API_KEY，请在 .env 文件中填入模型密钥");
          err.statusCode = 503;
          throw err;
        }
        log.info("ai", "演示模式拆解下级节点", { lineage });
        return {
          children: buildDemoChildren(targetNode, existingIds),
          sourceMode: "demo",
          usage: { model: "demo", promptTokens: 0, completionTokens: 0, reasoningTokens: 0, totalTokens: 0, durationMs: 0 }
        };
      }

      const userPrompt = `商业链路路径：${lineage}（终端单价 ${graphSchema.trigger.currency}${graphSchema.trigger.unitPrice}）
当前待深度拆解节点：「${targetNode.label}」
当前财务参数：利润占比 ${targetNode.profitShare}%，净利率 ${targetNode.marginPct}%，单笔利润 ${graphSchema.trigger.currency}${targetNode.unitAmount || 0}，代表玩家：${(targetNode.players || []).join("、") || "无"}
请将其继续向下拆解为 2~3 个更细颗粒度的子环节（挖出上游材料/设备/专利/渠道抽水等真实利润去向）。`;

      const { parsed, usage } = await callChatCompletion(
        EXPAND_SYSTEM_PROMPT,
        userPrompt,
        log,
        `节点下钻:${targetNode.label}`
      );

      log.info("schema", "标准化下级节点并校验 ID/利润配平", { parent: targetNode.label });
      const children = normalizeExpandedChildren(targetNode, parsed.children, existingIds);
      log.info("schema", "下级节点标准化完成", {
        parent: targetNode.label,
        childrenCount: children.length,
        labels: children.map((c) => c.label).join(",")
      });

      return {
        children,
        sourceMode: "ai",
        usage
      };
    }
  };
}
