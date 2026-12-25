import crypto from "node:crypto";

export const SCHEMA_VERSION = "2.1-graph";
const VALID_TIERS = new Set(["winner", "normal", "squeezed"]);
const VALID_THREATS = new Set(["high", "medium", "emerging"]);
const MAX_TREE_DEPTH = 6;

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function toNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function sanitizeId(raw, fallback) {
  const s = String(raw || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  return s || fallback;
}

function normalizeNodeRecursive(rawNode, idx, seenIds, fallbackPrefix, depth = 1, inheritedMargin = 25) {
  if (!rawNode || typeof rawNode !== "object") {
    throw new Error(`第 ${idx + 1} 个节点格式无效`);
  }
  const label = String(rawNode.label || "").trim();
  if (!label) {
    throw new Error(`第 ${idx + 1} 个节点缺少 label`);
  }

  let id = sanitizeId(rawNode.id, `${fallbackPrefix}_${idx + 1}`);
  let suffix = 2;
  while (seenIds.has(id)) {
    id = `${sanitizeId(rawNode.id, `${fallbackPrefix}_${idx + 1}`)}_${suffix++}`;
  }
  seenIds.add(id);

  const marginPct = Math.round(clamp(toNum(rawNode.marginPct, inheritedMargin), 0, 100));
  const costPct =
    rawNode.costPct !== undefined
      ? Math.round(clamp(toNum(rawNode.costPct, 100 - marginPct), 0, 100))
      : Math.max(0, 100 - marginPct);
  const profitShare = Number(clamp(toNum(rawNode.profitShare, 0), 0, 100).toFixed(1));
  const unitAmount = Number(Math.max(0, toNum(rawNode.unitAmount, 0)).toFixed(2));
  const rawRevenue = toNum(rawNode.unitRevenue, 0);
  const unitRevenue =
    rawRevenue > 0
      ? Number(rawRevenue.toFixed(2))
      : unitAmount > 0 && marginPct > 0
        ? Number((unitAmount / (marginPct / 100)).toFixed(2))
        : 0;

  const tier = VALID_TIERS.has(rawNode.tier)
    ? rawNode.tier
    : profitShare >= 18
      ? "winner"
      : profitShare <= 10
        ? "squeezed"
        : "normal";

  const insight = String(rawNode.insight || "").trim().slice(0, 42);

  const players = Array.isArray(rawNode.players)
    ? rawNode.players
        .map((p) => String(p || "").trim())
        .filter(Boolean)
        .slice(0, 5)
    : [];

  const children =
    depth < MAX_TREE_DEPTH && Array.isArray(rawNode.children)
      ? rawNode.children
          .filter((ch) => ch && typeof ch === "object" && String(ch.label || "").trim())
          .slice(0, 4)
          .map((ch, cIdx) =>
            normalizeNodeRecursive(ch, cIdx, seenIds, id, depth + 1, marginPct)
          )
      : [];

  return {
    id,
    label: label.slice(0, 18),
    tier,
    profitShare,
    costPct,
    marginPct,
    unitRevenue,
    unitAmount,
    insight,
    players,
    children
  };
}

/**
 * 收集整棵树中已存在的所有节点 ID（防止多级下钻 ID 冲突）
 */
export function collectTreeIds(nodes, out = new Set()) {
  if (!Array.isArray(nodes)) return out;
  for (const n of nodes) {
    if (n?.id) out.add(n.id);
    if (Array.isArray(n?.children) && n.children.length) {
      collectTreeIds(n.children, out);
    }
  }
  return out;
}

/**
 * 在多级树中递归查找指定节点及其祖先路径
 */
export function findNodeInTree(nodes, targetId, ancestry = []) {
  if (!Array.isArray(nodes)) return null;
  for (const node of nodes) {
    if (node.id === targetId) {
      return { node, ancestry, depth: ancestry.length + 1 };
    }
    if (Array.isArray(node.children) && node.children.length) {
      const found = findNodeInTree(node.children, targetId, [...ancestry, node]);
      if (found) return found;
    }
  }
  return null;
}

/**
 * 不可变替换多级树中任意节点的 children
 */
export function replaceChildrenInTree(nodes, targetId, newChildren) {
  if (!Array.isArray(nodes)) return [];
  return nodes.map((node) => {
    if (node.id === targetId) {
      return { ...node, children: newChildren };
    }
    if (Array.isArray(node.children) && node.children.length) {
      return {
        ...node,
        children: replaceChildrenInTree(node.children, targetId, newChildren)
      };
    }
    return node;
  });
}

/**
 * 校验并标准化商业利润网状图 Schema JSON（支持多级递归 children）
 */
export function validateAndNormalizeGraph(raw, opts = {}) {
  const { autoRebalance = false, requireDisruptors = false } = opts;

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Schema 必须是 JSON 对象");
  }
  if (!raw.trigger || typeof raw.trigger !== "object") {
    throw new Error("缺少 trigger 字段");
  }
  if (!Array.isArray(raw.nodes) || raw.nodes.length < 2) {
    throw new Error("nodes 必须为数组且至少包含 2 个商业节点");
  }
  if (!Array.isArray(raw.links)) {
    throw new Error("links 必须为数组");
  }

  const triggerLabel = String(raw.trigger.label || "").trim();
  if (!triggerLabel) {
    throw new Error("trigger.label 不能为空");
  }

  const trigger = {
    id: sanitizeId(raw.trigger.id, "root"),
    label: triggerLabel.slice(0, 24),
    unitPrice: Math.max(0, Number(toNum(raw.trigger.unitPrice, 0).toFixed(2))),
    currency: String(raw.trigger.currency || "¥").trim().slice(0, 4) || "¥"
  };

  const seenIds = new Set([trigger.id]);
  const nodes = raw.nodes.map((node, idx) =>
    normalizeNodeRecursive(node, idx, seenIds, "n", 1, 25)
  );

  if (autoRebalance) {
    rebalanceProfitShares(nodes);
  }

  const validTopIds = new Set([trigger.id, ...nodes.map((n) => n.id)]);
  const seenLinkKey = new Set();
  const links = [];

  for (const link of raw.links) {
    if (!link || typeof link !== "object") continue;
    const source = sanitizeId(link.source, "");
    const target = sanitizeId(link.target, "");
    if (!validTopIds.has(source) || !validTopIds.has(target) || source === target) continue;
    const key = `${source}->${target}`;
    if (seenLinkKey.has(key)) continue;
    seenLinkKey.add(key);
    links.push({
      source,
      target,
      label: String(link.label || "").trim().slice(0, 14)
    });
  }

  const linked = new Set();
  for (const l of links) {
    linked.add(l.source);
    linked.add(l.target);
  }
  for (const n of nodes) {
    if (!linked.has(n.id)) {
      links.push({ source: trigger.id, target: n.id, label: "商业关联" });
    }
  }

  const disruptors = Array.isArray(raw.disruptors)
    ? raw.disruptors
        .filter((d) => d && typeof d === "object" && String(d.name || "").trim())
        .slice(0, 3)
        .map((d) => ({
          name: String(d.name).trim().slice(0, 18),
          threatLevel: VALID_THREATS.has(d.threatLevel) ? d.threatLevel : "medium",
          shareImpact: String(d.shareImpact || "").trim().slice(0, 18),
          reason: String(d.reason || "").trim().slice(0, 44),
          players: Array.isArray(d.players)
            ? d.players
                .map((p) => String(p || "").trim())
                .filter(Boolean)
                .slice(0, 4)
            : []
        }))
    : [];

  if (requireDisruptors && disruptors.length === 0) {
    throw new Error("缺少必填字段 disruptors（至少包含 1 项可能存在的市场份额竞争）");
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    id: sanitizeId(raw.id, `g_${crypto.randomBytes(4).toString("hex")}`),
    trigger,
    nodes,
    links,
    disruptors
  };
}

/**
 * 将主节点 profitShare 整数归一化到总和严格等于 100
 */
export function rebalanceProfitShares(nodes) {
  if (!nodes.length) return;
  const total = nodes.reduce((acc, n) => acc + Math.max(0, Number(n.profitShare) || 0), 0);
  if (total <= 0) {
    const base = Math.floor(100 / nodes.length);
    let rem = 100 - base * nodes.length;
    nodes.forEach((n) => {
      n.profitShare = base + (rem > 0 ? 1 : 0);
      if (rem > 0) rem--;
    });
    return;
  }

  const scaled = nodes.map((n) => (Math.max(0, Number(n.profitShare) || 0) / total) * 100);
  const floored = scaled.map((v) => Math.floor(v));
  let remainder = 100 - floored.reduce((a, b) => a + b, 0);

  const order = scaled
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    floored[order[i % order.length].idx] += 1;
  }

  nodes.forEach((n, idx) => {
    n.profitShare = floored[idx];
  });
}

export function normalizeExpandedChildren(parentNode, rawChildren, existingIds = new Set()) {
  if (!Array.isArray(rawChildren) || rawChildren.length === 0) {
    throw new Error("下钻结果缺少有效的 children 数组");
  }

  const seenIds = new Set(existingIds);
  // Allow replacing parentNode's own old direct children IDs cleanly
  if (Array.isArray(parentNode.children)) {
    for (const oldChild of parentNode.children) {
      seenIds.delete(oldChild.id);
    }
  }

  const parentProfit = Math.max(0, Number(parentNode.profitShare) || 0);
  const parentUnit = Math.max(0, Number(parentNode.unitAmount) || 0);
  const validItems = rawChildren
    .filter((c) => c && typeof c === "object" && String(c.label || "").trim())
    .slice(0, 4);

  if (!validItems.length) {
    throw new Error("下钻结果没有可用子节点");
  }

  const list = validItems.map((c, idx) =>
    normalizeNodeRecursive(c, idx, seenIds, `${parentNode.id}_sub`, 2, parentNode.marginPct || 25)
  );

  // Align child profitShare sum to parentNode.profitShare
  const sumShare = list.reduce((acc, c) => acc + c.profitShare, 0);
  if (parentProfit > 0 && sumShare > 0 && Math.abs(sumShare - parentProfit) > 0.5) {
    let running = 0;
    list.forEach((c, idx) => {
      if (idx === list.length - 1) {
        c.profitShare = Math.max(0, Number((parentProfit - running).toFixed(1)));
      } else {
        c.profitShare = Number(((c.profitShare / sumShare) * parentProfit).toFixed(1));
        running += c.profitShare;
      }
    });
  }

  // Align child unitAmount sum to parentNode.unitAmount when parent has positive unitAmount
  const sumUnit = list.reduce((acc, c) => acc + c.unitAmount, 0);
  if (parentUnit > 0 && sumUnit > 0 && Math.abs(sumUnit - parentUnit) > 0.02) {
    let running = 0;
    list.forEach((c, idx) => {
      if (idx === list.length - 1) {
        c.unitAmount = Math.max(0, Number((parentUnit - running).toFixed(2)));
      } else {
        c.unitAmount = Number(((c.unitAmount / sumUnit) * parentUnit).toFixed(2));
        running += c.unitAmount;
      }
      if (c.unitAmount > 0 && c.marginPct > 0) {
        c.unitRevenue = Number((c.unitAmount / (c.marginPct / 100)).toFixed(2));
      }
    });
  }

  return list;
}
